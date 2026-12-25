// Windmill Cliffs biome: rotating timber windmills, Windmill Harbor lighthouse & cottage, 2-tier pines, and soaring gulls.
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';
function mkMill(mat) {
  const m = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.6, 13.5, 8), mat.sandstone); t.position.y = 6.75; t.castShadow = t.receiveShadow = true;
  const rf = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.4, 8), mat.heroScarf); rf.position.y = 15; rf.castShadow = true;
  const hub = new THREE.Group(); hub.position.set(0, 12.2, 2.5);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 8), mat.gildedBrass); cap.rotation.x = Math.PI / 2; hub.add(cap);
  for (let i = 0; i < 4; i += 1) {
    const a = new THREE.Group(); a.rotation.z = (i * Math.PI) / 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.8, 0.28), mat.woodBeam); sp.position.y = 4.4;
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 6.9), mat.windmillSail); sl.position.set(1.3, 5, 0.08); sl.rotation.y = 0.14; sl.castShadow = true;
    a.add(sp, sl); hub.add(a);
  }
  m.add(t, rf, hub); return { m, hub };
}
export function createWindmillBiome(sc, mat, seed = 42) {
  const rng = createSeededRandom(seed + 101), root = new THREE.Group(); root.name = 'windmillCliffsBiome'; sc.add(root);
  const hubs = [{ x: -94, z: 54, y: 0.72, s: 1.22 }, { x: -82, z: 92, y: 0.45, s: 1.02 }, { x: -114, z: 86, y: 0.92, s: 0.96 }].map((p, i) => {
    const { m, hub } = mkMill(mat); m.position.set(p.x, sampleIslandElevation(p.x, p.z, seed).height - 0.5, p.z); m.rotation.y = p.y; m.scale.setScalar(p.s); root.add(m); return { hub, sp: 1.15 + i * 0.22 };
  });
  const dock = new THREE.Group(); dock.position.set(-64, 1.1, 68); dock.rotation.y = -0.52;
  const pl = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 15), mat.woodBeam); pl.position.y = 0.4; pl.castShadow = pl.receiveShadow = true; dock.add(pl);
  for (let z = -6; z <= 6; z += 4) for (const x of [-1.9, 1.9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.4, 6), mat.woodBeam); p.position.set(x, -0.6, z); dock.add(p); }
  const lh = new THREE.Group(); lh.position.set(-78, sampleIslandElevation(-78, 82, seed).height - 0.6, 82);
  [[new THREE.CylinderGeometry(1.7, 2.7, 15.5, 10), mat.templeStone, 7.75], [new THREE.CylinderGeometry(2.05, 2.25, 3, 10), mat.heroScarf, 10.2], [new THREE.SphereGeometry(1.45, 12, 10), mat.beaconLit, 16.4], [new THREE.ConeGeometry(2.2, 2.4, 10), mat.gildedBrass, 18.2]].forEach(([g, m, y]) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = true; lh.add(o); });
  const cot = new THREE.Group(); cot.position.set(-92, sampleIslandElevation(-92, 84, seed).height - 0.3, 84); cot.rotation.y = 0.55;
  const cw = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.2, 5.2), mat.sandstone); cw.position.y = 2.1; cw.castShadow = true;
  const cr = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.2, 4), mat.heroScarf); cr.position.y = 5.6; cr.rotation.y = 0.7854; cr.castShadow = true;
  cot.add(cw, cr); root.add(dock, lh, cot);
  const tc = 62, tI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.48, 3.2, 6), mat.woodBeam, tc), lI = new THREE.InstancedMesh(new THREE.ConeGeometry(2.15, 4.4, 7), mat.foliage, tc), uI = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 4, 7), mat.foliage, tc), d = new THREE.Object3D();
  let n = 0;
  for (let tr = 0; tr < 240 && n < tc; tr += 1) {
    const cx = tr < 180 ? -92 : 0, cz = tr < 180 ? 72 : 0, rd = tr < 180 ? 46 : 30, x = cx + (rng() - 0.5) * rd * 2, z = cz + (rng() - 0.5) * rd * 2;
    if (Math.hypot(x + 98, z - 76) < 11 || Math.hypot(x + 66, z - 48) < 11 || Math.hypot(x + 94, z - 54) < 9 || Math.hypot(x, z) < 22) continue;
    const h = sampleIslandElevation(x, z, seed).height; if (h < 11.5) continue;
    const s = 0.78 + rng() * 0.72, ry = rng() * 6.283;
    d.position.set(x, h + 1.4 * s, z); d.rotation.set(0, ry, 0); d.scale.setScalar(s); d.updateMatrix(); tI.setMatrixAt(n, d.matrix);
    d.position.set(x, h + 3.6 * s, z); d.updateMatrix(); lI.setMatrixAt(n, d.matrix);
    d.position.set(x, h + 6.0 * s, z); d.rotation.set(0, ry + 0.4, 0); d.updateMatrix(); uI.setMatrixAt(n, d.matrix); n += 1;
  }
  tI.count = lI.count = uI.count = n; lI.castShadow = uI.castShadow = true; root.add(tI, lI, uI);
  const rI = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 0), mat.sandstone, 42); let rk = 0;
  for (let tr = 0; tr < 150 && rk < 42; tr += 1) {
    const x = -92 + (rng() - 0.5) * 90, z = 72 + (rng() - 0.5) * 90, h = sampleIslandElevation(x, z, seed).height; if (h < 3) continue;
    d.position.set(x, h + 0.4, z); d.rotation.set(rng() * 3, rng() * 3, rng() * 3); d.scale.set(0.7 + rng() * 1.2, 0.5 + rng() * 0.85, 0.7 + rng() * 1.1); d.updateMatrix(); rI.setMatrixAt(rk, d.matrix); rk += 1;
  }
  rI.count = rk; root.add(rI);
  const gI = new THREE.InstancedMesh(new THREE.BoxGeometry(1.9, 0.09, 0.42), mat.windmillSail, 18);
  const gulls = Array.from({ length: 18 }, (_, i) => ({ cx: i % 3 === 0 ? -55 : i % 3 === 1 ? -10 : 48, cz: i % 3 === 0 ? 35 : i % 3 === 1 ? -20 : 38, r: 26 + (i % 5) * 11, y: 36 + (i % 4) * 7, sp: 0.24 + (i % 3) * 0.08, ph: i * 1.3 }));
  root.add(gI);
  return {
    root,
    update(e) {
      hubs.forEach((h) => { h.hub.rotation.z = -e * h.sp; });
      gulls.forEach((g, i) => { const a = e * g.sp + g.ph; d.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(e * 2.2 + g.ph) * 1.4, g.cz + Math.sin(a) * g.r); d.rotation.set(0, -a, Math.sin(e * 6.5 + g.ph) * 0.22); d.scale.setScalar(1); d.updateMatrix(); gI.setMatrixAt(i, d.matrix); });
      gI.instanceMatrix.needsUpdate = true;
    },
  };
}
