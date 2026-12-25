// Living Archipelago: 4 interactive Wayfarer NPCs giving route tasks/Thermal + 6 soaring luminous Sky-Mantas.
import * as THREE from 'three';
import { sampleIslandElevation } from './terrain.js';
export const WAYFARER_DEFS = Object.freeze([
  { id: 'npc-windmill', name: 'Harbor Keeper Sera', biomeId: 'windmill', x: -80, z: 68, tip: 'Ignite Windmill Anchor (-35 Thermal) to open the golden bridge to Glass Forest, or sail the Wind-Skiff [F]!' },
  { id: 'npc-glass', name: 'Prism Scholar Orin', biomeId: 'glass', x: -94, z: -56, tip: 'Ignite Prism Anchor here to link Glass Forest directly to Sunspire Crown.' },
  { id: 'npc-temple', name: 'Solar Warden Kael', biomeId: 'temple', x: 80, z: 62, tip: 'Solar Altar Anchor opens the eastern crown beam — follow the Sky-Mantas upward.' },
  { id: 'npc-storm', name: 'Storm Scout Vex', biomeId: 'storm', x: 78, z: -48, tip: 'Storm shear drains Thermal fast — ignite Tempest Anchor to calm the vortex!' },
]);
export function createWayfarersAndWildlife(scene, mat, state, bus) {
  const root = new THREE.Group(); root.name = 'wayfarersAndWildlife'; scene.add(root);
  const npcs = WAYFARER_DEFS.map((def, idx) => {
    const y = Math.max(4, sampleIslandElevation(def.x, def.z, state.seed).height), g = new THREE.Group(); g.position.set(def.x, y, def.z); root.add(g);
    const add = (geo, m, px, py, pz, sh = false) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); if (sh) o.castShadow = true; g.add(o); return o; };
    add(new THREE.ConeGeometry(0.68, 1.85, 8), mat.heroTunic, 0, 0.92, 0, true); add(new THREE.ConeGeometry(0.76, 0.72, 8), mat.heroScarf, 0, 1.48, 0);
    add(new THREE.SphereGeometry(0.3, 10, 8), mat.heroSkin, 0, 2.02, 0); add(new THREE.ConeGeometry(0.62, 0.42, 8), mat.gildedBrass, 0, 2.34, 0);
    add(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 6), mat.woodBeam, 0.62, 1.25, 0.12);
    const orb = add(new THREE.OctahedronGeometry(0.26, 0), mat.beaconLit, 0.62, 2.65, 0.12);
    const ring = add(new THREE.RingGeometry(1.1, 1.45, 20), new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }), 0, 0.08, 0);
    ring.rotation.x = -Math.PI / 2; return { ...def, y, group: g, orb, ring, idx, met: false };
  });
  const mMat = new THREE.MeshStandardMaterial({ color: 0x7ef8ff, emissive: 0x1ac8e8, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide });
  const mantas = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), mMat); body.scale.set(1.4, 0.25, 2.2);
    const wL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.8), mMat); wL.position.set(-1.9, 0, 0.2);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.8), mMat); wR.position.set(1.9, 0, 0.2);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 3.8, 5), mat.beaconLit); tail.rotation.x = Math.PI / 2; tail.position.z = 2.9;
    g.add(body, wL, wR, tail); root.add(g); return { g, wL, wR, rad: 46 + (i % 3) * 28, y: 36 + (i % 3) * 11, spd: 0.16 + (i % 2) * 0.06, ph: i * 1.05 };
  });
  return {
    step(_dt, interact) {
      const p = state.player; let near = null, bestD = Infinity;
      for (const n of npcs) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < bestD && Math.abs(p.y - n.y) < 10) { bestD = d; near = n; } }
      state.nearestWayfarerId = near && bestD <= 10.5 ? near.id : null;
      if (interact && !state.canIgniteAnchor && state.nearestWayfarerId && near) {
        if (!near.met) { near.met = true; state.wayfarersMet.add(near.id); state.score += 300; }
        state.thermal = Math.min(state.maxThermal, state.thermal + 25); bus.emit('wayfarerSpoken', { id: near.id, name: near.name, tip: near.tip });
      }
    },
    update(e) {
      for (const n of npcs) { n.orb.rotation.y = e * 2.2 + n.idx; n.orb.position.y = 2.65 + Math.sin(e * 3 + n.idx) * 0.12; n.ring.scale.setScalar(1 + Math.sin(e * 2.5 + n.idx) * 0.08); }
      for (const m of mantas) { const a = e * m.spd + m.ph; m.g.position.set(Math.cos(a) * m.rad, m.y + Math.sin(e * 1.5 + m.ph) * 2.4, Math.sin(a) * m.rad); m.g.rotation.y = -a; const fl = Math.sin(e * 3.8 + m.ph) * 0.34; m.wL.rotation.z = fl; m.wR.rotation.z = -fl; }
    },
    resetVisuals() { for (const n of npcs) n.met = false; },
    getById: (id) => npcs.find((n) => n.id === id) || null,
    list: () => npcs.map((n) => ({ id: n.id, name: n.name, x: n.x, y: n.y, z: n.z, met: n.met })),
  };
}
