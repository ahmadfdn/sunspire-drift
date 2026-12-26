// Authoritative simulation state for SUNSPIRE DRIFT v5.
import { THERMAL_CONFIG, WORLD_CONFIG } from './config.js';
import { createSeededRandom } from './random.js';

export const SPAWN_POSE = Object.freeze({ x: -98, y: 23.5, z: 76, yaw: -0.88 });

function basePlayer() {
  return {
    ...SPAWN_POSE, vx: 0, vy: 0, vz: 0, pitch: 0, bank: 0, grounded: true, mode: 'foot',
    coyoteTimer: 0, jumpBufferTimer: 0, walkCycle: 0, wingDeploy: 0, grappleTargetId: null, grappleTimer: 0, onUpdraft: false,
  };
}

function baseSkiff() {
  return { x: -64, y: 1.2, z: 62, yaw: -0.45, speed: 0, occupied: false };
}

function baseFields() {
  return {
    phase: 'playing', freeRoamAfterVictory: false, mapOpen: false, elapsed: 0, distanceTraveled: 0, score: 0,
    thermal: THERMAL_CONFIG.baseMax, maxThermal: THERMAL_CONFIG.baseMax,
    ringStreak: 0, ringsPassed: 0, stormExposure: 0, stormShearX: 0, stormShearZ: 0, lightningFlash: 0,
    biomeId: 'windmill', biomeName: 'Windmill Cliffs', failTitle: '', failCause: '', failCount: 0,
    nearestAnchorId: null, nearestAnchorDist: Infinity, canIgniteAnchor: false, nearestWayfarerId: null,
    nearestGrappleId: null, nearestGrappleDist: Infinity, nearSkiff: false, activeRouteTarget: null, toastMessage: '', toastTimer: 0,
  };
}

export function createGameState(seed = WORLD_CONFIG.defaultSeed) {
  const state = {
    seed, rng: createSeededRandom(seed), reducedMotion: false, audioMuted: false, ...baseFields(),
    player: basePlayer(), skiff: baseSkiff(),
    ignitedAnchors: new Set(), collectedRelics: new Set(),
    discoveredLandmarks: new Set(['lm-windmill-village']), wayfarersMet: new Set(), passedRingTimers: new Map(),
    respawnPoint: { ...SPAWN_POSE, label: 'Windmill Cliffs Overlook' },
  };

  function reset(nextSeed = state.seed) {
    state.seed = nextSeed; state.rng = createSeededRandom(nextSeed);
    Object.assign(state, baseFields());
    Object.assign(state.player, basePlayer());
    Object.assign(state.skiff, baseSkiff());
    state.ignitedAnchors.clear(); state.collectedRelics.clear(); state.passedRingTimers.clear(); state.wayfarersMet.clear();
    state.discoveredLandmarks.clear(); state.discoveredLandmarks.add('lm-windmill-village');
    state.respawnPoint = { ...SPAWN_POSE, label: 'Windmill Cliffs Overlook' };
  }

  function snapshot() {
    const p = state.player;
    return {
      phase: state.phase, seed: state.seed, elapsed: Number(state.elapsed.toFixed(2)),
      biomeId: state.biomeId, biomeName: state.biomeName, mode: p.mode,
      position: { x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), z: Number(p.z.toFixed(2)) },
      thermal: Number(state.thermal.toFixed(1)), maxThermal: state.maxThermal,
      anchorsIgnited: [...state.ignitedAnchors], relicsCollected: [...state.collectedRelics],
      landmarksDiscovered: [...state.discoveredLandmarks], wayfarersMet: [...state.wayfarersMet],
      ringsPassed: state.ringsPassed, ringStreak: state.ringStreak,
      distanceTraveled: Math.round(state.distanceTraveled), score: state.score,
      failCount: state.failCount, failCause: state.failCause,
      skiffOccupied: state.skiff.occupied, mapOpen: state.mapOpen, reducedMotion: state.reducedMotion,
    };
  }

  return { state, reset, snapshot };
}
