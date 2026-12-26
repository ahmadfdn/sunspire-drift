// Signature G1 Mechanic: 4 dormant Wind Anchors (including storm-calming Tempest Anchor) that reshape the archipelago.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from '../world/terrain.js';

const ANCHOR_ROWS = [
  ['anchor-windmill', 'Windmill Anchor', 'windmill', -66, 48, -88, 38, -56, 'Glass Forest Sky-Bridge'],
  ['anchor-glass', 'Prism Anchor', 'glass', -88, -58, -8.6, 71.6, -6.9, 'Sunspire NW Crown Bridge'],
  ['anchor-temple', 'Solar Altar Anchor', 'temple', 84, 58, 8.6, 71.6, 6.9, 'Sunspire SE Crown Bridge'],
  ['anchor-storm', 'Tempest Anchor', 'storm', 86, -54, 8.6, 71.6, -6.9, 'Storm Calmed & NE Crown Bridge'],
];

export const ANCHOR_DEFS = Object.freeze(
  ANCHOR_ROWS.map(([id, name, biomeId, x, z, bx, by, bz, unlocksLabel]) => ({
    id, name, biomeId, x, z, bridgeTo: { x: bx, y: by, z: bz }, unlocksLabel,
  })),
);

export function createWindAnchorsSystem(scene, mats, state, bus) {
  const root = new THREE.Group();
  root.name = 'windAnchors';
  scene.add(root);

  const plinthGeo = new THREE.CylinderGeometry(4.4, 5.2, 1.4, 8);
  const prongGeo = new THREE.BoxGeometry(0.65, 4.6, 0.9);
  const coreGeo = new THREE.OctahedronGeometry(1.45, 0);
  const haloGeo = new THREE.TorusGeometry(2.7, 0.18, 8, 24);
  const anchors = ANCHOR_DEFS.map((def) => {
    const y = Math.max(12, sampleIslandElevation(def.x, def.z, state.seed).height);
    const group = new THREE.Group(); group.position.set(def.x, y, def.z); root.add(group);
    const plinth = new THREE.Mesh(plinthGeo, mats.templeStone);
    plinth.position.y = 0.7; plinth.castShadow = plinth.receiveShadow = true; group.add(plinth);
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const prong = new THREE.Mesh(prongGeo, mats.gildedBrass);
      prong.position.set(Math.cos(ang) * 2.5, 2.8, Math.sin(ang) * 2.5);
      prong.rotation.set(0, -ang, 0.16); prong.castShadow = true; group.add(prong);
    }
    const core = new THREE.Mesh(coreGeo, mats.beaconDormant); core.position.y = 4.0;
    const halo = new THREE.Mesh(haloGeo, mats.beaconDormant); halo.rotation.x = Math.PI / 2; halo.position.y = 3.8;
    group.add(core, halo);
    return { ...def, y, group, core, halo, lit: false };
  });

  function igniteAnchor(a) {
    if (a.lit) return false;
    if (state.thermal < THERMAL_CONFIG.anchorCost) {
      state.toastMessage = `Need ${THERMAL_CONFIG.anchorCost} Thermal Charge to ignite ${a.name}`; state.toastTimer = 2.6;
      return false;
    }
    a.lit = true; state.thermal = Math.max(0, state.thermal - THERMAL_CONFIG.anchorCost);
    state.maxThermal += THERMAL_CONFIG.anchorBonusMax;
    state.ignitedAnchors.add(a.id); state.score += 500;
    state.respawnPoint = { x: a.x - 4.5, y: a.y + 1.8, z: a.z + 4.5, yaw: Math.atan2(a.x, a.z), label: a.name };
    a.core.material = a.halo.material = mats.beaconLit;
    bus.emit('anchorIgnited', { anchorId: a.id, name: a.name, x: a.x, y: a.y, z: a.z, unlocksLabel: a.unlocksLabel });
    return true;
  }

  function step(_dt, interactPressed) {
    const p = state.player; let nearest = null; let bestD = Infinity;
    for (const a of anchors) {
      if (a.lit) continue;
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      if (d < bestD) { bestD = d; nearest = a; }
    }
    state.nearestAnchorId = nearest ? nearest.id : null; state.nearestAnchorDist = bestD;
    state.canIgniteAnchor = Boolean(nearest && bestD <= 13.5 && Math.abs(p.y - nearest.y) < 12);
    if (interactPressed && state.canIgniteAnchor && nearest) igniteAnchor(nearest);
  }

  function updateVisuals(elapsed) {
    for (let i = 0; i < anchors.length; i += 1) {
      const a = anchors[i];
      a.core.rotation.y = elapsed * (a.lit ? 2.6 : 1.0) + i;
      a.core.position.y = 4.0 + Math.sin(elapsed * (a.lit ? 3.4 : 1.8) + i) * 0.42;
      a.halo.rotation.z = elapsed * (a.lit ? 1.8 : 0.7);
      a.halo.scale.setScalar(a.lit ? 1.2 + Math.sin(elapsed * 4) * 0.08 : 1.0);
    }
  }

  function isNearLitAnchor(x, z) {
    return anchors.some((a) => a.lit && Math.hypot(x - a.x, z - a.z) <= THERMAL_CONFIG.safeAnchorRadius);
  }

  function resetVisuals() {
    for (const a of anchors) { a.lit = false; a.core.material = a.halo.material = mats.beaconDormant; }
  }

  return {
    step, updateVisuals, igniteAnchor, isNearLitAnchor, resetVisuals,
    getById: (id) => anchors.find((a) => a.id === id) || null,
    list: () => anchors.map((a) => ({ id: a.id, name: a.name, biomeId: a.biomeId, x: a.x, y: a.y, z: a.z, lit: a.lit, bridgeTo: a.bridgeTo })),
  };
}
