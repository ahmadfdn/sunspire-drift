// SUNSPIRE DRIFT v5 entry: headline open-world mechanics front-loaded for clear load-order architecture.
import * as THREE from 'three';
import { createWindAnchorsSystem } from '../systems/windAnchors.js';
import { createWindCorridorsSystem } from '../systems/windCorridors.js';
import { createRoadsAndLandmarks, NAMED_LANDMARKS } from '../world/roadsAndLandmarks.js';
import { createWayfarersAndWildlife } from '../world/wayfarersAndWildlife.js';
import { createWindSkiff } from '../player/windSkiff.js';
import { createMovementPhysics } from '../player/movementPhysics.js';
import { createMinimapCanvas } from '../ui/minimapCanvas.js';
import { createCompassBar } from '../ui/compassBar.js';
import { createSunspireTower } from '../world/sunspireTower.js';
import { createRelicsAndGrappleSystem } from '../systems/relicsAndGrapple.js';
import { createStormHazardSystem } from '../systems/stormHazard.js';
import { createQuestDirector } from '../systems/questDirector.js';
import { createIslandsMesh } from '../world/islandsMesh.js';
import { createWindmillBiome } from '../world/windmillBiome.js';
import { createGlassForestBiome } from '../world/glassForestBiome.js';
import { createStormAndTempleBiomes } from '../world/stormAndTempleBiomes.js';
import { createHeroModel } from '../player/heroModel.js';
import { createChaseCamera } from '../player/chaseCamera.js';
import { createInputController } from '../player/inputController.js';
import { createAnchorPillarsVfx } from '../vfx/anchorPillars.js';
import { createWindAndTrailsVfx } from '../vfx/windAndTrails.js';
import { createStormVfx } from '../vfx/stormVfx.js';
import { createThermalRing } from '../ui/thermalRing.js';
import { createOverlays } from '../ui/overlays.js';
import { createSkyAndLighting } from '../world/skyAndLighting.js';
import { createMaterialKit } from '../world/materials.js';
import { createVfxTextureAtlas } from '../vfx/vfxTextures.js';
import { createAudioEngine } from '../systems/audioEngine.js';
import { stageAuthenticShot } from '../systems/shotDirector.js';
import { WORLD_CONFIG } from './config.js';
import { createEventBus } from './events.js';
import { createGameLoop } from './loop.js';
import { createGameState } from './state.js';

function bootSunspireDrift() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed')) || WORLD_CONFIG.defaultSeed;
  const shotName = params.get('shot');
  const canvas = document.getElementById('game-canvas');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(shotName) });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  Object.assign(renderer, { outputColorSpace: THREE.SRGBColorSpace, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / Math.max(1, window.innerHeight), 0.35, 920);
  const bus = createEventBus();
  const store = createGameState(seed);
  const { state } = store;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) state.reducedMotion = true;

  const mats = createMaterialKit(seed);
  const atlas = createVfxTextureAtlas();
  const sky = createSkyAndLighting(scene, seed);
  const islands = createIslandsMesh(scene, mats, seed);
  const tower = createSunspireTower(scene, mats);
  const worldFx = [
    createWindmillBiome(scene, mats, seed), createGlassForestBiome(scene, mats, seed),
    createStormAndTempleBiomes(scene, mats, seed), createRoadsAndLandmarks(scene, mats, seed),
  ];
  const wayfarers = createWayfarersAndWildlife(scene, mats, state, bus);

  const hero = createHeroModel(scene, mats);
  const skiff = createWindSkiff(scene, mats);
  const input = createInputController(canvas, state, bus);
  const anchors = createWindAnchorsSystem(scene, mats, state, bus);
  const corridors = createWindCorridorsSystem(scene, mats, state, bus, anchors);
  const relics = createRelicsAndGrappleSystem(scene, mats, state, bus);
  const storm = createStormHazardSystem(state, bus);
  const quests = createQuestDirector(state, bus, anchors);
  const movement = createMovementPhysics(state, bus, corridors, relics, anchors);
  const chaseCam = createChaseCamera(camera, state);
  const audio = createAudioEngine(state, bus);
  const windVfx = createWindAndTrailsVfx(scene, atlas, state, bus);
  const pillarVfx = createAnchorPillarsVfx(scene, atlas, anchors);
  const stormVfx = createStormVfx(scene, atlas, state, bus);
  const compass = createCompassBar(anchors, relics, state);
  const minimap = createMinimapCanvas(anchors, relics, state);
  const thermalRing = createThermalRing(camera, state, anchors, relics, wayfarers);

  let loop;
  const actions = {
    togglePause() { state.phase = state.phase === 'playing' ? 'paused' : state.phase === 'paused' ? 'playing' : state.phase; overlays.sync(); },
    toggleMap() { if (state.phase !== 'playing') return; state.mapOpen = !state.mapOpen; if (state.mapOpen) minimap.renderFullMap(); overlays.sync(); },
    toggleReducedMotion() { state.reducedMotion = !state.reducedMotion; overlays.sync(); },
    toggleAudio() { state.audioMuted = !state.audioMuted; audio.setMuted(state.audioMuted); overlays.sync(); },
    respawnSafe() { storm.respawnAtSafeAnchor(); overlays.sync(); },
    continueAfterVictory() { state.freeRoamAfterVictory = true; state.phase = 'playing'; overlays.sync(); },
    restartVoyage() {
      store.reset(state.seed);
      [anchors, corridors, relics, wayfarers, pillarVfx].forEach((s) => s.resetVisuals());
      windVfx.reset(); chaseCam.snapToPlayer(); overlays.sync();
    },
  };
  const overlays = createOverlays(state, bus, actions);
  input.bindActions(actions);

  const pulse = (trauma, fov, hitMs = 0, slow = 0.08) => {
    if (state.reducedMotion) return;
    if (hitMs) loop.triggerHitstop(hitMs, slow);
    if (trauma) chaseCam.addTrauma(trauma);
    if (fov) chaseCam.punchFov(fov);
  };
  bus.on('anchorIgnited', (e) => { pulse(0.42, 5.5, 75); pillarVfx.activatePillar(e.anchorId); corridors.unlockForAnchor(e.anchorId); overlays.showToast(`${e.name} IGNITED — Golden Sky-Bridge Opened`); });
  bus.on('wayfarerSpoken', (e) => overlays.showToast(`${e.name}: ${e.tip}`));
  bus.on('landmarkDiscovered', (e) => overlays.showToast(`LANDMARK DISCOVERED — ${e.name} (${state.discoveredLandmarks.size}/12)`));
  bus.on('ringBoost', () => pulse(0.14, 6.5));
  bus.on('relicCollected', (e) => { pulse(0.24, 4.0); overlays.showToast(`SKY RELIC CLAIMED — ${e.name} (${state.collectedRelics.size}/6)`); });
  bus.on('thermalDepleted', () => { pulse(0.65, 0, 85, 0.05); overlays.sync(); });
  bus.on('summitReached', () => { pulse(0.3, 5.0); overlays.sync(); });

  function onSimStep(dt) {
    if (state.phase !== 'playing' || state.mapOpen) return;
    state.elapsed += dt;
    if (state.toastTimer > 0) state.toastTimer = Math.max(0, state.toastTimer - dt);
    const inp = input.sample();
    movement.step(dt, inp, chaseCam.getYaw());
    anchors.step(dt, inp.interactPressed); wayfarers.step(dt, inp.interactPressed);
    corridors.step(dt); relics.step(dt); storm.step(dt); quests.step(dt); audio.update(dt);
  }

  function onRenderStep(realDt, simDt) {
    const activeDt = state.phase === 'playing' ? simDt : 0; const t = state.elapsed;
    sky.update(realDt, t); islands.update(t); tower.update(t, state.ignitedAnchors.size);
    worldFx.forEach((w) => w.update(t)); wayfarers.update(t); hero.update(realDt, state);
    const gr = state.player.mode === 'grapple' && state.player.grappleTargetId ? relics.getGrappleById(state.player.grappleTargetId) : null;
    hero.setGrappleBeam(Boolean(gr), gr); skiff.update(realDt, state);
    [anchors, corridors, relics].forEach((s) => s.updateVisuals(t));
    windVfx.update(realDt, activeDt, hero, skiff); pillarVfx.update(realDt, t); stormVfx.update(realDt, t);
    chaseCam.update(realDt, input.consumeLookDelta()); renderer.render(scene, camera);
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
    getWorldInfo: () => ({ anchors: anchors.list(), relics: relics.list(), landmarks: NAMED_LANDMARKS, wayfarers: wayfarers.list(), rings: corridors.ringCount(), grapplePerches: relics.grappleCount() }),
    setInput: (o) => input.setSynthetic(o),
    setCameraAngles: (y, p, d) => chaseCam.setManualAngles(y, p, d),
    stepFrames: (n) => { for (let i = 0; i < n; i += 1) loop.stepDeterministic(WORLD_CONFIG.fixedStep); },
    triggerAction: (n) => actions[n]?.(),
    stageShot: (n) => stageAuthenticShot(n, { state, store, loop, input, chaseCam, anchors, corridors, relics, wayfarers, storm, quests, minimap, overlays }),
  };

  if (shotName) { window.__SUNSPIRE__.stageShot(shotName); onRenderStep(1 / 60, 0); }
  else loop.start();
}

bootSunspireDrift();
