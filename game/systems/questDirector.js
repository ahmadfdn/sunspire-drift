// Authoritative quest & discovery director: tracks active route waypoint, 12 Named Landmarks, 4 Anchors, 6 Relics, and Summit Victory.
import { WORLD_CONFIG } from '../core/config.js';
import { NAMED_LANDMARKS } from '../world/roadsAndLandmarks.js';
export function createQuestDirector(state, bus, anchors) {
  function computeRouteTarget() {
    const p = state.player; let nearest = null, bestD = Infinity;
    for (const a of anchors.list()) { if (a.lit) continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bestD) { bestD = d; nearest = a; } }
    if (nearest) return { kind: 'anchor', label: nearest.name, x: nearest.x, y: nearest.y + 4, z: nearest.z };
    return { kind: 'summit', label: 'Sunspire Summit', x: 0, y: WORLD_CONFIG.summitHeight + 2, z: 0 };
  }
  function step() {
    const p = state.player; state.activeRouteTarget = computeRouteTarget();
    for (const lm of NAMED_LANDMARKS) {
      if (!state.discoveredLandmarks.has(lm.id) && Math.hypot(p.x - lm.x, p.z - lm.z) <= lm.radius) {
        state.discoveredLandmarks.add(lm.id); state.score += 150;
        bus.emit('landmarkDiscovered', { id: lm.id, name: lm.name });
      }
    }
    if (!state.freeRoamAfterVictory && state.phase === 'playing' && Math.hypot(p.x, p.z) <= WORLD_CONFIG.summitRadius + 1.5 && p.y >= WORLD_CONFIG.summitHeight - 2.0) {
      state.discoveredLandmarks.add('lm-sunspire-summit'); state.phase = 'victory';
      state.score += 1500 + state.ignitedAnchors.size * 300 + state.collectedRelics.size * 250;
      bus.emit('summitReached', { anchors: state.ignitedAnchors.size, relics: state.collectedRelics.size, elapsed: state.elapsed, score: state.score });
    }
  }
  function getTaskSummary() {
    const a = state.ignitedAnchors.size, r = state.collectedRelics.size, l = state.discoveredLandmarks.size;
    if (state.freeRoamAfterVictory) return `Free-Roam · Anchors ${a}/4 · Relics ${r}/6 · Landmarks ${l}/12`;
    if (a < 4) return `Ignite Wind Anchors (${a}/4) · Relics (${r}/6) · Landmarks (${l}/12)`;
    return `All Anchors Lit (4/4) · Relics (${r}/6) · Ride Beam to Sunspire Summit`;
  }
  return { step, getTaskSummary };
}
