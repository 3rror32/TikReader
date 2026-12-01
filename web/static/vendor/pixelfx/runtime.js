import * as confetti from "./src/fx/ui/confetti.js";
import * as coinCollect from "./src/fx/ui/coin-collect.js";
import * as achievement from "./src/fx/ui/achievement.js";
import { Painter } from "./src/core/painter.js";

const effects = { confetti, "coin-collect": coinCollect, achievement };

function composite(frame, out) {
  for (let i = 0; i < frame.w * frame.h; i++) {
    const color = frame.color[i], light = frame.light[i] & 0xffffff, at = i * 4;
    let r = color & 255, g = color >>> 8 & 255, b = color >>> 16 & 255, a = color >>> 24;
    if (light) {
      const lr = light & 255, lg = light >>> 8 & 255, lb = light >>> 16 & 255;
      if (a < 255) {
        const alpha = a / 255, nextAlpha = Math.min(1, Math.max(alpha, Math.max(lr, lg, lb) / 255));
        if (nextAlpha > 0) {
          r = Math.min(255, (r * alpha + lr) / nextAlpha);
          g = Math.min(255, (g * alpha + lg) / nextAlpha);
          b = Math.min(255, (b * alpha + lb) / nextAlpha); a = nextAlpha * 255;
        }
      } else { r = Math.min(255, r + lr); g = Math.min(255, g + lg); b = Math.min(255, b + lb); }
    }
    out[at] = r; out[at + 1] = g; out[at + 2] = b; out[at + 3] = a;
  }
  return out;
}

function shade(color, factor) {
  const value = Number.parseInt(color.slice(1), 16);
  return `#${[16, 8, 0].map(shift => Math.min(255, Math.round((value >> shift & 255) * factor)).toString(16).padStart(2, "0")).join("")}`;
}

function start(canvas, settings = {}) {
  const preset = settings.preset === "custom" ? "confetti" : settings.preset;
  const module = effects[preset] || confetti, { meta } = module;
  const duration = Math.max(2, Math.min(30, Number(settings.duration) || 5));
  const simulationRate = meta.duration / duration;
  const width = meta.size[0], height = meta.size[1], [originX, originY] = meta.origin;
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return () => {};
  const size = Math.max(20, Math.min(120, Number(settings.size) || 48));
  canvas.width = width; canvas.height = height;
  canvas.style.width = `min(${size * 5}px, 88vw)`;
  canvas.style.maxHeight = "58vh"; canvas.style.imageRendering = "pixelated";
  canvas.style.position = "absolute"; canvas.style.left = "50%"; canvas.style.top = "50%";
  canvas.style.transform = "translate(-50%, -50%)"; canvas.setAttribute("aria-hidden", "true");
  const frame = { w: width, h: height, ox: -originX, oy: -originY,
    color: new Uint32Array(width * height), light: new Uint32Array(width * height) };
  const pixels = new Uint8ClampedArray(width * height * 4), image = new ImageData(pixels, width, height);
  const painter = new Painter(frame).place(0, 0);
  const custom = settings.preset === "custom", color = /^#[0-9a-f]{6}$/i.test(settings.color || "") ? settings.color : "#ff4a5a";
  const options = { ...meta.options, ...(custom ? { palette: [shade(color, .38), shade(color, .62), color, shade(color, 1.2), shade(color, 1.55), "#ffffff", shade(color, .85)] } : {}) };
  if (preset === "confetti") options.density = settings.density;
  if (preset === "coin-collect") options.count = Math.max(2, Math.min(12, Math.round(Number(settings.density) / 8)));
  const effect = module.create(options);
  let previous = null, elapsed = 0, request = 0, stopped = false;
  function paint() {
    frame.color.fill(0); frame.light.fill(0); painter.reset().place(0, 0);
    painter.layer = "back"; effect.drawBack?.(painter); painter.layer = "front"; effect.draw(painter);
    composite(frame, pixels); context.putImageData(image, 0, 0);
  }
  function stop() {
    if (stopped) return; stopped = true; cancelAnimationFrame(request);
    context.clearRect(0, 0, width, height);
  }
  function draw(now) {
    if (stopped) return;
    const step = previous === null ? 0 : Math.min(.05, Math.max(0, (now - previous) / 1000));
    previous = now; elapsed += step; if (step) effect.update(step * simulationRate); paint();
    if (elapsed >= duration) stop(); else request = requestAnimationFrame(draw);
  }
  const reduced = settings.motion === "reduced" ||
    (settings.motion === "system" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  if (reduced) { effect.update(.32); paint(); return stop; }
  request = requestAnimationFrame(draw); return stop;
}

window.PixelFXOverlay = { start };
window.dispatchEvent(new Event("pixelfx:ready"));
