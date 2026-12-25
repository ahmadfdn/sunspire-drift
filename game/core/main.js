// SUNSPIRE DRIFT entry module: wires renderer, world biomes, hero traversal, systems, VFX, audio, and HUD.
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
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || WORLD_CONFIG.defaultSeed;
  const shotName = params.get('shot');
  const canvas = document.getElementById('game-canvas');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(shotName) });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / Math.max(1, window.innerHeight), 0.35, 920);
  const bus = createEventBus();
  const store = createGameState(seed);
  const { state } = store;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.reducedMotion = true;

  const materials = createMaterialKit(seed);
  const vfxAtlas = createVfxTextureAtlas();
  const sky = createSkyAndLighting(scene, seed);
  const islands = createIslandsMesh(scene, materials, seed);
  const tower = createSunspireTower(scene, materials);
  const windmills = createWindmillBiome(scene, materials, seed);
  const glassForest = createGlassForestBiome(scene, materials, seed);
  const stormTemple = createStormAndTempleBiomes(scene, materials, seed);

  const hero = createHeroModel(scene, materials);
  const skiff = createWindSkiff(scene, materials);
  const input = createInputController(canvas, state, bus);
  const anchors = createWindAnchorsSystem(scene, materials, state, bus);
  const corridors = createWindCorridorsSystem(scene, materials, state, bus, anchors);
  const relics = createRelicsAndGrappleSystem(scene, materials, state, bus);
  const storm = createStormHazardSystem(state, bus);
  const quests = createQuestDirector(state, bus, anchors, relics);
  const movement = createMovementPhysics(state, bus, corridors, relics, anchors);
  const chaseCam = createChaseCamera(camera, state);
  const audio = createAudioEngine(state, bus);
  const windVfx = createWindAndTrailsVfx(scene, vfxAtlas, state, bus);
  const pillarVfx = createAnchorPillarsVfx(scene, vfxAtlas, anchors);
  const stormVfx = createStormVfx(scene, vfxAtlas, state, bus);
  const compass = createCompassBar(anchors, relics, state);
  const minimap = createMinimapCanvas(anchors, relics, state);
  const thermalRing = createThermalRing(camera, state, anchors, relics);

  let loop;
  const actions = {
    togglePause() { state.phase = state.phase === 'playing' ? 'paused' : state.phase === 'paused' ? 'playing' : state.phase; overlays.sync(); },
    toggleMap() { if (state.phase !== 'playing') return; state.mapOpen = !state.mapOpen; if (state.mapOpen) minimap.renderFullMap(); overlays.sync(); },
    toggleReducedMotion() { state.reducedMotion = !state.reducedMotion; overlays.sync(); },
    toggleAudio() { state.audioMuted = !state.audioMuted; audio.setMuted(state.audioMuted); overlays.sync(); },
    respawnSafe() { storm.respawnAtSafeAnchor(); overlays.sync(); },
    continueAfterVictory() { state.freeRoamAfterVictory = true; state.phase = 'playing'; overlays.sync(); },
    restartVoyage() {
      store.reset(state.seed); anchors.resetVisuals(); corridors.resetVisuals(); relics.resetVisuals();
      pillarVfx.resetVisuals(); windVfx.reset(); chaseCam.snapToPlayer(); overlays.sync();
    },
  };
  const overlays = createOverlays(state, bus, actions);
  input.bindActions(actions);

  bus.on('anchorIgnited', (e) => {
    if (!state.reducedMotion) { loop.triggerHitstop(75, 0.08); chaseCam.addTrauma(0.42); chaseCam.punchFov(5.5); }
    pillarVfx.activatePillar(e.anchorId); corridors.unlockForAnchor(e.anchorId);
    overlays.showToast(`${e.name} IGNITED — Golden Sky-Bridge Opened`);
  });
  bus.on('ringBoost', () => { if (!state.reducedMotion) { chaseCam.punchFov(6.5); chaseCam.addTrauma(0.14); } });
  bus.on('relicCollected', (e) => {
    if (!state.reducedMotion) { chaseCam.addTrauma(0.24); chaseCam.punchFov(4.0); }
    overlays.showToast(`SKY RELIC CLAIMED — ${e.name} (${state.collectedRelics.size}/6)`);
  });
  bus.on('thermalDepleted', () => { if (!state.reducedMotion) { loop.triggerHitstop(85, 0.05); chaseCam.addTrauma(0.65); } overlays.sync(); });
  bus.on('summitReached', () => { if (!state.reducedMotion) { chaseCam.addTrauma(0.3); chaseCam.punchFov(5.0); } overlays.sync(); });

  function onSimStep(dt) {
    if (state.phase !== 'playing' || state.mapOpen) return;
    state.elapsed += dt;
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    const frameInput = input.sample();
    movement.step(dt, frameInput, chaseCam.getYaw());
    anchors.step(dt, frameInput.interactPressed);
    corridors.step(dt); relics.step(dt); storm.step(dt); quests.step(dt); audio.update(dt);
  }

  function onRenderStep(realDt, simDt) {
    const activeDt = state.phase === 'playing' ? simDt : 0;
    sky.update(realDt, state.elapsed); islands.update(state.elapsed);
    tower.update(state.elapsed, state.ignitedAnchors.size);
    windmills.update(state.elapsed); glassForest.update(state.elapsed); stormTemple.update(state.elapsed);
    hero.update(realDt, state);
    const activeGrapple = state.player.mode === 'grapple' && state.player.grappleTargetId ? relics.getGrappleById(state.player.grappleTargetId) : null;
    hero.setGrappleBeam(Boolean(activeGrapple), activeGrapple);
    skiff.update(realDt, state);
    anchors.updateVisuals(state.elapsed); corridors.updateVisuals(state.elapsed); relics.updateVisuals(state.elapsed);
    windVfx.update(realDt, activeDt, hero, skiff); pillarVfx.update(realDt, state.elapsed); stormVfx.update(realDt, state.elapsed);
    chaseCam.update(realDt, input.consumeLookDelta());
    renderer.render(scene, camera);
    compass.update(chaseCam.getYaw()); minimap.update(); thermalRing.update(hero); overlays.updateFrame();
  }

  loop = createGameLoop({ onSimStep, onRenderStep, getRendererInfo: () => renderer.info });
  window.addEventListener('resize', () => {
    camera.aspect = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });
  chaseCam.snapToPlayer(); overlays.sync();

  window.__SUNSPIRE__ = {
    getState: () => store.snapshot(),
    getDiagnostics: () => loop.getDiagnostics(),
    getWorldInfo: () => ({ anchors: anchors.list(), relics: relics.list(), rings: corridors.ringCount(), grapplePerches: relics.grappleCount() }),
    setInput: (o) => input.setSynthetic(o),
    setCameraAngles: (y, p, d) => chaseCam.setManualAngles(y, p, d),
    stepFrames: (n) => { for (let i = 0; i < n; i += 1) loop.stepDeterministic(WORLD_CONFIG.fixedStep); },
    triggerAction: (n) => { if (actions[n]) actions[n](); },
    stageShot: (n) => stageAuthenticShot(n, { state, store, loop, input, chaseCam, anchors, corridors, relics, storm, quests, overlays }),
  };

  if (shotName) { window.__SUNSPIRE__.stageShot(shotName); onRenderStep(1 / 60, 0); }
  else loop.start();
}

bootSunspireDrift();
