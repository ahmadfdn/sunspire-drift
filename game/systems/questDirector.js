// Authoritative quest & discovery director: tracks active route waypoint, 5 landmarks, 4 Anchors, 6 Relics, and Summit Victory.
import { WORLD_CONFIG } from '../core/config.js';
import { BIOMES } from '../world/biomes.js';

export function createQuestDirector(state, bus, anchors) {
  function computeRouteTarget() {
    const p = state.player, list = anchors.list();
    let nearest = null, bestD = Infinity;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].lit) continue;
      const d = Math.hypot(p.x - list[i].x, p.z - list[i].z);
      if (d < bestD) { bestD = d; nearest = list[i]; }
    }
    if (nearest) return { kind: 'anchor', label: nearest.name, x: nearest.x, y: nearest.y + 4, z: nearest.z };
    return { kind: 'summit', label: 'Sunspire Summit', x: 0, y: WORLD_CONFIG.summitHeight + 2, z: 0 };
  }

  function step(_dt) {
    const p = state.player;
    state.activeRouteTarget = computeRouteTarget();
    for (let i = 0; i < BIOMES.length; i += 1) {
      const b = BIOMES[i];
      if (!state.discoveredLandmarks.has(b.id) && Math.hypot(p.x - b.cx, p.z - b.cz) <= b.radius + 12) {
        state.discoveredLandmarks.add(b.id);
        state.score += 200;
        bus.emit('landmarkDiscovered', { id: b.id, name: b.name });
      }
    }
    if (!state.freeRoamAfterVictory && state.phase === 'playing') {
      if (Math.hypot(p.x, p.z) <= WORLD_CONFIG.summitRadius + 1.5 && p.y >= WORLD_CONFIG.summitHeight - 2.0) {
        state.phase = 'victory';
        state.score += 1500 + state.ignitedAnchors.size * 300 + state.collectedRelics.size * 250;
        bus.emit('summitReached', { anchors: state.ignitedAnchors.size, relics: state.collectedRelics.size, elapsed: state.elapsed, score: state.score });
      }
    }
  }

  function getTaskSummary() {
    const a = state.ignitedAnchors.size, r = state.collectedRelics.size, l = state.discoveredLandmarks.size;
    if (state.freeRoamAfterVictory) return `Free-Roam · Anchors ${a}/4 · Relics ${r}/6 · Landmarks ${l}/5`;
    if (a < 4) return `Ignite Wind Anchors (${a}/4) · Relics (${r}/6) · Ascend Sunspire`;
    return `All Anchors Lit (4/4) · Relics (${r}/6) · Ride Beam to Sunspire Summit`;
  }

  return { step, getTaskSummary };
}
