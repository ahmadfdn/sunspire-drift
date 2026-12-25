// Glass Forest biome: instanced faceted turquoise/emerald crystal spires, monolith triad, and floating prism shards.
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

export function createGlassForestBiome(scene, materials, seed = 42) {
  const rng = createSeededRandom(seed + 202);
  const root = new THREE.Group(); root.name = 'glassForestBiome'; scene.add(root);
  const dummy = new THREE.Object3D();

  const spireInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 1.85, 14, 5), materials.glassCrystal, 58);
  const baseInst = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 4.2, 5), materials.emeraldCrystal, 58);
  let placed = 0;
  for (let tries = 0; tries < 220 && placed < 58; tries += 1) {
    const x = -102 + (rng() - 0.5) * 86, z = -74 + (rng() - 0.5) * 86;
    if (Math.hypot(x + 88, z + 58) < 11) continue;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 13.0) continue;
    const sc = 0.65 + rng() * 1.1;
    dummy.position.set(x, h + 5.8 * sc, z); dummy.rotation.set((rng() - 0.5) * 0.24, rng() * 6.28, (rng() - 0.5) * 0.24);
    dummy.scale.set(sc, sc * (0.9 + rng() * 0.65), sc); dummy.updateMatrix(); spireInst.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, h + 1.4 * sc, z); dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
    baseInst.setMatrixAt(placed, dummy.matrix); placed += 1;
  }
  spireInst.count = baseInst.count = placed; spireInst.castShadow = true; root.add(spireInst, baseInst);

  [{ x: -114, z: -84, h: 32, r: 3.4 }, { x: -102, z: -92, h: 42, r: 4.1 }, { x: -90, z: -82, h: 28, r: 3.1 }].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, c.r, c.h, 6), materials.glassCrystal);
    m.position.set(c.x, sampleIslandElevation(c.x, c.z, seed).height + c.h * 0.45, c.z); m.rotation.z = (i - 1) * 0.1; m.castShadow = true; root.add(m);
  });

  const floaters = [], shardGeo = new THREE.OctahedronGeometry(2.1, 0);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2, baseY = 42 + (i % 3) * 5;
    const mesh = new THREE.Mesh(shardGeo, materials.glassCrystal);
    mesh.position.set(-102 + Math.cos(a) * 26, baseY, -74 + Math.sin(a) * 26); mesh.scale.set(0.8, 1.8, 0.8); root.add(mesh);
    floaters.push({ mesh, baseY, phase: i * 0.9 });
  }
  function update(elapsed) {
    for (let i = 0; i < floaters.length; i += 1) {
      floaters[i].mesh.position.y = floaters[i].baseY + Math.sin(elapsed * 1.4 + floaters[i].phase) * 1.6;
      floaters[i].mesh.rotation.y = elapsed * 0.7 + floaters[i].phase;
    }
  }
  return { root, update };
}
