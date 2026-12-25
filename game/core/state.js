// Authoritative simulation state for SUNSPIRE DRIFT v3.
import { THERMAL_CONFIG, WORLD_CONFIG } from './config.js';
import { createSeededRandom } from './random.js';

export const SPAWN_POSE = Object.freeze({ x: -98, y: 23.5, z: 76, yaw: -0.88 });

export function createGameState(seed = WORLD_CONFIG.defaultSeed) {
  const state = {
    seed, rng: createSeededRandom(seed),
    phase: 'playing', freeRoamAfterVictory: false, reducedMotion: false, audioMuted: false, mapOpen: false,
    elapsed: 0, distanceTraveled: 0, score: 0,
    player: {
      x: SPAWN_POSE.x, y: SPAWN_POSE.y, z: SPAWN_POSE.z, vx: 0, vy: 0, vz: 0,
      yaw: SPAWN_POSE.yaw, pitch: 0, bank: 0, grounded: true, mode: 'foot',
      coyoteTimer: 0, jumpBufferTimer: 0, walkCycle: 0, wingDeploy: 0,
      grappleTargetId: null, grappleTimer: 0, onUpdraft: false,
    },
    skiff: { x: -64, y: 1.2, z: 62, yaw: -0.45, speed: 0, occupied: false },
    thermal: THERMAL_CONFIG.baseMax, maxThermal: THERMAL_CONFIG.baseMax,
    ringStreak: 0, ringsPassed: 0, stormExposure: 0, stormShearX: 0, stormShearZ: 0, lightningFlash: 0,
    biomeId: 'windmill', biomeName: 'Windmill Cliffs',
    ignitedAnchors: new Set(), collectedRelics: new Set(), discoveredLandmarks: new Set(['windmill']),
    passedRingTimers: new Map(),
    respawnPoint: { ...SPAWN_POSE, label: 'Windmill Cliffs Overlook' },
    failTitle: '', failCause: '', failCount: 0,
    nearestAnchorId: null, nearestAnchorDist: Infinity, canIgniteAnchor: false,
    nearestGrappleId: null, nearestGrappleDist: Infinity, nearSkiff: false,
    activeRouteTarget: null, toastMessage: '', toastTimer: 0,
  };

  function reset(nextSeed = state.seed) {
    state.seed = nextSeed; state.rng = createSeededRandom(nextSeed);
    state.phase = 'playing'; state.freeRoamAfterVictory = false; state.mapOpen = false;
    state.elapsed = 0; state.distanceTraveled = 0; state.score = 0;
    Object.assign(state.player, {
      x: SPAWN_POSE.x, y: SPAWN_POSE.y, z: SPAWN_POSE.z, vx: 0, vy: 0, vz: 0,
      yaw: SPAWN_POSE.yaw, pitch: 0, bank: 0, grounded: true, mode: 'foot',
      coyoteTimer: 0, jumpBufferTimer: 0, walkCycle: 0, wingDeploy: 0,
      grappleTargetId: null, grappleTimer: 0, onUpdraft: false,
    });
    Object.assign(state.skiff, { x: -64, y: 1.2, z: 62, yaw: -0.45, speed: 0, occupied: false });
    state.thermal = THERMAL_CONFIG.baseMax; state.maxThermal = THERMAL_CONFIG.baseMax;
    state.ringStreak = 0; state.ringsPassed = 0; state.stormExposure = 0;
    state.stormShearX = 0; state.stormShearZ = 0; state.lightningFlash = 0;
    state.biomeId = 'windmill'; state.biomeName = 'Windmill Cliffs';
    state.ignitedAnchors.clear(); state.collectedRelics.clear(); state.passedRingTimers.clear();
    state.discoveredLandmarks.clear(); state.discoveredLandmarks.add('windmill');
    state.respawnPoint = { ...SPAWN_POSE, label: 'Windmill Cliffs Overlook' };
    state.failTitle = ''; state.failCause = ''; state.failCount = 0;
    state.toastMessage = ''; state.toastTimer = 0;
  }

  function snapshot() {
    return {
      phase: state.phase, seed: state.seed, elapsed: Number(state.elapsed.toFixed(2)),
      biomeId: state.biomeId, biomeName: state.biomeName, mode: state.player.mode,
      position: { x: Number(state.player.x.toFixed(2)), y: Number(state.player.y.toFixed(2)), z: Number(state.player.z.toFixed(2)) },
      thermal: Number(state.thermal.toFixed(1)), maxThermal: state.maxThermal,
      anchorsIgnited: [...state.ignitedAnchors], relicsCollected: [...state.collectedRelics],
      landmarksDiscovered: [...state.discoveredLandmarks],
      ringsPassed: state.ringsPassed, ringStreak: state.ringStreak,
      distanceTraveled: Math.round(state.distanceTraveled), score: state.score,
      failCount: state.failCount, failCause: state.failCause,
      skiffOccupied: state.skiff.occupied, mapOpen: state.mapOpen, reducedMotion: state.reducedMotion,
    };
  }

  return { state, reset, snapshot };
}
