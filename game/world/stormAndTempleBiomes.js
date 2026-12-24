// Storm Spire (jagged dark basalt peaks + glowing storm coils) and Sun Temple Ruins (sandstone colonnade + obelisks).
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

export function createStormAndTempleBiomes(scene, materials, seed = 42) {
  const rng = createSeededRandom(seed + 303);
  const root = new THREE.Group(); root.name = 'stormAndTempleBiomes'; scene.add(root);

  const peaks = [
    { x: 108, z: -76, r: 6.2, h: 46, tx: -0.14, tz: 0.12 }, { x: 92, z: -64, r: 4.5, h: 32, tx: 0.16, tz: -0.1 },
    { x: 118, z: -58, r: 4.8, h: 35, tx: -0.1, tz: -0.16 }, { x: 96, z: -88, r: 4.2, h: 30, tx: 0.12, tz: 0.14 },
  ];
  const coils = [];
  for (let i = 0; i < peaks.length; i += 1) {
    const p = peaks[i], gy = sampleIslandElevation(p.x, p.z, seed).height;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 6), materials.stormBasalt);
    peak.position.set(p.x, gy + p.h * 0.42, p.z); peak.rotation.set(p.tx, i * 1.1, p.tz); peak.castShadow = true;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(p.r * 0.65, 0.36, 6, 12), materials.stormVein);
    coil.position.set(p.x, gy + p.h * 0.72, p.z); coil.rotation.x = Math.PI / 2;
    root.add(peak, coil); coils.push({ coil, phase: i * 1.4 });
  }

  const shardInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 8.5, 5), materials.stormBasalt, 42);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let tries = 0; tries < 180 && placed < 42; tries += 1) {
    const x = 104 + (rng() - 0.5) * 86, z = -72 + (rng() - 0.5) * 86, h = sampleIslandElevation(x, z, seed).height;
    if (h < 14) continue;
    const sc = 0.7 + rng() * 1.2;
    dummy.position.set(x, h + 3.0 * sc, z); dummy.rotation.set((rng() - 0.5) * 0.5, rng() * 6, (rng() - 0.5) * 0.5); dummy.scale.setScalar(sc); dummy.updateMatrix();
    shardInst.setMatrixAt(placed, dummy.matrix); placed += 1;
  }
  shardInst.count = placed; root.add(shardInst);

  const altar = new THREE.Group(); altar.position.set(96, sampleIslandElevation(96, 74, seed).height - 0.5, 74);
  [[24, 3.2, 1.6, materials.sandstone], [17, 3.0, 4.5, materials.templeStone], [10, 2.6, 7.2, materials.templeStone]].forEach(([w, h, y, m]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m); b.position.y = y; b.castShadow = b.receiveShadow = true; altar.add(b);
  });
  const colGeo = new THREE.CylinderGeometry(1.0, 1.25, 13.5, 8), capGeo = new THREE.BoxGeometry(2.8, 1.2, 2.8);
  for (let i = 0; i < 10; i += 1) {
    const ang = (i / 10) * Math.PI * 2, cx = Math.cos(ang) * 20, cz = Math.sin(ang) * 20, brk = i === 3 || i === 7, ch = brk ? 7.5 : 13.5;
    const col = new THREE.Mesh(colGeo, materials.templeStone); col.position.set(cx, ch * 0.5, cz); col.scale.y = ch / 13.5; col.castShadow = true; altar.add(col);
    if (!brk) { const cap = new THREE.Mesh(capGeo, materials.gildedBrass); cap.position.set(cx, ch + 0.5, cz); altar.add(cap); }
  }
  for (let s = -1; s <= 1; s += 2) {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.9, 22, 4), materials.templeStone); ob.position.set(-22, 10.5, s * 11); ob.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.4, 4), materials.gildedBrass); tip.position.set(-22, 23.2, s * 11);
    altar.add(ob, tip);
  }
  root.add(altar);

  function update(elapsed) { for (let i = 0; i < coils.length; i += 1) { coils[i].coil.rotation.z = elapsed * 1.4 + coils[i].phase; coils[i].coil.scale.setScalar(1 + 0.08 * Math.sin(elapsed * 5 + coils[i].phase)); } }
  return { root, update };
}
