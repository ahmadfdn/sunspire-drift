// Deterministic fixed-timestep simulation loop with hitstop dilation and FPS/WebGL telemetry.
import { WORLD_CONFIG } from './config.js';

export function createGameLoop({ onSimStep, onRenderStep, getRendererInfo }) {
  let running = false, rafId = 0, lastMs = 0, acc = 0, hitstop = 0, timeScale = 1, fps = 60, frameCount = 0;

  function triggerHitstop(ms, scale = 0.08) { hitstop = Math.max(hitstop, ms / 1000); timeScale = scale; }
  function stepSimOnly(dt) { onSimStep(dt); }
  function stepDeterministic(dt) { onSimStep(dt); onRenderStep(dt, dt); }

  function tick(nowMs) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    if (lastMs === 0) { lastMs = nowMs; return; }
    const rawDt = Math.min(WORLD_CONFIG.maxFrameDt, Math.max(1e-4, (nowMs - lastMs) / 1000));
    lastMs = nowMs; fps = fps * 0.9 + (1 / rawDt) * 0.1; frameCount += 1;
    if (hitstop > 0) { hitstop -= rawDt; if (hitstop <= 0) { hitstop = 0; timeScale = 1; } }
    const simDt = rawDt * timeScale; acc += simDt;
    for (let n = 0; acc >= WORLD_CONFIG.fixedStep && n < 5; n += 1) { onSimStep(WORLD_CONFIG.fixedStep); acc -= WORLD_CONFIG.fixedStep; }
    onRenderStep(rawDt, simDt);
  }

  function start() { if (running) return; running = true; lastMs = 0; acc = 0; rafId = requestAnimationFrame(tick); }
  function stop() { running = false; if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }
  function getDiagnostics() {
    const i = getRendererInfo ? getRendererInfo() : null;
    return { fps: Math.round(fps), frameCount, calls: i ? i.render.calls : 0, triangles: i ? i.render.triangles : 0, geometries: i ? i.memory.geometries : 0, textures: i ? i.memory.textures : 0 };
  }
  return { start, stop, triggerHitstop, stepSimOnly, stepDeterministic, getDiagnostics };
}
