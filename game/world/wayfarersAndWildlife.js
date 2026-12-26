// Living Archipelago: 4 interactive Wayfarer NPCs giving route tasks/Thermal + 6 soaring luminous Sky-Mantas.
import * as THREE from 'three';
import { sampleIslandElevation } from './terrain.js';

const WAYFARER_ROWS = [
  ['npc-windmill', 'Harbor Keeper Sera', 'windmill', -80, 68, 'Ignite Windmill Anchor (-35 Thermal) to open the golden bridge to Glass Forest, or sail the Wind-Skiff [F]!'],
  ['npc-glass', 'Prism Scholar Orin', 'glass', -94, -56, 'Ignite Prism Anchor here to link Glass Forest directly to Sunspire Crown.'],
  ['npc-temple', 'Solar Warden Kael', 'temple', 80, 62, 'Solar Altar Anchor opens the eastern crown beam — follow the Sky-Mantas upward.'],
  ['npc-storm', 'Storm Scout Vex', 'storm', 78, -48, 'Storm shear drains Thermal fast — ignite Tempest Anchor to calm the vortex!'],
];

export const WAYFARER_DEFS = Object.freeze(
  WAYFARER_ROWS.map(([id, name, biomeId, x, z, tip]) => ({ id, name, biomeId, x, z, tip })),
);

function buildWayfarerMesh(def, mats, seed) {
  const y = Math.max(4, sampleIslandElevation(def.x, def.z, seed).height);
  const g = new THREE.Group();
  g.position.set(def.x, y, def.z);
  const addPart = (geo, mat, px, py, pz, cast = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    if (cast) m.castShadow = true;
    g.add(m);
    return m;
  };
  addPart(new THREE.ConeGeometry(0.68, 1.85, 8), mats.heroTunic, 0, 0.92, 0, true);
  addPart(new THREE.ConeGeometry(0.76, 0.72, 8), mats.heroScarf, 0, 1.48, 0);
  addPart(new THREE.SphereGeometry(0.3, 10, 8), mats.heroSkin, 0, 2.02, 0);
  addPart(new THREE.ConeGeometry(0.62, 0.42, 8), mats.gildedBrass, 0, 2.34, 0);
  addPart(new THREE.CylinderGeometry(0.05, 0.06, 2.5, 6), mats.woodBeam, 0.62, 1.25, 0.12);
  const orb = addPart(new THREE.OctahedronGeometry(0.28, 0), mats.beaconLit, 0.62, 2.65, 0.12);
  const ring = addPart(
    new THREE.RingGeometry(1.15, 1.5, 22),
    new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
    0, 0.08, 0,
  );
  ring.rotation.x = -Math.PI / 2;
  return { ...def, y, group: g, orb, ring, met: false };
}

export function createWayfarersAndWildlife(scene, mats, state, bus) {
  const root = new THREE.Group();
  root.name = 'wayfarersAndWildlife';
  scene.add(root);

  const npcs = WAYFARER_DEFS.map((def, idx) => {
    const npc = buildWayfarerMesh(def, mats, state.seed);
    root.add(npc.group);
    return { ...npc, idx };
  });

  const mantaMat = new THREE.MeshStandardMaterial({
    color: 0x7ef8ff, emissive: 0x1ac8e8, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide,
  });
  const bodyGeo = new THREE.OctahedronGeometry(1.3, 0);
  const wingGeo = new THREE.BoxGeometry(3.4, 0.1, 1.8);
  const tailGeo = new THREE.ConeGeometry(0.24, 3.8, 5);
  const mantas = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, mantaMat); body.scale.set(1.4, 0.25, 2.2);
    const wingL = new THREE.Mesh(wingGeo, mantaMat); wingL.position.set(-1.9, 0, 0.2);
    const wingR = new THREE.Mesh(wingGeo, mantaMat); wingR.position.set(1.9, 0, 0.2);
    const tail = new THREE.Mesh(tailGeo, mats.beaconLit); tail.rotation.x = Math.PI / 2; tail.position.z = 2.9;
    g.add(body, wingL, wingR, tail);
    root.add(g);
    return { g, wingL, wingR, rad: 46 + (i % 3) * 28, y: 36 + (i % 3) * 11, spd: 0.16 + (i % 2) * 0.06, ph: i * 1.05 };
  });

  function step(_dt, interactPressed) {
    const p = state.player;
    let nearest = null; let bestD = Infinity;
    for (const n of npcs) {
      const d = Math.hypot(p.x - n.x, p.z - n.z);
      if (d < bestD && Math.abs(p.y - n.y) < 10) { bestD = d; nearest = n; }
    }
    state.nearestWayfarerId = nearest && bestD <= 10.5 ? nearest.id : null;
    if (interactPressed && !state.canIgniteAnchor && state.nearestWayfarerId && nearest) {
      if (!nearest.met) { nearest.met = true; state.wayfarersMet.add(nearest.id); state.score += 300; }
      state.thermal = Math.min(state.maxThermal, state.thermal + 25);
      bus.emit('wayfarerSpoken', { id: nearest.id, name: nearest.name, tip: nearest.tip });
    }
  }

  function update(elapsed) {
    for (const n of npcs) {
      n.orb.rotation.y = elapsed * 2.2 + n.idx;
      n.orb.position.y = 2.65 + Math.sin(elapsed * 3.0 + n.idx) * 0.12;
      n.ring.scale.setScalar(1 + Math.sin(elapsed * 2.5 + n.idx) * 0.08);
    }
    for (const m of mantas) {
      const ang = elapsed * m.spd + m.ph;
      m.g.position.set(Math.cos(ang) * m.rad, m.y + Math.sin(elapsed * 1.5 + m.ph) * 2.4, Math.sin(ang) * m.rad);
      m.g.rotation.y = -ang;
      const flap = Math.sin(elapsed * 3.8 + m.ph) * 0.34;
      m.wingL.rotation.z = flap; m.wingR.rotation.z = -flap;
    }
  }

  function resetVisuals() { for (const n of npcs) n.met = false; }

  return {
    step, update, resetVisuals,
    getById: (id) => npcs.find((n) => n.id === id) || null,
    list: () => npcs.map((n) => ({ id: n.id, name: n.name, x: n.x, y: n.y, z: n.z, met: n.met })),
  };
}
