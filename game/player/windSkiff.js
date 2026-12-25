// Rideable Solar Wind-Skiff: sculpted twin-hull hover skiff with bold wind-sail & soft animated water-ripple aura (no hard circle).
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

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0); sailShape.quadraticCurveTo(2.3, 1.8, 0.15, 4.3); sailShape.lineTo(-0.25, 0.15); sailShape.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), materials.windmillSail);
  sail.position.set(0.04, 1.0, -0.5); sail.rotation.y = Math.PI / 2; sail.castShadow = true;

  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 2.2), materials.heroScarf);
  pennant.position.set(0, 5.2, 0.45);

  // Soft shader-feathered water ripple rings replacing the hard static circle disk
  const rippleUniforms = { uTime: { value: 0 }, uSpeed: { value: 0 } };
  const rippleMat = new THREE.ShaderMaterial({
    uniforms: rippleUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTime, uSpeed; varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        p.x *= 1.15;
        float r = length(p);
        float ring1 = exp(-pow((r - fract(uTime * 0.55) * 0.85) * 11.0, 2.0));
        float ring2 = exp(-pow((r - fract(uTime * 0.55 + 0.5) * 0.85) * 11.0, 2.0));
        float softEdge = (1.0 - smoothstep(0.52, 0.96, r)) * smoothstep(0.18, 0.36, r);
        float a = (ring1 + ring2) * softEdge * (0.34 - min(0.14, uSpeed * 0.004));
        gl_FragColor = vec4(0.86, 0.99, 1.0, clamp(a, 0.0, 0.42));
      }
    `,
  });
  const ripplePlane = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 8.8), rippleMat);
  ripplePlane.rotation.x = -Math.PI / 2; ripplePlane.position.set(0, -0.2, 0.2);
  const wakeL = new THREE.Object3D(); wakeL.position.set(-1.25, -0.18, 2.3);
  const wakeR = new THREE.Object3D(); wakeR.position.set(1.25, -0.18, 2.3);
  root.add(leftHull, rightHull, leftProw, rightProw, deck, trimBar, mast, sail, pennant, ripplePlane, wakeL, wakeR);

  const tmpWL = new THREE.Vector3(), tmpWR = new THREE.Vector3();

  function update(_dt, state) {
    const s = state.skiff;
    root.position.set(s.x, s.y + Math.sin(state.elapsed * 3.1) * 0.14, s.z);
    root.rotation.y = s.yaw;
    root.rotation.z = s.occupied ? -state.player.bank * 0.45 : Math.sin(state.elapsed * 1.9) * 0.04;
    sail.rotation.y = Math.PI / 2 + Math.sin(state.elapsed * 3.8) * 0.09;
    pennant.rotation.y = Math.sin(state.elapsed * 6.0) * 0.22;
    rippleUniforms.uTime.value = state.elapsed;
    rippleUniforms.uSpeed.value = Math.abs(s.speed);
  }

  function getWakePoints() {
    wakeL.getWorldPosition(tmpWL); wakeR.getWorldPosition(tmpWR);
    return { left: tmpWL, right: tmpWR };
  }
  return { root, update, getWakePoints };
}
