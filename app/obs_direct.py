"""WebSocket v5 controls for the local streaming program."""
import base64
import hashlib
import json
import queue
import threading
import time
from collections import deque
from uuid import uuid4
from flask import request, jsonify
from websockets.sync.client import connect

def authentication(password, salt, challenge):
    def digest(text):
        return base64.b64encode(hashlib.sha256(text.encode()).digest()).decode()
    return digest(digest(password+salt)+challenge)

class OBSDirect:
    clip_defaults = dict(enabled=False, threshold=12, window=10, cooldown=60,
                         microphone=False, mic_level=20)

    def __init__(self, app, runtime):
        self.r=runtime;self.password='';self.enabled=False;self.port=4455
        self.lock=threading.RLock();self.jobs=queue.Queue(20)
        self.clips = dict(self.clip_defaults)
        self.activity = deque(maxlen=1000)
        self.clip_session = None
        self.clip_revision = 0
        self.next_clip = 0
        self.clip_result = ''
        self.register(app)
        threading.Thread(target=self.worker,daemon=True).start()

    def call(self, kind, data=None, *, before_send=None):
        with self.lock:
            port,password=self.port,self.password
        try:
            with connect(f'ws://127.0.0.1:{port}',open_timeout=3,close_timeout=1,proxy=None,max_size=1048576) as ws:
                hello=json.loads(ws.recv(timeout=3))
                if hello.get('op')!=0:raise ValueError('Stream requiere WebSocket versión 5')
                identify={'rpcVersion':1,'eventSubscriptions':0}
                auth=hello['d'].get('authentication')
                if auth:identify['authentication']=authentication(password,auth['salt'],auth['challenge'])
                ws.send(json.dumps({'op':1,'d':identify}))
                if json.loads(ws.recv(timeout=3)).get('op')!=2:raise ValueError('Stream no aceptó la conexión')
                rid=uuid4().hex
                if before_send is not None:before_send()
                ws.send(json.dumps({'op':6,'d':{'requestType':kind,'requestId':rid,'requestData':data or {}}}))
                result=json.loads(ws.recv(timeout=3))
                if result.get('op')!=7 or result['d'].get('requestId')!=rid:raise ValueError('Respuesta inesperada de Stream')
                if not result['d']['requestStatus']['result']:raise ValueError('Stream rechazó la acción: '+str(result['d']['requestStatus'].get('comment','revisa la escena o fuente')))
                return result['d'].get('responseData',{})
        except ValueError:raise
        except Exception as exc:raise ValueError('No se pudo conectar a Stream. Revisa que esté abierto, el puerto y la contraseña de WebSocket.') from exc

    def execute(self, action, value):
        if not self.enabled:raise ValueError('Activa el control de Stream primero')
        if self.r.production.settings['emergency'] or self.r.production.settings['scene']!='talk':raise ValueError('Emisión silenciada')
        if action=='obs_scene':return self.call('SetCurrentProgramScene',{'sceneName':value})
        if action not in ('obs_show','obs_hide') or '|' not in value:raise ValueError('Indica Escena|Fuente')
        scene,source=value.split('|',1)
        item=self.call('GetSceneItemId',{'sceneName':scene.strip(),'sourceName':source.strip()})
        return self.call('SetSceneItemEnabled',{'sceneName':scene.strip(),'sceneItemId':item['sceneItemId'],'sceneItemEnabled':action=='obs_show'})

    def enqueue(self, action, value, name, event):
        if not self.enabled:return False
        try:self.jobs.put_nowait((action,value,name,event,self.r.feed_session,time.monotonic()));return True
        except queue.Full:return False

    def reset_clips(self):
        with self.lock:
            self.activity.clear()
            self.clip_revision += 1

    def validate_clips(self, data):
        if not isinstance(data, dict) or data.keys() != self.clip_defaults.keys():
            raise ValueError('Configuración de clips incompleta')
        if any(type(data[k]) is not bool for k in ('enabled', 'microphone')):
            raise ValueError('Activación de clips inválida')
        for key, high in (('threshold', 1000), ('window', 300), ('cooldown', 3600), ('mic_level', 100)):
            if type(data[key]) is not int or not 1 <= data[key] <= high:
                raise ValueError(f'Valor fuera de rango: {key}')
        return dict(data)

    def restore_clips(self, saved):
        if saved is not None:
            with self.lock:
                try:
                    self.clips = self.validate_clips(saved)
                except ValueError:
                    self.clips = dict(self.clip_defaults)
                    self.clip_result = 'Revisa la configuración guardada de los clips'
                self.reset_clips()

    def clips_allowed(self):
        production = self.r.production.settings
        return (self.clips['enabled'] and self.enabled and not production['emergency']
                and production['scene'] == 'talk' and not getattr(getattr(self.r, 'simulation', None), 'active', False))

    def live_connected(self):
        if self.r.state.get('connected'):
            return True
        manager = getattr(self.r, 'platform_manager', None)
        return bool(manager and any(row['state'] == 'connected' for row in manager.snapshot()['platforms']))

    def queue_clip(self, reason, now):
        if now < self.next_clip:
            return
        self.next_clip = now + self.clips['cooldown']
        try:
            self.jobs.put_nowait(('automatic_clip', self.clip_revision, 'Clip automático', reason,
                                  self.r.feed_session, now))
            self.clip_result = 'Captura solicitada a OBS'
        except queue.Full:
            self.clip_result = 'Cola de OBS llena'

    def activity_event(self, kind):
        with self.lock:
            if not self.clips_allowed() or kind not in ('comment', 'like', 'gift', 'subscribe', 'follow', 'share'):
                return
            if self.clip_session != self.r.feed_session:
                self.reset_clips()
                self.clip_session = self.r.feed_session
            now = time.monotonic()
            while self.activity and self.activity[0] <= now - self.clips['window']:
                self.activity.popleft()
            crossed = len(self.activity) == self.clips['threshold'] - 1
            self.activity.append(now)
            if crossed:
                self.queue_clip('Pico de eventos', now)

    def save_clip(self, revision, session, created):
        def check():
            if not self.live_connected() or session != self.r.feed_session:
                raise ValueError('El LIVE terminó')
            with self.lock:
                if (revision != self.clip_revision or not self.clips_allowed()
                        or time.monotonic() - created > 10):
                    raise ValueError('Captura automática cancelada')
        check()
        self.call('SaveReplayBuffer', before_send=check)

    def worker(self):
        while True:
            action,value,name,event,session,created=self.jobs.get()
            try:
                if session!=self.r.feed_session or time.monotonic()-created>10:raise ValueError('Acción de Stream caducada')
                if action == 'automatic_clip':
                    self.save_clip(value, session, created)
                    outcome = 'OBS guardó el clip · ' + event
                else:
                    self.execute(action,value);outcome='Stream confirmó la acción'
            except Exception as exc:outcome=str(exc)
            finally:self.jobs.task_done()
            if action == 'automatic_clip':
                with self.lock:self.clip_result = outcome
            with self.r.interactive.lock:self.r.interactive.record_trace(name,outcome,event,action)

    def register(self,app):
        @app.route('/operator/obs-clips', methods=['GET', 'POST'])
        def clip_settings():
            connected = self.live_connected()
            with self.lock:
                if request.method == 'POST':
                    try:
                        config = self.validate_clips(request.get_json(silent=True))
                    except ValueError as exc:
                        return jsonify(error=str(exc)), 400
                    if self.r.archive:
                        self.r.archive.set_setting('obs_clips', config)
                    self.clips = config
                    self.reset_clips()
                return jsonify(config=self.clips, obs_enabled=self.enabled, connected=connected,
                               ready=self.clips_allowed() and connected, session=self.r.feed_session,
                               result=self.clip_result)

        @app.post('/operator/obs-clips/mic')
        def clip_microphone_peak():
            data = request.get_json(silent=True)
            if not isinstance(data, dict) or type(data.get('level')) not in (int, float) or not 0 <= data['level'] <= 1:
                return jsonify(error='Nivel de micrófono inválido'), 400
            connected = self.live_connected()
            with self.lock:
                if (connected and self.clips_allowed() and self.clips['microphone']
                        and data.get('session') == self.r.feed_session
                        and data['level'] * 100 >= self.clips['mic_level']):
                    if self.clip_session != self.r.feed_session:
                        self.reset_clips()
                        self.clip_session = self.r.feed_session
                    self.queue_clip('Pico de micrófono', time.monotonic())
            return jsonify(ok=True)

        @app.route('/obs-direct',methods=['GET','POST'])
        def obs_config():
            if request.method=='POST':
                d=request.get_json(silent=True) or {}
                try:
                    port=int(d.get('port',self.port))
                    if not 1024<=port<=65535:raise ValueError('Puerto inválido')
                    with self.lock:
                        self.reset_clips()
                        self.port=port;self.enabled=d.get('enabled') is True
                        if d.get('clear_password'):self.password=''
                        elif d.get('password'):self.password=str(d['password'])[:512]
                except (ValueError,TypeError) as exc:return jsonify(error=str(exc)),400
            return jsonify(port=self.port,enabled=self.enabled,password_set=bool(self.password))

        @app.get('/obs-direct/scenes')
        def obs_scenes():
            try:return jsonify(self.call('GetSceneList'))
            except ValueError as exc:return jsonify(error=str(exc)),400

        @app.get('/obs-direct/sources')
        def obs_sources():
            try:return jsonify(self.call('GetSceneItemList',{'sceneName':request.args.get('scene','')}))
            except ValueError as exc:return jsonify(error=str(exc)),400

        @app.post('/obs-direct/action')
        def obs_action():
            d=request.get_json(silent=True) or {}
            try:self.execute(d.get('action'),str(d.get('value',''))[:300]);return jsonify(ok=True)
            except ValueError as exc:return jsonify(error=str(exc)),400
