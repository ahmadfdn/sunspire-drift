// SUNSPIRE DRIFT v4 entry: renderer, biomes, roads/landmarks, Wayfarers/Sky-Mantas, traversal, VFX, audio & HUD.
import * as THREE from 'three';
import { WORLD_CONFIG } from './config.js';
import { createEventBus } from './events.js';
import { createGameLoop } from './loop.js';
import { createGameState } from './state.js';
import { createMaterialKit } from '../world/materials.js';
import { createSkyAndLighting } from '../world/skyAndLighting.js';
import { createIslandsMesh } from '../world/islandsMesh.js';
import { createSunspireTower } from '../world/sunspireTower.js';
import { createWindmillBiome } from '../world/windmillBiome.js';
import { createGlassForestBiome } from '../world/glassForestBiome.js';
import { createStormAndTempleBiomes } from '../world/stormAndTempleBiomes.js';
import { createRoadsAndLandmarks, NAMED_LANDMARKS } from '../world/roadsAndLandmarks.js';
import { createWayfarersAndWildlife } from '../world/wayfarersAndWildlife.js';
import { createHeroModel } from '../player/heroModel.js';
import { createWindSkiff } from '../player/windSkiff.js';
import { createInputController } from '../player/inputController.js';
import { createMovementPhysics } from '../player/movementPhysics.js';
import { createChaseCamera } from '../player/chaseCamera.js';
import { createWindAnchorsSystem } from '../systems/windAnchors.js';
import { createWindCorridorsSystem } from '../systems/windCorridors.js';
import { createRelicsAndGrappleSystem } from '../systems/relicsAndGrapple.js';
import { createStormHazardSystem } from '../systems/stormHazard.js';
import { createQuestDirector } from '../systems/questDirector.js';
import { createAudioEngine } from '../systems/audioEngine.js';
import { stageAuthenticShot } from '../systems/shotDirector.js';
import { createVfxTextureAtlas } from '../vfx/vfxTextures.js';
import { createWindAndTrailsVfx } from '../vfx/windAndTrails.js';
import { createAnchorPillarsVfx } from '../vfx/anchorPillars.js';
import { createStormVfx } from '../vfx/stormVfx.js';
import { createCompassBar } from '../ui/compassBar.js';
import { createMinimapCanvas } from '../ui/minimapCanvas.js';
import { createThermalRing } from '../ui/thermalRing.js';
import { createOverlays } from '../ui/overlays.js';
function bootSunspireDrift() {
  const q = new URLSearchParams(window.location.search), seed = Number(q.get('seed')) || WORLD_CONFIG.defaultSeed, shot = q.get('shot');
  const cv = document.getElementById('game-canvas'), ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(shot) });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); ren.setSize(window.innerWidth, window.innerHeight, false);
  ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.08; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, window.innerWidth / Math.max(1, window.innerHeight), 0.35, 920);
  const bus = createEventBus(), store = createGameState(seed), { state: st } = store;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) st.reducedMotion = true;
  const mat = createMaterialKit(seed), vfxA = createVfxTextureAtlas(), sky = createSkyAndLighting(sc, seed);
  const isl = createIslandsMesh(sc, mat, seed), twr = createSunspireTower(sc, mat);
  const wm = createWindmillBiome(sc, mat, seed), gf = createGlassForestBiome(sc, mat, seed), stmT = createStormAndTempleBiomes(sc, mat, seed);
  const rds = createRoadsAndLandmarks(sc, mat, seed), wfr = createWayfarersAndWildlife(sc, mat, st, bus);
  const hero = createHeroModel(sc, mat), skf = createWindSkiff(sc, mat), inp = createInputController(cv, st, bus);
  const anc = createWindAnchorsSystem(sc, mat, st, bus), cor = createWindCorridorsSystem(sc, mat, st, bus, anc);
  const rel = createRelicsAndGrappleSystem(sc, mat, st, bus), stm = createStormHazardSystem(st, bus), qst = createQuestDirector(st, bus, anc);
  const mov = createMovementPhysics(st, bus, cor, rel, anc), cCam = createChaseCamera(cam, st), aud = createAudioEngine(st, bus);
  const wVfx = createWindAndTrailsVfx(sc, vfxA, st, bus), pVfx = createAnchorPillarsVfx(sc, vfxA, anc), sVfx = createStormVfx(sc, vfxA, st, bus);
  const cmp = createCompassBar(anc, rel, st), map = createMinimapCanvas(anc, rel, st), tRing = createThermalRing(cam, st, anc, rel, wfr);
  let loop;
  const act = {
    togglePause() { st.phase = st.phase === 'playing' ? 'paused' : st.phase === 'paused' ? 'playing' : st.phase; ovl.sync(); },
    toggleMap() { if (st.phase !== 'playing') return; st.mapOpen = !st.mapOpen; if (st.mapOpen) map.renderFullMap(); ovl.sync(); },
    toggleReducedMotion() { st.reducedMotion = !st.reducedMotion; ovl.sync(); },
    toggleAudio() { st.audioMuted = !st.audioMuted; aud.setMuted(st.audioMuted); ovl.sync(); },
    respawnSafe() { stm.respawnAtSafeAnchor(); ovl.sync(); },
    continueAfterVictory() { st.freeRoamAfterVictory = true; st.phase = 'playing'; ovl.sync(); },
    restartVoyage() { store.reset(st.seed); anc.resetVisuals(); cor.resetVisuals(); rel.resetVisuals(); wfr.resetVisuals(); pVfx.resetVisuals(); wVfx.reset(); cCam.snapToPlayer(); ovl.sync(); },
  };
  const ovl = createOverlays(st, bus, act); inp.bindActions(act);
  bus.on('anchorIgnited', (e) => { if (!st.reducedMotion) { loop.triggerHitstop(75, 0.08); cCam.addTrauma(0.42); cCam.punchFov(5.5); } pVfx.activatePillar(e.anchorId); cor.unlockForAnchor(e.anchorId); ovl.showToast(`${e.name} IGNITED — Golden Sky-Bridge Opened`); });
  bus.on('wayfarerSpoken', (e) => ovl.showToast(`${e.name}: ${e.tip}`));
  bus.on('landmarkDiscovered', (e) => ovl.showToast(`LANDMARK DISCOVERED — ${e.name} (${st.discoveredLandmarks.size}/12)`));
  bus.on('ringBoost', () => { if (!st.reducedMotion) { cCam.punchFov(6.5); cCam.addTrauma(0.14); } });
  bus.on('relicCollected', (e) => { if (!st.reducedMotion) { cCam.addTrauma(0.24); cCam.punchFov(4.0); } ovl.showToast(`SKY RELIC CLAIMED — ${e.name} (${st.collectedRelics.size}/6)`); });
  bus.on('thermalDepleted', () => { if (!st.reducedMotion) { loop.triggerHitstop(85, 0.05); cCam.addTrauma(0.65); } ovl.sync(); });
  bus.on('summitReached', () => { if (!st.reducedMotion) { cCam.addTrauma(0.3); cCam.punchFov(5.0); } ovl.sync(); });
  function onSimStep(dt) {
    if (st.phase !== 'playing' || st.mapOpen) return;
    st.elapsed += dt; if (st.toastTimer > 0) st.toastTimer = Math.max(0, st.toastTimer - dt);
    const fi = inp.sample(); mov.step(dt, fi, cCam.getYaw()); anc.step(dt, fi.interactPressed); wfr.step(dt, fi.interactPressed); cor.step(dt); rel.step(dt); stm.step(dt); qst.step(dt); aud.update(dt);
  }
  function onRenderStep(rDt, sDt) {
    const aDt = st.phase === 'playing' ? sDt : 0;
    sky.update(rDt, st.elapsed); isl.update(st.elapsed); twr.update(st.elapsed, st.ignitedAnchors.size); wm.update(st.elapsed); gf.update(st.elapsed); stmT.update(st.elapsed); rds.update(st.elapsed); wfr.update(st.elapsed); hero.update(rDt, st);
    const ag = st.player.mode === 'grapple' && st.player.grappleTargetId ? rel.getGrappleById(st.player.grappleTargetId) : null;
    hero.setGrappleBeam(Boolean(ag), ag); skf.update(rDt, st); anc.updateVisuals(st.elapsed); cor.updateVisuals(st.elapsed); rel.updateVisuals(st.elapsed);
    wVfx.update(rDt, aDt, hero, skf); pVfx.update(rDt, st.elapsed); sVfx.update(rDt, st.elapsed); cCam.update(rDt, inp.consumeLookDelta()); ren.render(sc, cam);
    cmp.update(cCam.getYaw()); map.update(); tRing.update(hero); ovl.updateFrame();
  }
  loop = createGameLoop({ onSimStep, onRenderStep, getRendererInfo: () => ren.info });
  window.addEventListener('resize', () => { cam.aspect = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight); cam.updateProjectionMatrix(); ren.setSize(window.innerWidth, window.innerHeight, false); });
  cCam.snapToPlayer(); ovl.sync();
  window.__SUNSPIRE__ = {
    getState: () => store.snapshot(), getDiagnostics: () => loop.getDiagnostics(),
    getWorldInfo: () => ({ anchors: anc.list(), relics: rel.list(), landmarks: NAMED_LANDMARKS, wayfarers: wfr.list(), rings: cor.ringCount(), grapplePerches: rel.grappleCount() }),
    setInput: (o) => inp.setSynthetic(o), setCameraAngles: (y, p, d) => cCam.setManualAngles(y, p, d),
    stepFrames: (n) => { for (let i = 0; i < n; i += 1) loop.stepDeterministic(WORLD_CONFIG.fixedStep); },
    triggerAction: (n) => { if (act[n]) act[n](); },
    stageShot: (n) => stageAuthenticShot(n, { state: st, store, loop, input: inp, chaseCam: cCam, anchors: anc, corridors: cor, relics: rel, storm: stm, quests: qst, overlays: ovl }),
  };
  if (shot) { window.__SUNSPIRE__.stageShot(shot); onRenderStep(1 / 60, 0); } else loop.start();
}
bootSunspireDrift();
