// 12 Named Discoverable Landmarks + on-foot sandstone roads, lantern posts, anchored arches & temple braziers.
import * as THREE from 'three';
import { sampleIslandElevation } from './terrain.js';
export const NAMED_LANDMARKS = Object.freeze([
  { id: 'lm-windmill-village', name: 'Windmill Village', biomeId: 'windmill', x: -94, z: 54, radius: 24 },
  { id: 'lm-harbor-lighthouse', name: 'Harbor Lighthouse', biomeId: 'windmill', x: -78, z: 82, radius: 22 },
  { id: 'lm-cliff-arch', name: 'Cliffside Wind Arch', biomeId: 'windmill', x: -79, z: 62, radius: 20 },
  { id: 'lm-windmill-anchor', name: 'Windmill Anchor Plaza', biomeId: 'windmill', x: -66, z: 48, radius: 22 },
  { id: 'lm-sunspire-gate', name: 'Sunspire Causeway Gate', biomeId: 'sunspire', x: -24, z: 18, radius: 24 },
  { id: 'lm-sunspire-summit', name: 'Astrolabe Summit', biomeId: 'sunspire', x: 0, z: 0, radius: 22 },
  { id: 'lm-prism-arch', name: 'Prism Crystal Gate', biomeId: 'glass', x: -94, z: -64, radius: 24 },
  { id: 'lm-glass-sanctum', name: 'Glass Forest Sanctum', biomeId: 'glass', x: -102, z: -84, radius: 26 },
  { id: 'lm-solar-altar', name: 'Solar Step Pyramid', biomeId: 'temple', x: 96, z: 74, radius: 28 },
  { id: 'lm-obelisk-gate', name: 'Temple Obelisk Gate', biomeId: 'temple', x: 76, z: 66, radius: 22 },
  { id: 'lm-storm-monolith', name: 'Storm Spire Monolith', biomeId: 'storm', x: 108, z: -76, radius: 28 },
  { id: 'lm-tempest-ridge', name: 'Tempest Anchor Ridge', biomeId: 'storm', x: 86, z: -54, radius: 24 },
]);
export function createRoadsAndLandmarks(scene, mat, seed = 42) {
  const root = new THREE.Group(); root.name = 'roadsAndLandmarks'; scene.add(root);
  const pts = [[-98, 76], [-93, 68], [-88, 61], [-82, 57], [-74, 53], [-68, 50], [-84, 72], [-74, 74], [-68, 70]];
  const slab = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.35, 3.4), mat.templeStone, pts.length * 3);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 6), mat.woodBeam, pts.length);
  const lamp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.38, 0), mat.beaconLit, pts.length);
  const d = new THREE.Object3D(); let si = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const [tx, tz] = pts[i], nxt = pts[Math.min(pts.length - 1, i + 1)], ang = Math.atan2(nxt[0] - tx, nxt[1] - tz);
    for (let k = -1; k <= 1; k += 1) {
      const px = tx + Math.sin(ang) * k * 2.5, pz = tz + Math.cos(ang) * k * 2.5;
      d.position.set(px, sampleIslandElevation(px, pz, seed).height + 0.12, pz); d.rotation.set(0, ang, 0); d.scale.setScalar(1); d.updateMatrix();
      slab.setMatrixAt(si, d.matrix); si += 1;
    }
    const lx = tx + Math.cos(ang) * 2.4, lz = tz - Math.sin(ang) * 2.4, lh = sampleIslandElevation(lx, lz, seed).height;
    d.position.set(lx, lh + 1.8, lz); d.rotation.set(0, 0, 0); d.updateMatrix(); post.setMatrixAt(i, d.matrix);
    d.position.set(lx, lh + 3.7, lz); d.updateMatrix(); lamp.setMatrixAt(i, d.matrix);
  }
  slab.receiveShadow = true; root.add(slab, post, lamp);
  function addArch(x, z, yaw, span, h, pMat, cMat) {
    const g = new THREE.Group(); g.position.set(x, sampleIslandElevation(x, z, seed).height - 0.3, z); g.rotation.y = yaw;
    const pH = h + 8; // deep footing anchors pillars solidly into steep slopes
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, pH, 2.0), pMat); p.position.set(s * span * 0.5, h - pH * 0.5, 0); p.castShadow = true; g.add(p);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(span + 3.0, 1.8, 2.4), cMat); top.position.y = h + 0.6; top.castShadow = true;
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), mat.beaconLit); cr.position.y = h + 2.4;
    g.add(top, cr); root.add(g); return cr;
  }
  const crests = [addArch(-79, 62, -0.68, 7.6, 8.2, mat.sandstone, mat.templeStone), addArch(-24, 18, -0.78, 9.2, 10.5, mat.templeStone, mat.gildedBrass), addArch(-94, -64, 0.55, 8.4, 9.6, mat.glassCrystal, mat.gildedBrass)];
  const flames = [[86, 66], [104, 64], [86, 84], [104, 84]].map(([bx, bz]) => {
    const h = sampleIslandElevation(bx, bz, seed).height;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.9, 1.8, 8), mat.gildedBrass); b.position.set(bx, h + 1.0, bz);
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 6), mat.beaconLit); f.position.set(bx, h + 3.0, bz);
    root.add(b, f); return f;
  });
  return { root, update(e) { crests.forEach((c, i) => { c.rotation.y = e * 1.3 + i; }); flames.forEach((f, i) => f.scale.set(1 + Math.sin(e * 7 + i) * 0.12, 1 + Math.cos(e * 9 + i) * 0.18, 1)); } };
}
