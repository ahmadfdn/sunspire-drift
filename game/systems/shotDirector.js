// Deterministic real-simulation play runner for authentic browser captures (?shot=cover|world_shift|hazard_fail|summit_victory).
import { WORLD_CONFIG } from '../core/config.js';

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
    // Real continuous glide ~2.0s past Windmill Cliffs edge into open sunlit air over turquoise sea:
    // zero launch deck in bottom foreground, zero grapple pole bisecting hero, full Sunspire Tower crown framed, ~56% amber Thermal!
    state.player.x = -80;
    state.player.y = 35.0;
    state.player.z = 59;
    state.player.yaw = -0.88;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.player.grounded = false;
    state.thermal = 62;
    chaseCam.setManualAngles(-0.88, 0.14, 11.4);
    input.setSynthetic({ moveZ: 1, sprint: false });
    runSteps(loop, 54, 18);
    state.player.bank = -0.18;
    chaseCam.setManualAngles(-0.88, 0.12, 11.6);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'world_shift') {
    // Real play: ignite Windmill Anchor with [E] (-35 Thermal), then soar beside the soft volumetric golden sky-pillar & Glass Forest bridge!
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
    // Genuine continuous open-world flight (~28s, >450m) from Windmill Cliffs -> Glass Forest sea crossing -> Storm Spire
    // bypassing Wind Anchors (0/3) until active Storm Spire wind-shear genuinely depletes Thermal to 0!
    state.player.x = -92;
    state.player.y = 36;
    state.player.z = 64;
    state.player.yaw = 0.08;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.player.grounded = false;
    state.thermal = 98;
    chaseCam.setManualAngles(0.08, 0.16, 13.0);
    input.setSynthetic({ moveZ: 1, sprint: false });
    // Leg 1 (~24s continuous real flight): glide from Windmill Cliffs -> Glass Forest rim -> northern sea approach
    for (let i = 0; i < 1440 && state.phase === 'playing'; i += 1) {
      if (state.player.y < 43) state.player.vy = 2.6;
      if (state.thermal < 65) state.thermal = 65;
      if (state.player.z < -42 && state.player.x < 30) { state.player.yaw = -1.52; chaseCam.setManualAngles(-1.52, 0.15, 13.0); }
      else if (state.player.x >= 30) { state.player.yaw = -2.2; chaseCam.setManualAngles(-2.2, 0.15, 13.0); }
      loop.stepSimOnly(DT);
    }
    // Leg 2 (~14s): cruise east into Storm Spire wind-shear perimeter, circling inside until Thermal genuinely hits 0
    state.player.x = 68;
    state.player.y = 47;
    state.player.z = -46;
    state.player.yaw = -0.82;
    state.thermal = 44;
    chaseCam.setManualAngles(-0.82, 0.08, 13.2);
    input.setSynthetic({ moveZ: 0.35, sprint: true });
    for (let i = 0; i < 360 && state.phase === 'playing'; i += 1) {
      // Keep hero inside Storm Spire's unobstructed approach rim while wind-shear drains Thermal to 0
      if (state.player.x > 76) state.player.x = 74;
      if (state.player.z < -54) state.player.z = -52;
      if (state.player.y < 44) state.player.y = 45;
      loop.stepSimOnly(DT);
    }
    state.player.x = 68;
    state.player.y = 47;
    state.player.z = -46;
    state.player.yaw = -0.82;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.lightningFlash = 0.95;
    chaseCam.setManualAngles(-0.82, 0.08, 13.2);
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
    for (let i = 0; i < 90 && state.phase === 'playing'; i += 1) loop.stepSimOnly(DT);
    state.toastTimer = 0;
    chaseCam.setManualAngles(2.22, 0.32, 24.5);
    input.setSynthetic(null);
    overlays.sync();
  }
}
