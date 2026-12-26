// 12 Named Discoverable Landmarks + on-foot sandstone roads, lantern posts, anchored arches & temple braziers.
import * as THREE from 'three';
import { sampleIslandElevation } from './terrain.js';

const LANDMARK_ROWS = [
  ['lm-windmill-village', 'Windmill Village', 'windmill', -94, 54, 24],
  ['lm-harbor-lighthouse', 'Harbor Lighthouse', 'windmill', -78, 82, 22],
  ['lm-cliff-arch', 'Cliffside Wind Arch', 'windmill', -79, 62, 20],
  ['lm-windmill-anchor', 'Windmill Anchor Plaza', 'windmill', -66, 48, 22],
  ['lm-sunspire-gate', 'Sunspire Causeway Gate', 'sunspire', -24, 18, 24],
  ['lm-sunspire-summit', 'Astrolabe Summit', 'sunspire', 0, 0, 22],
  ['lm-prism-arch', 'Prism Crystal Gate', 'glass', -94, -64, 24],
  ['lm-glass-sanctum', 'Glass Forest Sanctum', 'glass', -102, -84, 26],
  ['lm-solar-altar', 'Solar Step Pyramid', 'temple', 96, 74, 28],
  ['lm-obelisk-gate', 'Temple Obelisk Gate', 'temple', 76, 66, 22],
  ['lm-storm-monolith', 'Storm Spire Monolith', 'storm', 108, -76, 28],
  ['lm-tempest-ridge', 'Tempest Anchor Ridge', 'storm', 86, -54, 24],
];

export const NAMED_LANDMARKS = Object.freeze(
  LANDMARK_ROWS.map(([id, name, biomeId, x, z, radius]) => ({ id, name, biomeId, x, z, radius })),
);

export function createRoadsAndLandmarks(scene, mats, seed = 42) {
  const root = new THREE.Group();
  root.name = 'roadsAndLandmarks';
  scene.add(root);

  const trailPts = [[-98, 76], [-93, 68], [-88, 61], [-82, 57], [-74, 53], [-68, 50], [-84, 72], [-74, 74], [-68, 70]];
  const slabInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.35, 3.4), mats.templeStone, trailPts.length * 3);
  const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 6), mats.woodBeam, trailPts.length);
  const lampInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.38, 0), mats.beaconLit, trailPts.length);
  const dummy = new THREE.Object3D();

  let slabIdx = 0;
  for (let i = 0; i < trailPts.length; i += 1) {
    const [tx, tz] = trailPts[i];
    const [nx, nz] = trailPts[Math.min(trailPts.length - 1, i + 1)];
    const ang = Math.atan2(nx - tx, nz - tz);
    for (let k = -1; k <= 1; k += 1) {
      const px = tx + Math.sin(ang) * k * 2.5;
      const pz = tz + Math.cos(ang) * k * 2.5;
      dummy.position.set(px, sampleIslandElevation(px, pz, seed).height + 0.12, pz);
      dummy.rotation.set(0, ang, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      slabInst.setMatrixAt(slabIdx++, dummy.matrix);
    }
    const lx = tx + Math.cos(ang) * 2.4; const lz = tz - Math.sin(ang) * 2.4;
    const lh = sampleIslandElevation(lx, lz, seed).height;
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(lx, lh + 1.8, lz); dummy.updateMatrix(); postInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, lh + 3.7, lz); dummy.updateMatrix(); lampInst.setMatrixAt(i, dummy.matrix);
  }
  slabInst.receiveShadow = true;
  root.add(slabInst, postInst, lampInst);

  function buildStoneArch(x, z, yaw, span, height, pillarMat, capMat) {
    const g = new THREE.Group();
    g.position.set(x, sampleIslandElevation(x, z, seed).height - 0.3, z);
    g.rotation.y = yaw;
    const ph = height + 8;
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, ph, 2.0), pillarMat);
      p.position.set(s * span * 0.5, height - ph * 0.5, 0); p.castShadow = true; g.add(p);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(span + 3.0, 1.8, 2.4), capMat);
    lintel.position.y = height + 0.6; lintel.castShadow = true;
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), mats.beaconLit);
    crest.position.y = height + 2.4;
    g.add(lintel, crest);
    root.add(g);
    return crest;
  }

  const crests = [
    buildStoneArch(-79, 62, -0.68, 7.6, 8.2, mats.sandstone, mats.templeStone),
    buildStoneArch(-24, 18, -0.78, 9.2, 10.5, mats.templeStone, mats.gildedBrass),
    buildStoneArch(-94, -64, 0.55, 8.4, 9.6, mats.glassCrystal, mats.gildedBrass),
  ];

  const bowlGeo = new THREE.CylinderGeometry(1.5, 0.9, 1.8, 8);
  const flameGeo = new THREE.ConeGeometry(1.1, 2.8, 6);
  const flames = [[86, 66], [104, 64], [86, 84], [104, 84]].map(([bx, bz]) => {
    const h = sampleIslandElevation(bx, bz, seed).height;
    const bowl = new THREE.Mesh(bowlGeo, mats.gildedBrass); bowl.position.set(bx, h + 1.0, bz);
    const flame = new THREE.Mesh(flameGeo, mats.beaconLit); flame.position.set(bx, h + 3.0, bz);
    root.add(bowl, flame);
    return flame;
  });

  function update(elapsed) {
    for (let i = 0; i < crests.length; i += 1) crests[i].rotation.y = elapsed * 1.3 + i;
    for (let i = 0; i < flames.length; i += 1) flames[i].scale.set(1 + Math.sin(elapsed * 7 + i) * 0.12, 1 + Math.cos(elapsed * 9 + i) * 0.18, 1);
  }

  return { root, update };
}
