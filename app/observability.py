"""Logging rotativo y métricas pequeñas para diagnósticos locales."""
import logging
import os
import shutil
import subprocess
import time
from collections import Counter, deque
from logging.handlers import TimedRotatingFileHandler
from pathlib import Path
from threading import Lock, Thread


def _host_resources():
    """Read only aggregate CPU times and physical memory; never enumerate processes."""
    if os.name == 'nt':
        import ctypes

        class MemoryStatus(ctypes.Structure):
            _fields_ = [('length', ctypes.c_ulong), ('load', ctypes.c_ulong),
                        *[(name, ctypes.c_ulonglong) for name in (
                            'total', 'available', 'page_total', 'page_available',
                            'virtual_total', 'virtual_available', 'extended')]]

        idle, kernel, user = (ctypes.c_ulonglong() for _ in range(3))
        ticks = None
        if ctypes.windll.kernel32.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user)):
            ticks = (kernel.value + user.value, idle.value)
        memory = MemoryStatus()
        memory.length = ctypes.sizeof(memory)
        ram = None
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(memory)) and memory.total:
            ram = round(100 * (1 - memory.available / memory.total), 1)
        return ticks, ram
    # procfs is optional: other platforms report unavailable instead of estimating load.
    with open('/proc/stat', encoding='ascii') as stream:
        values = [int(value) for value in stream.readline(1024).split()[1:9]]
    ticks = (sum(values), values[3] + values[4])
    with open('/proc/meminfo', encoding='ascii') as stream:
        memory = dict(line.split(':', 1) for line in stream.read(16384).splitlines())
    total = int(memory['MemTotal'].split()[0])
    available = int(memory['MemAvailable'].split()[0])
    return ticks, round(100 * (1 - available / total), 1) if total else None


class RuntimeMetrics:
    def __init__(self):
        self.started_at = time.time(); self._counts = Counter(); self._lock = Lock()
        self._requests = deque(maxlen=61)
        self._resource_lock = Lock()
        self._sample_time = time.monotonic()
        self._process_time = time.process_time()
        self._host_ticks = None
        self._resources = dict(cpu_percent=None, process_cpu_percent=None, memory_percent=None)
        self._next_sample = 0
        self._gpu = dict(available=False, percent=None, status='unavailable')
        self._gpu_tool = shutil.which('nvidia-smi')
        self._next_gpu_sample = 0

    def increment(self, name, amount=1):
        with self._lock: self._counts[name] += amount

    def observe_http(self, elapsed, status):
        with self._lock:
            now = int(time.monotonic())
            if elapsed >= 1:
                self._counts['slow_requests'] += 1
            if status >= 500:
                self._counts['http_5xx'] += 1
            if not self._requests or self._requests[-1]['second'] != now:
                self._requests.append(dict(second=now, count=0, total_ms=0, max_ms=0, slow=0, errors=0))
            bucket = self._requests[-1]
            bucket['count'] += 1
            bucket['total_ms'] += elapsed * 1000
            bucket['max_ms'] = max(bucket['max_ms'], elapsed * 1000)
            bucket['slow'] += int(elapsed >= 1)
            bucket['errors'] += int(status >= 500)

    def _sample_gpu(self):
        result = dict(available=False, percent=None, status='unavailable')
        try:
            completed = subprocess.run(
                [self._gpu_tool, '--query-gpu=utilization.gpu', '--format=csv,noheader,nounits'],
                capture_output=True, text=True, timeout=1, check=False,
                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
            )
            if completed.returncode == 0:
                values = [float(line.strip()) for line in completed.stdout.splitlines()[:16]]
                if values and all(0 <= value <= 100 for value in values):
                    result = dict(available=True, percent=max(values), status='available')
        except (OSError, ValueError, UnicodeError, subprocess.SubprocessError):
            pass
        with self._resource_lock:
            self._gpu = result

    def _resource_snapshot(self, now):
        with self._resource_lock:
            if now >= self._next_sample:
                self._next_sample = now + 5
                process_time = time.process_time()
                interval = now - self._sample_time
                process_cpu = None
                if interval >= 1:
                    process_cpu = min(100, max(0, 100 * (process_time - self._process_time) / interval / (os.cpu_count() or 1)))
                    self._sample_time, self._process_time = now, process_time
                ticks, memory, cpu = None, None, None
                try:
                    ticks, memory = _host_resources()
                except Exception:
                    # Optional host telemetry must never take down the health route.
                    pass
                if ticks and self._host_ticks:
                    total = ticks[0] - self._host_ticks[0]
                    idle = ticks[1] - self._host_ticks[1]
                    if total > 0:
                        cpu = round(min(100, max(0, 100 * (1 - idle / total))), 1)
                self._host_ticks = ticks
                self._resources = dict(cpu_percent=cpu, memory_percent=memory,
                                       process_cpu_percent=round(process_cpu, 1) if process_cpu is not None else None)
            if self._gpu_tool and now >= self._next_gpu_sample:
                self._next_gpu_sample = now + 30
                if not self._gpu['available']:
                    self._gpu = dict(available=False, percent=None, status='sampling')
                try:
                    Thread(target=self._sample_gpu, name='gpu-metrics', daemon=True).start()
                except RuntimeError:
                    self._gpu = dict(available=False, percent=None, status='unavailable')
            return {**self._resources, 'gpu': dict(self._gpu), 'sample_interval_seconds': 5,
                    'gpu_sample_interval_seconds': 30}

    def snapshot(self):
        now = time.monotonic()
        with self._lock:
            counts = dict(self._counts)
            recent = [dict(bucket) for bucket in self._requests if bucket['second'] > int(now) - 60]
        count = sum(bucket['count'] for bucket in recent)
        http = dict(window_seconds=60, requests=count,
                    average_ms=round(sum(bucket['total_ms'] for bucket in recent) / count, 1) if count else None,
                    max_ms=round(max((bucket['max_ms'] for bucket in recent), default=0), 1) if count else None,
                    slow_requests=sum(bucket['slow'] for bucket in recent),
                    errors_5xx=sum(bucket['errors'] for bucket in recent))
        return {"uptime_seconds": round(time.time() - self.started_at), **counts,
                'http_recent': http, 'resources': self._resource_snapshot(now)}


def configure_logging(folder: Path, level="INFO"):
    folder.mkdir(parents=True, exist_ok=True)
    # The bundled app is a local service. Per-asset access lines can create
    # hundreds of thousands of entries during one broadcast without adding
    # diagnostic value; warnings and real application events remain visible.
    logging.getLogger("werkzeug").setLevel(logging.WARNING)
    logging.getLogger("engineio.server").setLevel(logging.WARNING)
    logging.getLogger("socketio.server").setLevel(logging.WARNING)
    logger = logging.getLogger("tikreader")
    if logger.handlers: return logger
    logger.setLevel(getattr(logging, level, logging.INFO))
    handler = TimedRotatingFileHandler(folder / "tikreader.log", when="midnight", backupCount=30, encoding="utf-8")
    handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s %(message)s"))
    logger.addHandler(handler)
    return logger
