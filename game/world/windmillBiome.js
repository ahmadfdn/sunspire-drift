// Windmill Cliffs biome: slatted timber windmills, gallery lighthouse, cottage, multi-cluster trees & soaring gulls.
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

function addMesh(p, geo, mat, x, y, z, sh = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (sh) m.castShadow = m.receiveShadow = true;
  p.add(m);
  return m;
}

function buildWindmillTower(mats) {
  const mill = new THREE.Group();
  const cyl = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
  for (const [g, m, y, sh] of [
    [cyl(3.7, 4.3, 2.4), mats.templeStone, 1.2, true],
    [cyl(2.1, 3.6, 13.0), mats.sandstone, 8.4, true],
    [cyl(2.8, 2.6, 0.5), mats.woodBeam, 11.4, false],
    [new THREE.ConeGeometry(2.9, 3.4, 10), mats.heroScarf, 16.4, true],
  ]) addMesh(mill, g, m, 0, y, 0, sh);

  const hub = new THREE.Group();
  hub.position.set(0, 13.4, 2.5);
  addMesh(hub, cyl(0.65, 0.65, 1.3, 8), mats.gildedBrass, 0, 0, 0).rotation.x = Math.PI / 2;
  const sparGeo = new THREE.BoxGeometry(0.3, 8.8, 0.26);
  const sailGeo = new THREE.PlaneGeometry(2.2, 6.8);
  for (let i = 0; i < 4; i += 1) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
    addMesh(arm, sparGeo, mats.woodBeam, 0, 4.4, 0);
    addMesh(arm, sailGeo, mats.windmillSail, 1.25, 5.0, 0.08, true).rotation.y = 0.14;
    hub.add(arm);
  }
  mill.add(hub);
  return { mill, hub };
}

function buildHarborOutpost(root, mats, seed) {
  const add = (p, g, m, x, y, z, sh) => addMesh(p, g, m, x, y, z, sh);
  const dock = new THREE.Group(); dock.position.set(-64, 1.1, 68); dock.rotation.y = -0.52;
  add(dock, new THREE.BoxGeometry(4.6, 0.45, 15), mats.woodBeam, 0, 0.4, 0, true);
  const pileGeo = new THREE.CylinderGeometry(0.22, 0.26, 3.4, 6);
  for (let z = -6; z <= 6; z += 4) for (const x of [-1.9, 1.9]) add(dock, pileGeo, mats.woodBeam, x, -0.6, z);

  const lh = new THREE.Group(); lh.position.set(-78, sampleIslandElevation(-78, 82, seed).height - 0.6, 82);
  const cyl = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);
  for (const [g, m, y, sh] of [
    [cyl(1.55, 2.75, 14.2), mats.templeStone, 7.1, true], [cyl(1.92, 2.15, 2.6), mats.heroScarf, 9.4],
    [cyl(2.45, 2.15, 0.65), mats.sandstone, 14.3], [cyl(1.25, 1.25, 2.1, 10), mats.beaconLit, 15.6],
    [new THREE.ConeGeometry(2.1, 2.6, 12), mats.gildedBrass, 17.9],
  ]) add(lh, g, m, 0, y, 0, sh);
  const strutGeo = cyl(0.08, 0.08, 2.3, 5);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.283; add(lh, strutGeo, mats.gildedBrass, Math.cos(a) * 1.45, 15.6, Math.sin(a) * 1.45); }

  const cot = new THREE.Group(); cot.position.set(-92, sampleIslandElevation(-92, 84, seed).height - 0.3, 84); cot.rotation.y = 0.55;
  add(cot, new THREE.BoxGeometry(6.2, 4.2, 5.2), mats.sandstone, 0, 2.1, 0, true);
  add(cot, new THREE.ConeGeometry(4.8, 3.2, 4), mats.heroScarf, 0, 5.6, 0, true).rotation.y = Math.PI / 4;
  root.add(dock, lh, cot);
}

function populateMultiClusterForest(root, mats, rng, seed) {
  const count = 64;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.48, 3.8, 6), mats.woodBeam, count);
  const puffGeo = new THREE.IcosahedronGeometry(1.85, 1);
  const canopies = [0x26793e, 0x42ab4e, 0x76cc52].map((color) => {
    const inst = new THREE.InstancedMesh(puffGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.02, flatShading: true }), count);
    inst.castShadow = true;
    return inst;
  });
  const dummy = new THREE.Object3D();
  const clear = [[-98, 76, 11], [-66, 48, 11], [-94, 54, 10], [-80, 68, 9], [0, 0, 22]];

  let placed = 0;
  for (let tries = 0; tries < 260 && placed < count; tries += 1) {
    const [cx, cz, rad] = tries < 195 ? [-92, 72, 46] : [0, 0, 30];
    const x = cx + (rng() - 0.5) * rad * 2; const z = cz + (rng() - 0.5) * rad * 2;
    if (clear.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r)) continue;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 11.2) continue;
    const sc = 0.78 + rng() * 0.68; const ry = rng() * Math.PI * 2;

    dummy.position.set(x, h + 1.6 * sc, z); dummy.rotation.set((rng() - 0.5) * 0.1, ry, (rng() - 0.5) * 0.1);
    dummy.scale.setScalar(sc); dummy.updateMatrix(); trunkInst.setMatrixAt(placed, dummy.matrix);

    const puffs = [
      [Math.cos(ry) * 0.65, 4.0, Math.sin(ry) * 0.65, 1.25, 0.92, 1.15, 0],
      [-Math.cos(ry) * 0.55, 5.1, -Math.sin(ry) * 0.55, 1.1, 0.95, 1.05, 1.1],
      [0, 6.4, 0, 0.86, 0.88, 0.86, 2.2],
    ];
    for (let c = 0; c < 3; c += 1) {
      const p = puffs[c];
      dummy.position.set(x + p[0] * sc, h + p[1] * sc, z + p[2] * sc);
      dummy.rotation.set(0, ry + p[6], 0); dummy.scale.set(p[3] * sc, p[4] * sc, p[5] * sc);
      dummy.updateMatrix(); canopies[c].setMatrixAt(placed, dummy.matrix);
    }
    placed += 1;
  }
  trunkInst.count = placed;
  for (const inst of canopies) inst.count = placed;
  root.add(trunkInst, ...canopies);
}

export function createWindmillBiome(scene, mats, seed = 42) {
  const rng = createSeededRandom(seed + 101);
  const root = new THREE.Group();
  root.name = 'windmillCliffsBiome';
  scene.add(root);

  const hubs = [[-94, 54, 0.72, 1.18], [-82, 92, 0.45, 1.0], [-114, 86, 0.92, 0.94]].map(([x, z, yaw, sc], i) => {
    const { mill, hub } = buildWindmillTower(mats);
    mill.position.set(x, sampleIslandElevation(x, z, seed).height - 0.5, z);
    mill.rotation.y = yaw; mill.scale.setScalar(sc); root.add(mill);
    return { hub, speed: 1.15 + i * 0.22 };
  });

  buildHarborOutpost(root, mats, seed);
  populateMultiClusterForest(root, mats, rng, seed);

  const dummy = new THREE.Object3D();
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), mats.sandstone, 40);
  let rocks = 0;
  for (let tries = 0; tries < 140 && rocks < 40; tries += 1) {
    const x = -92 + (rng() - 0.5) * 90; const z = 72 + (rng() - 0.5) * 90;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 3.0) continue;
    dummy.position.set(x, h + 0.4, z); dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    dummy.scale.set(0.7 + rng() * 1.1, 0.5 + rng() * 0.8, 0.7 + rng() * 1.1);
    dummy.updateMatrix(); rockInst.setMatrixAt(rocks++, dummy.matrix);
  }
  rockInst.count = rocks; root.add(rockInst);

  const gullInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.09, 0.42), mats.windmillSail, 18);
  const gulls = Array.from({ length: 18 }, (_, i) => ({
    cx: [-55, -10, 48][i % 3], cz: [35, -20, 38][i % 3],
    rad: 26 + (i % 5) * 11, y: 36 + (i % 4) * 7, spd: 0.24 + (i % 3) * 0.08, ph: i * 1.3,
  }));
  root.add(gullInst);

  function update(elapsed) {
    for (const item of hubs) item.hub.rotation.z = -elapsed * item.speed;
    for (let i = 0; i < gulls.length; i += 1) {
      const g = gulls[i]; const ang = elapsed * g.spd + g.ph;
      dummy.position.set(g.cx + Math.cos(ang) * g.rad, g.y + Math.sin(elapsed * 2.2 + g.ph) * 1.4, g.cz + Math.sin(ang) * g.rad);
      dummy.rotation.set(0, -ang, Math.sin(elapsed * 6.5 + g.ph) * 0.22);
      dummy.scale.setScalar(1); dummy.updateMatrix(); gullInst.setMatrixAt(i, dummy.matrix);
    }
    gullInst.instanceMatrix.needsUpdate = true;
  }

  return { root, update };
}
