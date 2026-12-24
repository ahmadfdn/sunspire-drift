// Authoritative quest & milestone director: tracks active route waypoint, biome progress, and Summit Victory.

import { WORLD_CONFIG } from '../core/config.js';

export function createQuestDirector(state, bus, anchors, relics) {
  function computeRouteTarget() {
    const p = state.player;
    const anchorList = anchors.list();
    let nearestUnlit = null;
    let bestADist = Infinity;
    for (let i = 0; i < anchorList.length; i += 1) {
      const a = anchorList[i];
      if (a.lit) continue;
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      if (d < bestADist) {
        bestADist = d;
        nearestUnlit = a;
      }
    }
    if (nearestUnlit) {
      return { kind: 'anchor', label: nearestUnlit.name, x: nearestUnlit.x, y: nearestUnlit.y + 4, z: nearestUnlit.z };
    }

    // Once all 3 Wind Anchors are lit, guide explorer straight to the Sunspire Summit
    return {
      kind: 'summit',
      label: 'Sunspire Summit',
      x: 0,
      y: WORLD_CONFIG.summitHeight + 2,
      z: 0,
    };
  }

  function step(_dt) {
    state.activeRouteTarget = computeRouteTarget();

    // Check Sunspire Summit victory condition
    if (!state.freeRoamAfterVictory && state.phase === 'playing') {
      const p = state.player;
      const r = Math.hypot(p.x, p.z);
      if (r <= WORLD_CONFIG.summitRadius + 1.5 && p.y >= WORLD_CONFIG.summitHeight - 2.0) {
        state.phase = 'victory';
        state.score += 1500 + state.ignitedAnchors.size * 300 + state.collectedRelics.size * 250;
        bus.emit('summitReached', {
          anchors: state.ignitedAnchors.size,
          relics: state.collectedRelics.size,
          elapsed: state.elapsed,
          score: state.score,
        });
      }
    }
  }

  function getTaskSummary() {
    const aCount = state.ignitedAnchors.size;
    const rCount = state.collectedRelics.size;
    if (state.freeRoamAfterVictory) {
      return `Free-Roam · Anchors ${aCount}/3 · Relics ${rCount}/4`;
    }
    if (aCount < 3) {
      return `Ignite Wind Anchors (${aCount}/3) · Relics (${rCount}/4) · Ascend Sunspire`;
    }
    return `All Anchors Lit (3/3) · Relics (${rCount}/4) · Ride Beam to Sunspire Summit`;
  }

  function getMilestoneMetrics() {
    return {
      anchors: `${state.ignitedAnchors.size} / 3`,
      relics: `${state.collectedRelics.size} / 4`,
      rings: state.ringsPassed.toLocaleString('en-US'),
      distance: `${Math.round(state.distanceTraveled).toLocaleString('en-US')} m`,
      score: state.score.toLocaleString('en-US'),
      time: `${Math.floor(state.elapsed / 60)}:${String(Math.floor(state.elapsed % 60)).padStart(2, '0')}`,
    };
  }

  return { step, getTaskSummary, getMilestoneMetrics };
}
