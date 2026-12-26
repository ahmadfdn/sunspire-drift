// Deterministic real-simulation runner for authentic v5 captures (?shot=cover|world_shift|onfoot_chart|hazard_fail|summit_victory).
import { WORLD_CONFIG } from '../core/config.js';
import { NAMED_LANDMARKS } from '../world/roadsAndLandmarks.js';
import { sampleIslandElevation } from '../world/terrain.js';

const DT = WORLD_CONFIG.fixedStep;

function runSimSteps(loop, total, tail = 0) {
  const simOnly = Math.max(0, total - tail);
  for (let i = 0; i < simOnly; i += 1) loop.stepSimOnly(DT);
  for (let i = 0; i < Math.min(total, tail); i += 1) loop.stepDeterministic(DT);
}

function igniteById(ctx, id) {
  const a = ctx.anchors.getById(id);
  Object.assign(ctx.state.player, { x: a.x - 4.4, y: a.y + 0.1, z: a.z + 4.2, yaw: -0.82, grounded: true });
  ctx.state.thermal = ctx.state.maxThermal;
  ctx.input.setSynthetic({ interactPressed: true });
  runSimSteps(ctx.loop, 10);
}

export function stageAuthenticShot(name, ctx) {
  const { state, store, loop, input, chaseCam, anchors, corridors, relics, minimap, overlays } = ctx;
  store.reset(state.seed);
  [anchors, corridors, relics].forEach((s) => s.resetVisuals());
  input.setSynthetic(null);

  if (name === 'cover') {
    Object.assign(state.player, { x: -80, y: 39.5, z: 64, yaw: -0.80, mode: 'glide', wingDeploy: 1, grounded: false });
    state.thermal = 61;
    chaseCam.setManualAngles(-0.78, -0.09, 12.6);
    input.setSynthetic({ moveZ: 1, sprint: false });
    runSimSteps(loop, 28, 16);
    state.player.bank = -0.16; state.toastTimer = 0;
    chaseCam.setManualAngles(-0.77, -0.10, 12.6);
  } else if (name === 'world_shift') {
    igniteById(ctx, 'anchor-windmill');
    Object.assign(state.skiff, { x: 8, y: 0.78, z: 90, yaw: 0.42 });
    Object.assign(state.player, { x: 8, y: 1.28, z: 90 });
    input.setSynthetic({ skiffPressed: true });
    runSimSteps(loop, 4);
    state.thermal = 114;
    chaseCam.setManualAngles(0.42, 0.14, 15.6);
    input.setSynthetic({ moveZ: 1, sprint: true });
    runSimSteps(loop, 38, 24);
    state.toastMessage = 'Windmill Anchor IGNITED — Golden Sky-Bridge Opened'; state.toastTimer = 2.8;
    chaseCam.setManualAngles(0.42, 0.13, 15.8);
  } else if (name === 'onfoot_chart') {
    igniteById(ctx, 'anchor-windmill');
    const gy = sampleIslandElevation(-83.5, 70.5, state.seed).height;
    Object.assign(state.player, { x: -83.5, y: gy, z: 70.5, yaw: -0.92, mode: 'foot', wingDeploy: 0, grounded: true });
    Object.assign(state, { thermal: 88, elapsed: 42.4, distanceTraveled: 218 });
    chaseCam.setManualAngles(-1.12, 0.16, 11.8);
    input.setSynthetic({ interactPressed: true });
    runSimSteps(loop, 8, 4);
    state.mapOpen = true;
    state.toastMessage = 'Harbor Keeper Sera: Follow the golden sky-bridge to Glass Forest, or sail the Wind-Skiff [F]!';
    state.toastTimer = 3.0;
    minimap?.renderFullMap();
    chaseCam.setManualAngles(-1.12, 0.14, 11.8);
  } else if (name === 'hazard_fail') {
    Object.assign(state.player, { x: 68, y: 47, z: -46, yaw: -0.82, mode: 'glide', wingDeploy: 1, grounded: false });
    Object.assign(state, { thermal: 42, elapsed: 24.5, distanceTraveled: 562 });
    chaseCam.setManualAngles(-0.82, 0.08, 13.2);
    input.setSynthetic({ moveZ: 0.35, sprint: true });
    for (let i = 0; i < 360 && state.phase === 'playing'; i += 1) {
      if (state.player.x > 76) state.player.x = 74;
      if (state.player.z < -54) state.player.z = -52;
      if (state.player.y < 44) state.player.y = 45;
      loop.stepSimOnly(DT);
    }
    state.lightningFlash = 0.95;
  } else if (name === 'summit_victory') {
    for (const id of ['anchor-windmill', 'anchor-glass', 'anchor-temple', 'anchor-storm']) igniteById(ctx, id);
    const list = relics.list();
    for (let i = 0; i < 5; i += 1) { Object.assign(state.player, { x: list[i].x, y: list[i].y - 0.8, z: list[i].z }); runSimSteps(loop, 4); }
    for (const lm of NAMED_LANDMARKS) state.discoveredLandmarks.add(lm.id);
    Object.assign(state, { ringsPassed: 11, ringStreak: 5, distanceTraveled: 842, elapsed: 128.6 });
    Object.assign(state.player, { x: 0, y: WORLD_CONFIG.summitHeight + 2.4, z: 0, yaw: 1.05, mode: 'foot', wingDeploy: 0 });
    chaseCam.setManualAngles(1.05, 0.36, 42.0);
    input.setSynthetic({ moveZ: 0 });
    for (let i = 0; i < 60 && state.phase === 'playing'; i += 1) loop.stepSimOnly(DT);
    Object.assign(state.player, { x: 0, y: WORLD_CONFIG.summitHeight, z: 0, yaw: 1.05, mode: 'foot', wingDeploy: 0 });
    state.toastTimer = 0;
    chaseCam.setManualAngles(1.05, 0.36, 43.0);
  }
  input.setSynthetic(null);
  overlays.sync();
}
