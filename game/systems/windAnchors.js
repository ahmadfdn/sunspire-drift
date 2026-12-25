// Signature G1 Mechanic: 4 dormant Wind Anchors (including storm-calming Tempest Anchor) that permanently reshape the archipelago.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from '../world/terrain.js';

export const ANCHOR_DEFS = Object.freeze([
  { id: 'anchor-windmill', name: 'Windmill Anchor', biomeId: 'windmill', x: -66, z: 48, bridgeTo: { x: -88, y: 38, z: -56 }, unlocksLabel: 'Glass Forest Sky-Bridge' },
  { id: 'anchor-glass', name: 'Prism Anchor', biomeId: 'glass', x: -88, z: -58, bridgeTo: { x: 0, y: 58, z: 0 }, unlocksLabel: 'Sunspire Mid-Crown Updraft' },
  { id: 'anchor-temple', name: 'Solar Altar Anchor', biomeId: 'temple', x: 84, z: 58, bridgeTo: { x: 0, y: 78, z: 0 }, unlocksLabel: 'Sunspire Summit Ascent Beam' },
  { id: 'anchor-storm', name: 'Tempest Anchor', biomeId: 'storm', x: 86, z: -54, bridgeTo: { x: 0, y: 76, z: 0 }, unlocksLabel: 'Storm Calmed & Summit Bridge' },
]);

export function createWindAnchorsSystem(scene, materials, state, bus) {
  const root = new THREE.Group(); root.name = 'windAnchors'; scene.add(root);

  const anchors = ANCHOR_DEFS.map((def) => {
    const y = Math.max(12, sampleIslandElevation(def.x, def.z, state.seed).height);
    const group = new THREE.Group(); group.position.set(def.x, y, def.z); root.add(group);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 1.4, 8), materials.templeStone);
    plinth.position.y = 0.7; plinth.castShadow = plinth.receiveShadow = true; group.add(plinth);
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.6, 0.9), materials.gildedBrass);
      prong.position.set(Math.cos(ang) * 2.5, 2.8, Math.sin(ang) * 2.5);
      prong.rotation.set(0, -ang, 0.16); prong.castShadow = true; group.add(prong);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), materials.beaconDormant); core.position.y = 4.0;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.18, 8, 24), materials.beaconDormant);
    halo.rotation.x = Math.PI / 2; halo.position.y = 3.8;
    group.add(core, halo);
    return { ...def, y, group, core, halo, lit: false };
  });

  function igniteAnchor(anchor) {
    if (anchor.lit) return false;
    if (state.thermal < THERMAL_CONFIG.anchorCost) {
      state.toastMessage = `Need ${THERMAL_CONFIG.anchorCost} Thermal Charge to ignite ${anchor.name}`;
      state.toastTimer = 2.6;
      return false;
    }
    anchor.lit = true;
    state.thermal = Math.max(0, state.thermal - THERMAL_CONFIG.anchorCost);
    state.maxThermal += THERMAL_CONFIG.anchorBonusMax;
    state.ignitedAnchors.add(anchor.id);
    state.score += 500;
    state.respawnPoint = { x: anchor.x - 4.5, y: anchor.y + 1.8, z: anchor.z + 4.5, yaw: Math.atan2(anchor.x, anchor.z), label: anchor.name };
    anchor.core.material = materials.beaconLit;
    anchor.halo.material = materials.beaconLit;
    bus.emit('anchorIgnited', { anchorId: anchor.id, name: anchor.name, x: anchor.x, y: anchor.y, z: anchor.z, unlocksLabel: anchor.unlocksLabel });
    return true;
  }

  function step(_dt, interactPressed) {
    const p = state.player;
    let nearest = null, bestD = Infinity;
    for (let i = 0; i < anchors.length; i += 1) {
      if (anchors[i].lit) continue;
      const d = Math.hypot(p.x - anchors[i].x, p.z - anchors[i].z);
      if (d < bestD) { bestD = d; nearest = anchors[i]; }
    }
    state.nearestAnchorId = nearest ? nearest.id : null;
    state.nearestAnchorDist = bestD;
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
    for (let i = 0; i < anchors.length; i += 1) if (anchors[i].lit && Math.hypot(x - anchors[i].x, z - anchors[i].z) <= THERMAL_CONFIG.safeAnchorRadius) return true;
    return false;
  }
  function resetVisuals() { for (let i = 0; i < anchors.length; i += 1) { anchors[i].lit = false; anchors[i].core.material = materials.beaconDormant; anchors[i].halo.material = materials.beaconDormant; } }
  return {
    step, updateVisuals, igniteAnchor, isNearLitAnchor, resetVisuals,
    getById: (id) => anchors.find((a) => a.id === id) || null,
    list: () => anchors.map((a) => ({ id: a.id, name: a.name, biomeId: a.biomeId, x: a.x, y: a.y, z: a.z, lit: a.lit, bridgeTo: a.bridgeTo })),
  };
}
