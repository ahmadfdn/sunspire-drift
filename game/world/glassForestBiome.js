// Glass Forest biome: instanced faceted turquoise/emerald crystal spires, floating prism shards, and prism arches.

import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

export function createGlassForestBiome(scene, materials, seed = 42) {
  const rng = createSeededRandom(seed + 202);
  const root = new THREE.Group();
  root.name = 'glassForestBiome';
  scene.add(root);

  const dummy = new THREE.Object3D();

  // Instanced faceted cyan-emerald crystal trees
  const spireCount = 58;
  const spireGeo = new THREE.CylinderGeometry(0.25, 1.85, 14, 5);
  const spireInst = new THREE.InstancedMesh(spireGeo, materials.glassCrystal, spireCount);
  const baseGeo = new THREE.ConeGeometry(2.6, 4.2, 5);
  const baseInst = new THREE.InstancedMesh(baseGeo, materials.emeraldCrystal, spireCount);

  let placed = 0;
  for (let tries = 0; tries < 220 && placed < spireCount; tries += 1) {
    const x = -102 + (rng() - 0.5) * 86;
    const z = -74 + (rng() - 0.5) * 86;
    if (Math.hypot(x + 88, z + 58) < 11) continue; // Keep Glass Forest Wind Anchor clear
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 13.0) continue;
    const sc = 0.65 + rng() * 1.1;
    const tiltX = (rng() - 0.5) * 0.24;
    const tiltZ = (rng() - 0.5) * 0.24;

    dummy.position.set(x, h + 5.8 * sc, z);
    dummy.rotation.set(tiltX, rng() * Math.PI * 2, tiltZ);
    dummy.scale.set(sc, sc * (0.9 + rng() * 0.65), sc);
    dummy.updateMatrix();
    spireInst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(x, h + 1.4 * sc, z);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    baseInst.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  spireInst.count = placed;
  baseInst.count = placed;
  spireInst.castShadow = true;
  root.add(spireInst, baseInst);

  // Sculpted landmark crystal triad visible from Windmill Cliffs across the sea
  const triadCoords = [
    { x: -114, z: -84, h: 32, r: 3.4 },
    { x: -102, z: -92, h: 42, r: 4.1 },
    { x: -90, z: -82, h: 28, r: 3.1 },
  ];
  for (let i = 0; i < triadCoords.length; i += 1) {
    const c = triadCoords[i];
    const groundY = sampleIslandElevation(c.x, c.z, seed).height;
    const mono = new THREE.Mesh(new THREE.CylinderGeometry(0.4, c.r, c.h, 6), materials.glassCrystal);
    mono.position.set(c.x, groundY + c.h * 0.45, c.z);
    mono.rotation.z = (i - 1) * 0.1;
    mono.castShadow = true;
    root.add(mono);
  }

  // Floating harmonic prism shards gently bobbing above the canopy
  const floaters = [];
  const shardGeo = new THREE.OctahedronGeometry(2.1, 0);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const x = -102 + Math.cos(angle) * 26;
    const z = -74 + Math.sin(angle) * 26;
    const baseY = 42 + (i % 3) * 5;
    const mesh = new THREE.Mesh(shardGeo, materials.glassCrystal);
    mesh.position.set(x, baseY, z);
    mesh.scale.set(0.8, 1.8, 0.8);
    root.add(mesh);
    floaters.push({ mesh, baseY, phase: i * 0.9 });
  }

  function update(elapsed) {
    for (let i = 0; i < floaters.length; i += 1) {
      const f = floaters[i];
      f.mesh.position.y = f.baseY + Math.sin(elapsed * 1.4 + f.phase) * 1.6;
      f.mesh.rotation.y = elapsed * 0.7 + f.phase;
    }
  }

  return { root, update };
}
