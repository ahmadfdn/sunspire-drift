// Colossal central Sunspire Tower landmark: stepped pedestal, spiraling buttresses, gilded rings, and astrolabe crown.
import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/config.js';

export function createSunspireTower(scene, materials) {
  const root = new THREE.Group(); root.name = 'sunspireTower'; scene.add(root);

  const add = (geo, mat, y, shadow = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.y = y;
    if (shadow) { m.castShadow = true; m.receiveShadow = true; }
    root.add(m); return m;
  };
  add(new THREE.CylinderGeometry(20, 24, 6, 12), materials.sandstone, 14);
  add(new THREE.CylinderGeometry(14.5, 18.5, 10, 12), materials.templeStone, 21);
  add(new THREE.CylinderGeometry(6.8, 12.2, 48, 12), materials.templeStone, 49);
  add(new THREE.CylinderGeometry(18.2, 16.5, 2.4, 16), materials.sandstone, 43.2);
  add(new THREE.CylinderGeometry(3.4, 4.2, 58, 10), materials.glassCrystal, 48, false);
  add(new THREE.CylinderGeometry(WORLD_CONFIG.summitRadius + 1.2, 9.6, 3.2, 16), materials.templeStone, WORLD_CONFIG.summitHeight - 1.6);

  const rampInst = new THREE.InstancedMesh(new THREE.BoxGeometry(5.5, 1.4, 4.4), materials.sandstone, 34);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 34; i += 1) {
    const t = i / 33, ang = -Math.PI + t * Math.PI * 2;
    dummy.position.set(Math.cos(ang) * 16.8, 15.0 + t * 29.0, Math.sin(ang) * 16.8);
    dummy.rotation.set(0, -ang, 0); dummy.updateMatrix();
    rampInst.setMatrixAt(i, dummy.matrix);
  }
  rampInst.castShadow = rampInst.receiveShadow = true; root.add(rampInst);

  const finGeo = new THREE.BoxGeometry(2.8, 52, 6.2);
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, materials.sandstone);
    fin.position.set(Math.cos(ang) * 11.2, 45, Math.sin(ang) * 11.2);
    fin.rotation.set(0, -ang, 0.08); fin.castShadow = true; root.add(fin);
  }

  const rim = new THREE.Mesh(new THREE.TorusGeometry(WORLD_CONFIG.summitRadius + 0.6, 0.75, 8, 24), materials.gildedBrass);
  rim.rotation.x = Math.PI / 2; rim.position.y = WORLD_CONFIG.summitHeight + 0.2; root.add(rim);

  const astrolabe = new THREE.Group(); astrolabe.position.y = WORLD_CONFIG.summitHeight + 11.5; root.add(astrolabe);
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.68, 10, 32), materials.gildedBrass);
  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.55, 10, 28), materials.gildedBrass); ringMid.rotation.x = Math.PI / 3;
  const sunOrb = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 1), materials.beaconLit);
  astrolabe.add(ringOuter, ringMid, sunOrb);
  add(new THREE.ConeGeometry(1.1, 18, 6), materials.gildedBrass, WORLD_CONFIG.summitHeight + 25, false);

  function update(elapsed, litCount) {
    const spd = 0.45 + litCount * 0.28;
    ringOuter.rotation.y = elapsed * spd; ringOuter.rotation.x = Math.sin(elapsed * 0.5) * 0.25;
    ringMid.rotation.z = -elapsed * spd * 1.3; ringMid.rotation.y = elapsed * 0.35;
    sunOrb.rotation.y = elapsed * 0.9; sunOrb.scale.setScalar(1 + 0.08 * Math.sin(elapsed * 2.6) + litCount * 0.06);
  }
  return { root, update };
}
