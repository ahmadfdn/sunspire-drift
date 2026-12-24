// Deterministic fixed-timestep simulation loop with hitstop dilation and FPS/WebGL telemetry.

import { WORLD_CONFIG } from './config.js';

export function createGameLoop({ onSimStep, onRenderStep, getRendererInfo }) {
  let running = false;
  let rafId = 0;
  let lastTimeMs = 0;
  let accumulator = 0;
  let hitstopRemaining = 0;
  let timeScale = 1;
  let fpsSmooth = 60;
  let frameCount = 0;

  function triggerHitstop(durationMs, scale = 0.08) {
    hitstopRemaining = Math.max(hitstopRemaining, durationMs / 1000);
    timeScale = scale;
  }

  function stepSimOnly(dt) {
    onSimStep(dt);
  }

  function stepDeterministic(dt) {
    onSimStep(dt);
    onRenderStep(dt, dt);
  }

  function tick(nowMs) {
    if (!running) return;
    rafId = requestAnimationFrame(tick);
    if (lastTimeMs === 0) {
      lastTimeMs = nowMs;
      return;
    }
    const rawDt = Math.min(WORLD_CONFIG.maxFrameDt, Math.max(0.0001, (nowMs - lastTimeMs) / 1000));
    lastTimeMs = nowMs;
    fpsSmooth = fpsSmooth * 0.9 + (1 / rawDt) * 0.1;
    frameCount += 1;

    if (hitstopRemaining > 0) {
      hitstopRemaining -= rawDt;
      if (hitstopRemaining <= 0) {
        hitstopRemaining = 0;
        timeScale = 1;
      }
    }

    const simDt = rawDt * timeScale;
    accumulator += simDt;
    const step = WORLD_CONFIG.fixedStep;
    let substeps = 0;
    while (accumulator >= step && substeps < 5) {
      onSimStep(step);
      accumulator -= step;
      substeps += 1;
    }
    onRenderStep(rawDt, simDt);
  }

  function start() {
    if (running) return;
    running = true;
    lastTimeMs = 0;
    accumulator = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function getDiagnostics() {
    const info = getRendererInfo ? getRendererInfo() : null;
    return {
      fps: Math.round(fpsSmooth),
      frameCount,
      calls: info ? info.render.calls : 0,
      triangles: info ? info.render.triangles : 0,
      geometries: info ? info.memory.geometries : 0,
      textures: info ? info.memory.textures : 0,
    };
  }

  return { start, stop, triggerHitstop, stepSimOnly, stepDeterministic, getDiagnostics };
}
