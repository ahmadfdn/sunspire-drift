// 6 Sky Relics across all biomes + 8 sculpted sandstone-and-brass Grapple Lantern Pylons with fluttering pennants.
import * as THREE from 'three';
import { MOVE_CONFIG, THERMAL_CONFIG } from '../core/config.js';
import { sampleIslandElevation } from '../world/terrain.js';

const RELIC_DEFS = Object.freeze([
  { id: 'relic-windmill', name: 'Millwright Crest', biomeId: 'windmill', x: -112, z: 82, yOffset: 5.2 },
  { id: 'relic-harbor', name: 'Harbor Astrolabe', biomeId: 'windmill', x: -64, z: 72, yOffset: 5.0 },
  { id: 'relic-glass', name: 'Prism Heart', biomeId: 'glass', x: -102, z: -84, yOffset: 6.0 },
  { id: 'relic-storm', name: 'Tempest Core', biomeId: 'storm', x: 102, z: -68, yOffset: 6.2 },
  { id: 'relic-temple', name: 'Solar Seal', biomeId: 'temple', x: 96, z: 74, yOffset: 10.5 },
  { id: 'relic-balcony', name: 'Spire Crown Shard', biomeId: 'sunspire', x: 15, z: 0, yFixed: 47.0 },
]);

const GRAPPLE_DEFS = Object.freeze([
  { id: 'grp-1', x: -78, z: 36, yOffset: 10 }, { id: 'grp-2', x: -30, z: 44, yOffset: 14 },
  { id: 'grp-3', x: -86, z: -32, yOffset: 15 }, { id: 'grp-4', x: -64, z: -68, yOffset: 16 },
  { id: 'grp-5', x: 86, z: -38, yOffset: 16 }, { id: 'grp-6', x: 114, z: -48, yOffset: 18 },
  { id: 'grp-7', x: 70, z: 48, yOffset: 14 }, { id: 'grp-8', x: -26, z: -8, yOffset: 30 },
]);

export function createRelicsAndGrappleSystem(scene, materials, state, bus) {
  const root = new THREE.Group(); root.name = 'relicsAndGrapple'; scene.add(root);

  const relics = RELIC_DEFS.map((def) => {
    const y = def.yFixed ?? (Math.max(10, sampleIslandElevation(def.x, def.z, state.seed).height) + def.yOffset);
    const group = new THREE.Group(); group.position.set(def.x, y, def.z); root.add(group);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1.55, 0), materials.relicGold);
    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 6, 20), materials.gildedBrass); orbitRing.rotation.x = Math.PI / 3;
    group.add(gem, orbitRing);
    return { ...def, y, group, gem, orbitRing, collected: false };
  });

  const perches = GRAPPLE_DEFS.map((def) => {
    const rawH = sampleIslandElevation(def.x, def.z, state.seed).height;
    const baseH = Math.max(0.5, rawH);
    const y = Math.max(12, baseH + def.yOffset);
    const shaftLen = Math.max(4, y - baseH);
    const group = new THREE.Group(); group.position.set(def.x, y, def.z); root.add(group);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.2, 6), materials.sandstone);
    plinth.position.y = -shaftLen + 0.8;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, shaftLen, 6), materials.templeStone);
    shaft.position.y = -shaftLen * 0.5;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.24), materials.gildedBrass);
    crossBar.position.y = -1.6;
    const pennant = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.62), materials.heroScarf);
    pennant.position.set(1.1, -2.15, 0);
    const hookRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.22, 6, 16), materials.windRing);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), materials.beaconLit);
    group.add(plinth, shaft, crossBar, pennant, hookRing, lantern);
    return { ...def, y, group, hookRing, pennant };
  });

  function step(_dt) {
    const p = state.player;
    for (let i = 0; i < relics.length; i += 1) {
      const r = relics[i];
      if (!r.collected && Math.hypot(p.x - r.x, p.y + 1.2 - r.y, p.z - r.z) < 4.5) {
        r.collected = true; r.group.visible = false; state.collectedRelics.add(r.id); state.score += 750;
        state.thermal = Math.min(state.maxThermal, state.thermal + THERMAL_CONFIG.ringGain);
        bus.emit('relicCollected', { id: r.id, name: r.name, x: r.x, y: r.y, z: r.z });
      }
    }
    let bestId = null, bestD = Infinity;
    for (let i = 0; i < perches.length; i += 1) {
      const d = Math.hypot(p.x - perches[i].x, p.y - perches[i].y, p.z - perches[i].z);
      if (d <= MOVE_CONFIG.grappleRange && d > 5.5 && d < bestD) { bestD = d; bestId = perches[i].id; }
    }
    state.nearestGrappleId = bestId; state.nearestGrappleDist = bestD;
  }

  function updateVisuals(elapsed) {
    for (let i = 0; i < relics.length; i += 1) {
      const r = relics[i]; if (r.collected) continue;
      r.group.position.y = r.y + Math.sin(elapsed * 2.4 + i) * 0.65;
      r.gem.rotation.y = elapsed * 1.9; r.orbitRing.rotation.set(Math.PI / 3, elapsed * 0.9, -elapsed * 1.4);
    }
    for (let i = 0; i < perches.length; i += 1) {
      const t = state.nearestGrappleId === perches[i].id;
      perches[i].hookRing.rotation.y = elapsed * (t ? 3.8 : 1.1);
      perches[i].hookRing.scale.setScalar(t ? 1.32 : 1.0);
      perches[i].pennant.rotation.y = Math.sin(elapsed * 4.5 + i) * 0.35;
    }
  }

  function resetVisuals() { for (let i = 0; i < relics.length; i += 1) { relics[i].collected = false; relics[i].group.visible = true; } }
  return {
    step, updateVisuals, resetVisuals,
    getGrappleById: (id) => perches.find((g) => g.id === id) || null,
    list: () => relics.map((r) => ({ id: r.id, name: r.name, biomeId: r.biomeId, x: r.x, y: r.y, z: r.z, collected: r.collected })),
    grappleCount: () => perches.length,
  };
}
