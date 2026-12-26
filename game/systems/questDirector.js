// Authoritative quest & discovery director: active route target, 12 Named Landmarks & Summit Victory.
import { WORLD_CONFIG } from '../core/config.js';
import { NAMED_LANDMARKS } from '../world/roadsAndLandmarks.js';

export function createQuestDirector(state, bus, anchors) {
  function computeRouteTarget() {
    const p = state.player; let nearest = null; let bestD = Infinity;
    for (const a of anchors.list()) {
      if (a.lit) continue;
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      if (d < bestD) { bestD = d; nearest = a; }
    }
    return nearest
      ? { kind: 'anchor', label: nearest.name, x: nearest.x, y: nearest.y + 4, z: nearest.z }
      : { kind: 'summit', label: 'Sunspire Summit', x: 0, y: WORLD_CONFIG.summitHeight + 2, z: 0 };
  }

  function step() {
    const p = state.player;
    state.activeRouteTarget = computeRouteTarget();
    for (const lm of NAMED_LANDMARKS) {
      if (!state.discoveredLandmarks.has(lm.id) && Math.hypot(p.x - lm.x, p.z - lm.z) <= lm.radius) {
        state.discoveredLandmarks.add(lm.id); state.score += 150;
        bus.emit('landmarkDiscovered', { id: lm.id, name: lm.name });
      }
    }
    if (!state.freeRoamAfterVictory && state.phase === 'playing' && Math.hypot(p.x, p.z) <= WORLD_CONFIG.summitRadius + 1.5 && p.y >= WORLD_CONFIG.summitHeight - 2.0) {
      state.discoveredLandmarks.add('lm-sunspire-summit');
      state.phase = 'victory';
      state.score += 1500 + state.ignitedAnchors.size * 300 + state.collectedRelics.size * 250;
      bus.emit('summitReached', { anchors: state.ignitedAnchors.size, relics: state.collectedRelics.size, elapsed: state.elapsed, score: state.score });
    }
  }

  return { step };
}
