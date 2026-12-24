// Rideable Solar Wind-Skiff vehicle: sculpted twin-hull hover skiff with amber sail for rapid land & sea crossing.

import * as THREE from 'three';

export function createWindSkiff(scene, materials) {
  const root = new THREE.Group();
  root.name = 'solarWindSkiff';
  scene.add(root);

  // Twin cedar-and-brass pontoons
  const hullGeo = new THREE.BoxGeometry(0.56, 0.42, 4.4);
  const leftHull = new THREE.Mesh(hullGeo, materials.woodBeam);
  leftHull.position.set(-0.92, 0.35, 0);
  const rightHull = new THREE.Mesh(hullGeo, materials.woodBeam);
  rightHull.position.set(0.92, 0.35, 0);
  leftHull.castShadow = rightHull.castShadow = true;
  root.add(leftHull, rightHull);

  // Tapered prow cones facing -Z
  const prowGeo = new THREE.ConeGeometry(0.36, 1.25, 6);
  prowGeo.rotateX(-Math.PI / 2);
  const leftProw = new THREE.Mesh(prowGeo, materials.gildedBrass);
  leftProw.position.set(-0.92, 0.35, -2.75);
  const rightProw = new THREE.Mesh(prowGeo, materials.gildedBrass);
  rightProw.position.set(0.92, 0.35, -2.75);
  root.add(leftProw, rightProw);

  // Central carved deck platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 3.3), materials.sandstone);
  deck.position.set(0, 0.56, 0.15);
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // Curved amber wind-sail & brass mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8), materials.gildedBrass);
  mast.position.set(0, 2.6, -0.5);
  mast.rotation.x = 0.12;
  root.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.quadraticCurveTo(1.7, 1.4, 0.1, 3.6);
  sailShape.lineTo(-0.2, 0.1);
  sailShape.closePath();
  const sailGeo = new THREE.ShapeGeometry(sailShape);
  const sail = new THREE.Mesh(sailGeo, materials.windmillSail);
  sail.position.set(0, 0.9, -0.35);
  sail.rotation.y = Math.PI / 2;
  sail.castShadow = true;
  root.add(sail);

  // Glowing turquoise repulsor under-glow
  const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.45, 16), materials.windRing);
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(0, 0.12, 0.1);
  root.add(glowRing);

  function update(_dt, state) {
    const s = state.skiff;
    const bob = Math.sin(state.elapsed * 3.1) * 0.14;
    root.position.set(s.x, s.y + bob, s.z);
    root.rotation.y = s.yaw;
    root.rotation.z = s.occupied ? -state.player.bank * 0.45 : Math.sin(state.elapsed * 1.9) * 0.04;
    sail.rotation.y = Math.PI / 2 + Math.sin(state.elapsed * 3.8) * 0.08;
    glowRing.scale.setScalar(0.95 + Math.min(0.45, Math.abs(s.speed) * 0.012));
  }

  return { root, update };
}
