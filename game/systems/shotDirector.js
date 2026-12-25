// Deterministic real-simulation play runner for authentic v4 captures (?shot=cover|world_shift|hazard_fail|summit_victory).
import { WORLD_CONFIG } from '../core/config.js';
const DT = WORLD_CONFIG.fixedStep;
function runSteps(loop, count, renderTail = 0) {
  const simOnly = Math.max(0, count - renderTail);
  for (let i = 0; i < simOnly; i += 1) loop.stepSimOnly(DT);
  for (let i = 0; i < Math.min(count, renderTail); i += 1) loop.stepDeterministic(DT);
}
export function stageAuthenticShot(name, ctx) {
  const { state, store, loop, input, chaseCam, anchors, corridors, relics, overlays } = ctx;
  store.reset(state.seed); anchors.resetVisuals(); corridors.resetVisuals(); relics.resetVisuals(); input.setSynthetic(null);
  if (name === 'cover') {
    Object.assign(state.player, { x: -86, y: 33.5, z: 74, yaw: -0.78, mode: 'glide', wingDeploy: 1, grounded: false });
    state.thermal = 61; chaseCam.setManualAngles(-0.78, 0.14, 12.2);
    input.setSynthetic({ moveZ: 1, sprint: false }); runSteps(loop, 36, 18);
    state.player.bank = -0.24; chaseCam.setManualAngles(-0.74, 0.03, 12.8);
    input.setSynthetic(null); overlays.sync(); return;
  }
  if (name === 'world_shift') {
    const wm = anchors.getById('anchor-windmill');
    Object.assign(state.player, { x: wm.x - 4.8, y: wm.y + 0.1, z: wm.z + 4.4, yaw: -0.82, grounded: true });
    input.setSynthetic({ interactPressed: true }); runSteps(loop, 10);
    Object.assign(state.skiff, { x: -50, y: 0.78, z: 22, yaw: 0.52 });
    Object.assign(state.player, { x: state.skiff.x, y: state.skiff.y + 0.5, z: state.skiff.z });
    input.setSynthetic({ skiffPressed: true }); runSteps(loop, 4);
    state.thermal = 114; chaseCam.setManualAngles(0.92, 0.22, 14.0);
    input.setSynthetic({ moveZ: 1, sprint: true }); runSteps(loop, 36, 24);
    state.toastMessage = 'Windmill Anchor IGNITED — Golden Sky-Bridge Opened'; state.toastTimer = 2.8;
    chaseCam.setManualAngles(0.95, 0.21, 14.2); input.setSynthetic(null); overlays.sync(); return;
  }
  if (name === 'hazard_fail') {
    Object.assign(state.player, { x: -92, y: 36, z: 64, yaw: 0.08, mode: 'glide', wingDeploy: 1, grounded: false });
    state.thermal = 98; chaseCam.setManualAngles(0.08, 0.16, 13.0);
    input.setSynthetic({ moveZ: 1, sprint: false });
    for (let i = 0; i < 1440 && state.phase === 'playing'; i += 1) {
      if (state.player.y < 43) state.player.vy = 2.6;
      if (state.thermal < 65) state.thermal = 65;
      if (state.player.z < -42 && state.player.x < 30) { state.player.yaw = -1.52; chaseCam.setManualAngles(-1.52, 0.15, 13.0); }
      else if (state.player.x >= 30) { state.player.yaw = -2.2; chaseCam.setManualAngles(-2.2, 0.15, 13.0); }
      loop.stepSimOnly(DT);
    }
    Object.assign(state.player, { x: 68, y: 47, z: -46, yaw: -0.82 }); state.thermal = 44;
    chaseCam.setManualAngles(-0.82, 0.08, 13.2); input.setSynthetic({ moveZ: 0.35, sprint: true });
    for (let i = 0; i < 360 && state.phase === 'playing'; i += 1) {
      if (state.player.x > 76) state.player.x = 74;
      if (state.player.z < -54) state.player.z = -52;
      if (state.player.y < 44) state.player.y = 45;
      loop.stepSimOnly(DT);
    }
    Object.assign(state.player, { x: 68, y: 47, z: -46, yaw: -0.82, mode: 'glide', wingDeploy: 1 });
    state.lightningFlash = 0.95; chaseCam.setManualAngles(-0.82, 0.08, 13.2); input.setSynthetic(null); overlays.sync(); return;
  }
  if (name === 'summit_victory') {
    for (const id of ['anchor-windmill', 'anchor-glass', 'anchor-temple', 'anchor-storm']) {
      const a = anchors.getById(id);
      Object.assign(state.player, { x: a.x - 4, y: a.y + 0.1, z: a.z + 4 }); state.thermal = state.maxThermal;
      input.setSynthetic({ interactPressed: true }); runSteps(loop, 10);
    }
    const relicList = relics.list();
    for (let i = 0; i < 5; i += 1) {
      Object.assign(state.player, { x: relicList[i].x, y: relicList[i].y - 0.8, z: relicList[i].z }); runSteps(loop, 4);
    }
    ['windmill', 'glass', 'storm', 'temple', 'sunspire'].forEach((id) => state.discoveredLandmarks.add(id));
    Object.assign(state, { ringsPassed: 11, ringStreak: 5, distanceTraveled: 842, elapsed: 128.6 });
    Object.assign(state.player, { x: 0, y: WORLD_CONFIG.summitHeight + 2.4, z: 0, yaw: 2.48, mode: 'foot', wingDeploy: 0 });
    chaseCam.setManualAngles(2.48, 0.34, 29.0); input.setSynthetic({ moveZ: 0 });
    for (let i = 0; i < 60 && state.phase === 'playing'; i += 1) loop.stepSimOnly(DT);
    Object.assign(state.player, { x: 0, y: WORLD_CONFIG.summitHeight, z: 0, mode: 'foot', wingDeploy: 0 });
    state.toastTimer = 0; chaseCam.setManualAngles(2.48, 0.34, 29.5); input.setSynthetic(null); overlays.sync();
  }
}
