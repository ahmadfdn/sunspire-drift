// Windmill Cliffs biome: rotating timber windmills, Windmill Harbor lighthouse & cottage, 2-tier pines, and soaring gulls.
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

function buildWindmill(materials) {
  const mill = new THREE.Group();
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.6, 13.5, 8), materials.sandstone);
  tower.position.y = 6.75; tower.castShadow = tower.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.4, 8), materials.heroScarf);
  roof.position.y = 15.0; roof.castShadow = true;
  const hub = new THREE.Group(); hub.position.set(0, 12.2, 2.5);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 8), materials.gildedBrass);
  cap.rotation.x = Math.PI / 2; hub.add(cap);
  for (let i = 0; i < 4; i += 1) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.8, 0.28), materials.woodBeam); spar.position.y = 4.4;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.9), materials.windmillSail);
    sail.position.set(1.3, 5.0, 0.08); sail.rotation.y = 0.14; sail.castShadow = true;
    arm.add(spar, sail); hub.add(arm);
  }
  mill.add(tower, roof, hub);
  return { mill, hub };
}

function buildHarborOutpost(root, materials, seed) {
  // Timber dock pier jutting into the turquoise cove beside the Solar Wind-Skiff
  const dock = new THREE.Group();
  dock.position.set(-64, 1.1, 68); dock.rotation.y = -0.52;
  const planks = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 15.0), materials.woodBeam);
  planks.position.y = 0.4; planks.castShadow = planks.receiveShadow = true;
  dock.add(planks);
  for (let z = -6; z <= 6; z += 4) {
    for (let x = -1.9; x <= 1.9; x += 3.8) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.4, 6), materials.woodBeam);
      post.position.set(x, -0.6, z); dock.add(post);
    }
  }
  root.add(dock);

  // Coastal sandstone lighthouse & warm terracotta cottage overlooking the harbor
  const lhX = -78, lhZ = 82;
  const lhH = sampleIslandElevation(lhX, lhZ, seed).height;
  const lh = new THREE.Group(); lh.position.set(lhX, lhH - 0.6, lhZ);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.7, 15.5, 10), materials.templeStone);
  body.position.y = 7.75; body.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 3.0, 10), materials.heroScarf); band.position.y = 10.2;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), materials.beaconLit); lamp.position.y = 16.4;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.4, 10), materials.gildedBrass); cap.position.y = 18.2;
  lh.add(body, band, lamp, cap);
  root.add(lh);

  const cX = -92, cZ = 84;
  const cH = sampleIslandElevation(cX, cZ, seed).height;
  const cottage = new THREE.Group(); cottage.position.set(cX, cH - 0.3, cZ); cottage.rotation.y = 0.55;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.2, 5.2), materials.sandstone); walls.position.y = 2.1; walls.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.2, 4), materials.heroScarf); roof.position.y = 5.6; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
  cottage.add(walls, roof);
  root.add(cottage);
}

export function createWindmillBiome(scene, materials, seed = 42) {
  const rng = createSeededRandom(seed + 101);
  const root = new THREE.Group(); root.name = 'windmillCliffsBiome'; scene.add(root);

  const hubs = [];
  const spots = [
    { x: -94, z: 54, yaw: 0.72, sc: 1.22 },
    { x: -82, z: 92, yaw: 0.45, sc: 1.02 },
    { x: -114, z: 86, yaw: 0.92, sc: 0.96 },
  ];
  for (let i = 0; i < spots.length; i += 1) {
    const s = spots[i], h = sampleIslandElevation(s.x, s.z, seed).height;
    const { mill, hub } = buildWindmill(materials);
    mill.position.set(s.x, h - 0.5, s.z); mill.rotation.y = s.yaw; mill.scale.setScalar(s.sc);
    root.add(mill); hubs.push({ hub, speed: 1.15 + i * 0.22 });
  }
  buildHarborOutpost(root, materials, seed);

  // Sculpted 2-tier layered pine/cypress trees (replaces single-cone primitives)
  const treeCount = 62;
  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.48, 3.2, 6), materials.woodBeam, treeCount);
  const lowerInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.15, 4.4, 7), materials.foliage, treeCount);
  const upperInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 4.0, 7), materials.foliage, treeCount);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let tries = 0; tries < 240 && placed < treeCount; tries += 1) {
    const cx = tries < 180 ? -92 : 0, cz = tries < 180 ? 72 : 0, rad = tries < 180 ? 46 : 30;
    const x = cx + (rng() - 0.5) * rad * 2, z = cz + (rng() - 0.5) * rad * 2;
    if (Math.hypot(x + 98, z - 76) < 11 || Math.hypot(x + 66, z - 48) < 11 || Math.hypot(x + 94, z - 54) < 9 || Math.hypot(x, z) < 22) continue;
    const sample = sampleIslandElevation(x, z, seed);
    if (sample.height < 11.5) continue;
    const sc = 0.78 + rng() * 0.72, ry = rng() * Math.PI * 2;
    dummy.position.set(x, sample.height + 1.4 * sc, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, sample.height + 3.6 * sc, z); dummy.updateMatrix();
    lowerInst.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, sample.height + 6.0 * sc, z); dummy.rotation.set(0, ry + 0.4, 0); dummy.updateMatrix();
    upperInst.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  trunkInst.count = lowerInst.count = upperInst.count = placed;
  lowerInst.castShadow = upperInst.castShadow = true;
  root.add(trunkInst, lowerInst, upperInst);

  // Instanced sandstone rocks & cairns
  const rockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), materials.sandstone, 42);
  let rocks = 0;
  for (let tries = 0; tries < 150 && rocks < 42; tries += 1) {
    const x = -92 + (rng() - 0.5) * 90, z = 72 + (rng() - 0.5) * 90;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 3.0) continue;
    dummy.position.set(x, h + 0.4, z); dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    dummy.scale.set(0.7 + rng() * 1.2, 0.5 + rng() * 0.85, 0.7 + rng() * 1.1); dummy.updateMatrix();
    rockInst.setMatrixAt(rocks, dummy.matrix); rocks += 1;
  }
  rockInst.count = rocks; root.add(rockInst);

  // 18 animated soaring Sea Gulls gliding in thermal circles across the sunlit archipelago
  const gullCount = 18;
  const gullInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.09, 0.42), materials.windmillSail, gullCount);
  const gulls = Array.from({ length: gullCount }, (_, i) => ({
    cx: (i % 3 === 0 ? -55 : i % 3 === 1 ? -10 : 48),
    cz: (i % 3 === 0 ? 35 : i % 3 === 1 ? -20 : 38),
    rad: 26 + (i % 5) * 11, y: 36 + (i % 4) * 7, spd: 0.24 + (i % 3) * 0.08, phase: i * 1.3,
  }));
  root.add(gullInst);

  function update(elapsed) {
    for (let i = 0; i < hubs.length; i += 1) hubs[i].hub.rotation.z = -elapsed * hubs[i].speed;
    for (let i = 0; i < gullCount; i += 1) {
      const g = gulls[i], a = elapsed * g.spd + g.phase;
      dummy.position.set(g.cx + Math.cos(a) * g.rad, g.y + Math.sin(elapsed * 2.2 + g.phase) * 1.4, g.cz + Math.sin(a) * g.rad);
      dummy.rotation.set(0, -a, Math.sin(elapsed * 6.5 + g.phase) * 0.22);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      gullInst.setMatrixAt(i, dummy.matrix);
    }
    gullInst.instanceMatrix.needsUpdate = true;
  }
  return { root, update };
}
