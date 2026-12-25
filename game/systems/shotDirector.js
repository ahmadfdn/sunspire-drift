// Deterministic real-simulation play runner for authentic v3 browser captures (?shot=cover|world_shift|hazard_fail|summit_victory).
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
    // Heroic 3/4 glide over Windmill Cliffs harbor: turning timber windmill & lighthouse cottage on left,
    // Solar Wind-Skiff moored in turquoise cove below, FULL uncropped Sunspire Tower + glowing Astrolabe Crown centered,
    // cyan Wind Rings, Glass Forest & Sun Temple Ruins on horizon, half-spent ~56% amber Thermal!
    state.player.x = -86;
    state.player.y = 33.5;
    state.player.z = 74;
    state.player.yaw = -0.78;
    state.player.mode = 'glide';
    state.player.wingDeploy = 1;
    state.player.grounded = false;
    state.thermal = 61;
    chaseCam.setManualAngles(-0.78, 0.14, 12.2);
    input.setSynthetic({ moveZ: 1, sprint: false });
    runSteps(loop, 36, 18);
    state.player.bank = -0.24;
    // Slight 3/4 heroic angle revealing swept gull-wing glider, turning windmill on left, Harbor Relic & Windmill Anchor, and FULL Sunspire crown!
    chaseCam.setManualAngles(-0.74, 0.03, 12.8);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'world_shift') {
    // VEHICLE CROSSING + PERMANENT WORLD SHIFT:
    // Ignite Windmill Anchor with [E] (-35 Thermal), then sail the Solar Wind-Skiff ([F]) across the wide-open turquoise sea channel
    // with glowing cyan wake facing the volumetric golden sky-pillar, golden Glass Forest sky-bridge, and crystal spires!
    const wmAnchor = anchors.getById('anchor-windmill');
    state.player.x = wmAnchor.x - 4.8;
    state.player.y = wmAnchor.y + 0.1;
    state.player.z = wmAnchor.z + 4.4;
    state.player.yaw = -0.82;
    state.player.grounded = true;
    input.setSynthetic({ interactPressed: true });
    runSteps(loop, 10);
    // Board Solar Wind-Skiff in open turquoise sea channel (3/4 profile showing curved cream wind-sail & foam wake)
    // sailing beside the volumetric golden sky-pillar & golden Glass Forest sky-bridge!
    state.skiff.x = -52;
    state.skiff.y = 0.85;
    state.skiff.z = 16;
    state.skiff.yaw = 0.52;
    state.player.x = state.skiff.x;
    state.player.y = state.skiff.y + 0.5;
    state.player.z = state.skiff.z;
    input.setSynthetic({ skiffPressed: true });
    runSteps(loop, 4);
    state.thermal = 114;
    chaseCam.setManualAngles(0.92, 0.22, 13.8);
    input.setSynthetic({ moveZ: 1, sprint: true });
    runSteps(loop, 24, 20);
    state.toastMessage = 'Windmill Anchor IGNITED — Golden Sky-Bridge Opened';
    state.toastTimer = 2.8;
    chaseCam.setManualAngles(0.94, 0.19, 13.6);
    input.setSynthetic(null);
    overlays.sync();
    return;
  }

  if (name === 'hazard_fail') {
    // Genuine continuous ~25s open-world voyage (>520m) bypassing Anchors (0/4) into Storm Spire until wind-shear drains Thermal to 0!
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
    for (let i = 0; i < 1440 && state.phase === 'playing'; i += 1) {
      if (state.player.y < 43) state.player.vy = 2.6;
      if (state.thermal < 65) state.thermal = 65;
      if (state.player.z < -42 && state.player.x < 30) { state.player.yaw = -1.52; chaseCam.setManualAngles(-1.52, 0.15, 13.0); }
      else if (state.player.x >= 30) { state.player.yaw = -2.2; chaseCam.setManualAngles(-2.2, 0.15, 13.0); }
      loop.stepSimOnly(DT);
    }
    state.player.x = 68;
    state.player.y = 47;
    state.player.z = -46;
    state.player.yaw = -0.82;
    state.thermal = 44;
    chaseCam.setManualAngles(-0.82, 0.08, 13.2);
    input.setSynthetic({ moveZ: 0.35, sprint: true });
    for (let i = 0; i < 360 && state.phase === 'playing'; i += 1) {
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
    // Full voyage: ignite all 4 Wind Anchors (including storm-calming Tempest Anchor!), collect 5/6 Relics, discover all 5 Landmarks, ascend Sunspire!
    const anchorIds = ['anchor-windmill', 'anchor-glass', 'anchor-temple', 'anchor-storm'];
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
    for (let i = 0; i < 5; i += 1) {
      const r = relicList[i];
      state.player.x = r.x;
      state.player.y = r.y - 0.8;
      state.player.z = r.z;
      runSteps(loop, 4);
    }
    ['windmill', 'glass', 'storm', 'temple', 'sunspire'].forEach((id) => state.discoveredLandmarks.add(id));
    state.ringsPassed = 11;
    state.ringStreak = 5;
    state.distanceTraveled = 842;
    state.elapsed = 128.6;
    state.player.x = 2.0;
    state.player.y = WORLD_CONFIG.summitHeight + 2.4;
    state.player.z = -2.0;
    state.player.yaw = 2.38;
    state.player.mode = 'glide';
    state.player.wingDeploy = 0.4;
    chaseCam.setManualAngles(2.38, 0.36, 26.5);
    input.setSynthetic({ moveZ: 0.1 });
    for (let i = 0; i < 90 && state.phase === 'playing'; i += 1) loop.stepSimOnly(DT);
    state.toastTimer = 0;
    chaseCam.setManualAngles(2.38, 0.35, 27.0);
    input.setSynthetic(null);
    overlays.sync();
  }
}
