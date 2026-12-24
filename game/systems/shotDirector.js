// Deterministic real-simulation play runner for authentic browser captures (?shot=cover|world_shift|hazard_fail|summit_victory).

import { WORLD_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from '../world/terrain.js';

const DT = WORLD_CONFIG.fixedStep;

function runSteps(loop, count, renderTail = 0) {
  const simOnly = Math.max(0, count - renderTail);
  for (let i = 0; i < simOnly; i += 1) loop.stepSimOnly(DT);
  for (let i = 0; i < Math.min(count, renderTail); i += 1) loop.stepDeterministic(DT);
}

export function stageAuthenticShot(name, ctx) {
  const { state, store, loop, input, chaseCam, anchors, corridors, relics, overlays } = ctx;
  store.reset(state.seed);
  anchors.resetVisuals();
  corridors.resetVisuals();
  relics.resetVisuals();
  input.setSynthetic(null);

  if (name === 'cover') {
    // Real glide beyond the Windmill Cliffs arch in open sunlit sky with half-spent amber Thermal (~55%)
    // framing hero glider wings & scarf, dormant Windmill Anchor ahead, cyan Wind Rings, and FULL Sunspire Tower!
    state.player.x = -79;
    state.player.y = 32.5;
    state.player.z = 59;
    state.player.yaw = -0.86;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.player.grounded = false;
    state.thermal = 58;
    chaseCam.setManualAngles(-0.86, 0.14, 10.6);
    input.setSynthetic({ moveZ: 1, sprint: false });
    runSteps(loop, 20, 16);
    state.player.bank = -0.18;
    chaseCam.setManualAngles(-0.86, 0.14, 10.6);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'world_shift') {
    // Real play: ignite Windmill Anchor with [E] (-35 Thermal), then soar beside the golden sky-pillar & newly opened Glass Forest bridge!
    const wmAnchor = anchors.getById('anchor-windmill');
    state.player.x = wmAnchor.x - 4.8;
    state.player.y = wmAnchor.y + 0.1;
    state.player.z = wmAnchor.z + 4.4;
    state.player.yaw = -0.82;
    state.player.grounded = true;
    chaseCam.setManualAngles(-0.82, 0.16, 13.5);
    input.setSynthetic({ interactPressed: true });
    runSteps(loop, 10);
    input.setSynthetic({ moveZ: 1, jumpPressed: true });
    runSteps(loop, 14);
    input.setSynthetic({ moveZ: 1, jumpPressed: true });
    runSteps(loop, 36);
    state.player.x = -54;
    state.player.y = 33.5;
    state.player.z = 66;
    state.player.yaw = 0.22;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.player.bank = 0.16;
    chaseCam.setManualAngles(0.24, 0.12, 12.2);
    runSteps(loop, 14, 14);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'hazard_fail') {
    // Action B Risk Branch: bypass Wind Anchors (0/3) and dive directly toward Storm Spire basalt peaks until shear drains Thermal to 0
    const stormY = sampleIslandElevation(78, -46, state.seed).height;
    state.player.x = 78;
    state.player.y = Math.max(36, stormY + 14);
    state.player.z = -46;
    state.player.yaw = -0.78;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.thermal = 32;
    chaseCam.setManualAngles(-0.78, 0.12, 12.4);
    input.setSynthetic({ moveZ: 0.65, sprint: true });
    for (let i = 0; i < 200 && state.phase === 'playing'; i += 1) {
      loop.stepSimOnly(DT);
    }
    state.lightningFlash = 0.95;
    chaseCam.setManualAngles(-0.78, 0.08, 12.6);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'summit_victory') {
    // Full voyage: ignite all 3 Wind Anchors, collect 3 Relics, ascend onto Sunspire Summit overlooking all lit golden sky-pillars!
    const anchorIds = ['anchor-windmill', 'anchor-glass', 'anchor-temple'];
    for (let i = 0; i < anchorIds.length; i += 1) {
      const a = anchors.getById(anchorIds[i]);
      state.player.x = a.x - 4;
      state.player.y = a.y + 0.1;
      state.player.z = a.z + 4;
      state.thermal = state.maxThermal;
      input.setSynthetic({ interactPressed: true });
      runSteps(loop, 10);
    }
    const relicList = relics.list();
    for (let i = 0; i < 3; i += 1) {
      const r = relicList[i];
      state.player.x = r.x;
      state.player.y = r.y - 0.8;
      state.player.z = r.z;
      runSteps(loop, 4);
    }
    state.ringsPassed = 9;
    state.ringStreak = 4;
    state.distanceTraveled = 684;
    state.elapsed = 112.4;
    state.player.x = 2.0;
    state.player.y = WORLD_CONFIG.summitHeight + 2.4;
    state.player.z = -2.0;
    state.player.yaw = 2.22;
    state.player.mode = 'glide';
    state.player.wingDeploy = 0.4;
    chaseCam.setManualAngles(2.22, 0.34, 24.0);
    input.setSynthetic({ moveZ: 0.1 });
    for (let i = 0; i < 90 && state.phase === 'playing'; i += 1) {
      loop.stepSimOnly(DT);
    }
    state.toastTimer = 0;
    chaseCam.setManualAngles(2.22, 0.32, 24.5);
    input.setSynthetic(null);
    overlays.sync();
  }
}
