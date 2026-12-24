// Windmill Cliffs biome: rotating timber windmills, stone arches, watch-cairns, and instanced cypress/boulders.
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

function buildWindmill(materials) {
  const mill = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.6, 13.5, 8), materials.sandstone);
  tower.position.y = 6.75; tower.castShadow = true; tower.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.4, 8), materials.woodBeam);
  roof.position.y = 15.0; roof.castShadow = true;
  const hub = new THREE.Group(); hub.position.set(0, 12.2, 2.5);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 8), materials.gildedBrass);
  cap.rotation.x = Math.PI / 2; hub.add(cap);

  for (let i = 0; i < 4; i += 1) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.6, 0.28), materials.woodBeam); spar.position.y = 4.3;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.8), materials.windmillSail);
    sail.position.set(1.25, 4.9, 0.08); sail.rotation.y = 0.14; sail.castShadow = true;
    arm.add(spar, sail); hub.add(arm);
  }
  mill.add(tower, roof, hub);
  return { mill, hub };
}

export function createWindmillBiome(scene, materials, seed = 42) {
  const rng = createSeededRandom(seed + 101);
  const root = new THREE.Group(); root.name = 'windmillCliffsBiome'; scene.add(root);

  const hubs = [];
  const spots = [{ x: -102, z: 54, yaw: 0.78, sc: 1.15 }, { x: -84, z: 88, yaw: 0.45, sc: 0.98 }, { x: -116, z: 94, yaw: 0.95, sc: 0.92 }];
  for (let i = 0; i < spots.length; i += 1) {
    const s = spots[i], h = sampleIslandElevation(s.x, s.z, seed).height;
    const { mill, hub } = buildWindmill(materials);
    mill.position.set(s.x, h - 0.5, s.z); mill.rotation.y = s.yaw; mill.scale.setScalar(s.sc);
    root.add(mill); hubs.push({ hub, speed: 1.15 + i * 0.22 });
  }

  const arch = new THREE.Group();
  arch.position.set(-82, sampleIslandElevation(-82, 62, seed).height - 0.4, 62); arch.rotation.y = -0.68;
  const colGeo = new THREE.BoxGeometry(2.4, 11.5, 2.4);
  const lP = new THREE.Mesh(colGeo, materials.sandstone); lP.position.set(-5.2, 5.5, 0);
  const rP = new THREE.Mesh(colGeo, materials.sandstone); rP.position.set(5.2, 5.5, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(13.8, 2.3, 3.0), materials.templeStone); lintel.position.set(0, 11.8, 0);
  lP.castShadow = rP.castShadow = lintel.castShadow = true;
  arch.add(lP, rP, lintel); root.add(arch);

  const treeCount = 64;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.45, 3.0, 6), materials.woodBeam, treeCount);
  const crownInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.75, 6.4, 7), materials.foliage, treeCount);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let tries = 0; tries < 240 && placed < treeCount; tries += 1) {
    const cx = tries < 180 ? -92 : 0, cz = tries < 180 ? 72 : 0, rad = tries < 180 ? 46 : 30;
    const x = cx + (rng() - 0.5) * rad * 2, z = cz + (rng() - 0.5) * rad * 2;
    if (Math.hypot(x + 98, z - 76) < 10 || Math.hypot(x + 66, z - 48) < 11 || Math.hypot(x, z) < 22) continue;
    const sample = sampleIslandElevation(x, z, seed);
    if (sample.height < 11.5) continue;
    const sc = 0.78 + rng() * 0.75;
    dummy.position.set(x, sample.height + 1.3 * sc, z); dummy.rotation.set(0, rng() * Math.PI * 2, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, sample.height + 4.4 * sc, z); dummy.updateMatrix();
    crownInst.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  trunkInst.count = crownInst.count = placed; crownInst.castShadow = true;
  root.add(trunkInst, crownInst);

  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), materials.sandstone, 48);
  let rocks = 0;
  for (let tries = 0; tries < 160 && rocks < 48; tries += 1) {
    const x = -92 + (rng() - 0.5) * 90, z = 72 + (rng() - 0.5) * 90;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 3.0) continue;
    dummy.position.set(x, h + 0.4, z); dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    dummy.scale.set(0.7 + rng() * 1.3, 0.5 + rng() * 0.9, 0.7 + rng() * 1.2); dummy.updateMatrix();
    rockInst.setMatrixAt(rocks, dummy.matrix); rocks += 1;
  }
  rockInst.count = rocks; root.add(rockInst);

  function update(elapsed) { for (let i = 0; i < hubs.length; i += 1) hubs[i].hub.rotation.z = -elapsed * hubs[i].speed; }
  return { root, update };
}
