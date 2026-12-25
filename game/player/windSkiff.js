// Rideable Solar Wind-Skiff vehicle: sculpted twin-hull hover skiff with bold crimson-gold wind-sail & cyan hover wake.
import * as THREE from 'three';

export function createWindSkiff(scene, materials) {
  const root = new THREE.Group(); root.name = 'solarWindSkiff'; scene.add(root);

  const hullGeo = new THREE.BoxGeometry(0.68, 0.52, 5.2);
  const leftHull = new THREE.Mesh(hullGeo, materials.woodBeam); leftHull.position.set(-1.12, 0.38, 0);
  const rightHull = new THREE.Mesh(hullGeo, materials.woodBeam); rightHull.position.set(1.12, 0.38, 0);
  leftHull.castShadow = rightHull.castShadow = true;

  const prowGeo = new THREE.ConeGeometry(0.42, 1.55, 6); prowGeo.rotateX(-Math.PI / 2);
  const leftProw = new THREE.Mesh(prowGeo, materials.gildedBrass); leftProw.position.set(-1.12, 0.4, -3.25);
  const rightProw = new THREE.Mesh(prowGeo, materials.gildedBrass); rightProw.position.set(1.12, 0.4, -3.25);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.26, 3.8), materials.templeStone);
  deck.position.set(0, 0.62, 0.15); deck.castShadow = deck.receiveShadow = true;
  const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.4), materials.gildedBrass); trimBar.position.set(0, 0.78, -1.65);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.9, 8), materials.gildedBrass);
  mast.position.set(0, 2.95, -0.7); mast.rotation.x = 0.14;

  // Sweeping cream-and-crimson curved wind-sail clearly legible at 256px thumbnail scale
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.quadraticCurveTo(2.3, 1.8, 0.15, 4.3); sailShape.lineTo(-0.25, 0.15); sailShape.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), materials.windmillSail);
  sail.position.set(0.04, 1.0, -0.5); sail.rotation.y = Math.PI / 2; sail.castShadow = true;

  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 2.2), materials.heroScarf);
  pennant.position.set(0, 5.2, 0.45);

  const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.95, 20), materials.windRing);
  glowRing.rotation.x = -Math.PI / 2; glowRing.position.set(0, 0.14, 0.1);

  const wakeL = new THREE.Object3D(); wakeL.position.set(-1.15, 0.22, 2.6);
  const wakeR = new THREE.Object3D(); wakeR.position.set(1.15, 0.22, 2.6);
  root.add(leftHull, rightHull, leftProw, rightProw, deck, trimBar, mast, sail, pennant, glowRing, wakeL, wakeR);

  const tmpWL = new THREE.Vector3(), tmpWR = new THREE.Vector3();

  function update(_dt, state) {
    const s = state.skiff;
    root.position.set(s.x, s.y + Math.sin(state.elapsed * 3.1) * 0.14, s.z);
    root.rotation.y = s.yaw;
    root.rotation.z = s.occupied ? -state.player.bank * 0.45 : Math.sin(state.elapsed * 1.9) * 0.04;
    sail.rotation.y = Math.PI / 2 + Math.sin(state.elapsed * 3.8) * 0.09;
    pennant.rotation.y = Math.sin(state.elapsed * 6.0) * 0.22;
    glowRing.scale.setScalar(0.95 + Math.min(0.45, Math.abs(s.speed) * 0.012));
  }

  function getWakePoints() {
    wakeL.getWorldPosition(tmpWL); wakeR.getWorldPosition(tmpWR);
    return { left: tmpWL, right: tmpWR };
  }
  return { root, update, getWakePoints };
}
