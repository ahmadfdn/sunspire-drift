// 6 Sky Relics across all biomes + 8 sandstone-and-brass Grapple Lantern Pylons with fluttering pennants.
import * as THREE from 'three';
import { MOVE_CONFIG, THERMAL_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from '../world/terrain.js';

const RELIC_ROWS = [
  ['relic-windmill', 'Millwright Crest', 'windmill', -112, 82, 5.2, null],
  ['relic-harbor', 'Harbor Astrolabe', 'windmill', -64, 72, 5.0, null],
  ['relic-glass', 'Prism Heart', 'glass', -102, -84, 6.0, null],
  ['relic-storm', 'Tempest Core', 'storm', 102, -68, 6.2, null],
  ['relic-temple', 'Solar Seal', 'temple', 96, 74, 10.5, null],
  ['relic-balcony', 'Spire Crown Shard', 'sunspire', 15, 0, 0, 47.0],
];

const GRAPPLE_ROWS = [
  ['grp-1', -78, 36, 10], ['grp-2', -30, 44, 14], ['grp-3', -86, -32, 15], ['grp-4', -64, -68, 16],
  ['grp-5', 86, -38, 16], ['grp-6', 114, -48, 18], ['grp-7', 70, 48, 14], ['grp-8', -26, -8, 30],
];

export function createRelicsAndGrappleSystem(scene, mats, state, bus) {
  const root = new THREE.Group();
  root.name = 'relicsAndGrapple';
  scene.add(root);

  const gemGeo = new THREE.OctahedronGeometry(1.55, 0);
  const orbitGeo = new THREE.TorusGeometry(2.35, 0.16, 6, 20);
  const relics = RELIC_ROWS.map(([id, name, biomeId, x, z, yOff, yFixed]) => {
    const y = yFixed ?? (Math.max(10, sampleIslandElevation(x, z, state.seed).height) + yOff);
    const group = new THREE.Group(); group.position.set(x, y, z); root.add(group);
    const gem = new THREE.Mesh(gemGeo, mats.relicGold);
    const orbitRing = new THREE.Mesh(orbitGeo, mats.gildedBrass); orbitRing.rotation.x = Math.PI / 3;
    group.add(gem, orbitRing);
    return { id, name, biomeId, x, y, z, group, gem, orbitRing, collected: false };
  });

  const plinthGeo = new THREE.CylinderGeometry(0.95, 1.35, 2.2, 6);
  const crossGeo = new THREE.BoxGeometry(2.2, 0.22, 0.24);
  const penGeo = new THREE.PlaneGeometry(1.8, 0.62);
  const hookGeo = new THREE.TorusGeometry(1.35, 0.22, 6, 16);
  const lantGeo = new THREE.OctahedronGeometry(0.68, 0);
  const perches = GRAPPLE_ROWS.map(([id, x, z, yOff]) => {
    const baseH = Math.max(0.5, sampleIslandElevation(x, z, state.seed).height);
    const y = Math.max(12, baseH + yOff);
    const shaftLen = Math.max(4, y - baseH);
    const group = new THREE.Group(); group.position.set(x, y, z); root.add(group);
    const plinth = new THREE.Mesh(plinthGeo, mats.sandstone); plinth.position.y = -shaftLen + 0.8;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, shaftLen, 6), mats.templeStone); shaft.position.y = -shaftLen * 0.5;
    const cross = new THREE.Mesh(crossGeo, mats.gildedBrass); cross.position.y = -1.6;
    const pennant = new THREE.Mesh(penGeo, mats.heroScarf); pennant.position.set(1.1, -2.15, 0);
    const hookRing = new THREE.Mesh(hookGeo, mats.windRing);
    const lantern = new THREE.Mesh(lantGeo, mats.beaconLit);
    group.add(plinth, shaft, cross, pennant, hookRing, lantern);
    return { id, x, y, z, group, hookRing, pennant };
  });

  function step() {
    const p = state.player;
    for (const r of relics) {
      if (!r.collected && Math.hypot(p.x - r.x, p.y + 1.2 - r.y, p.z - r.z) < 4.5) {
        r.collected = true; r.group.visible = false; state.collectedRelics.add(r.id); state.score += 750;
        state.thermal = Math.min(state.maxThermal, state.thermal + THERMAL_CONFIG.ringGain);
        bus.emit('relicCollected', { id: r.id, name: r.name, x: r.x, y: r.y, z: r.z });
      }
    }
    let bestId = null; let bestD = Infinity;
    for (const g of perches) {
      const d = Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z);
      if (d <= MOVE_CONFIG.grappleRange && d > 5.5 && d < bestD) { bestD = d; bestId = g.id; }
    }
    state.nearestGrappleId = bestId; state.nearestGrappleDist = bestD;
  }

  function updateVisuals(elapsed) {
    for (let i = 0; i < relics.length; i += 1) {
      const r = relics[i];
      if (r.collected) continue;
      r.group.position.y = r.y + Math.sin(elapsed * 2.4 + i) * 0.65;
      r.gem.rotation.y = elapsed * 1.9;
      r.orbitRing.rotation.set(Math.PI / 3, elapsed * 0.9, -elapsed * 1.4);
    }
    for (let i = 0; i < perches.length; i += 1) {
      const t = state.nearestGrappleId === perches[i].id;
      perches[i].hookRing.rotation.y = elapsed * (t ? 3.8 : 1.1);
      perches[i].hookRing.scale.setScalar(t ? 1.32 : 1.0);
      perches[i].pennant.rotation.y = Math.sin(elapsed * 4.5 + i) * 0.35;
    }
  }

  function resetVisuals() { for (const r of relics) { r.collected = false; r.group.visible = true; } }

  return {
    step, updateVisuals, resetVisuals,
    getGrappleById: (id) => perches.find((g) => g.id === id) || null,
    list: () => relics.map((r) => ({ id: r.id, name: r.name, biomeId: r.biomeId, x: r.x, y: r.y, z: r.z, collected: r.collected })),
    grappleCount: () => perches.length,
  };
}
