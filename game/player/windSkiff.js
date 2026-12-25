// Rideable Solar Wind-Skiff: sculpted twin-hull hover skiff with wind-sail & soft animated water-ripple aura.
import * as THREE from 'three';
export function createWindSkiff(scene, mat) {
  const root = new THREE.Group(); root.name = 'solarWindSkiff'; scene.add(root);
  const hullGeo = new THREE.BoxGeometry(0.68, 0.52, 5.2), prowGeo = new THREE.ConeGeometry(0.42, 1.55, 6); prowGeo.rotateX(-Math.PI / 2);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(hullGeo, mat.woodBeam); h.position.set(s * 1.12, 0.38, 0); h.castShadow = true;
    const p = new THREE.Mesh(prowGeo, mat.gildedBrass); p.position.set(s * 1.12, 0.4, -3.25); root.add(h, p);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.26, 3.8), mat.templeStone); deck.position.set(0, 0.62, 0.15); deck.castShadow = deck.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.4), mat.gildedBrass); trim.position.set(0, 0.78, -1.65);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.9, 8), mat.gildedBrass); mast.position.set(0, 2.95, -0.7); mast.rotation.x = 0.14;
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(2.3, 1.8, 0.15, 4.3); sh.lineTo(-0.25, 0.15); sh.closePath();
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat.windmillSail); sail.position.set(0.04, 1.0, -0.5); sail.rotation.y = Math.PI / 2; sail.castShadow = true;
  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 2.2), mat.heroScarf); pennant.position.set(0, 5.2, 0.45);
  const rU = { uT: { value: 0 }, uS: { value: 0 } };
  const ripple = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 8.8), new THREE.ShaderMaterial({
    uniforms: rU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform float uT,uS;varying vec2 vUv;void main(){vec2 p=(vUv-0.5)*2.0;p.x*=1.15;float r=length(p);float r1=exp(-pow((r-fract(uT*0.55)*0.85)*11.0,2.0));float r2=exp(-pow((r-fract(uT*0.55+0.5)*0.85)*11.0,2.0));float se=(1.0-smoothstep(0.52,0.96,r))*smoothstep(0.18,0.36,r);gl_FragColor=vec4(0.86,0.99,1.0,clamp((r1+r2)*se*(0.34-min(0.14,uS*0.004)),0.0,0.42));}`,
  }));
  ripple.rotation.x = -Math.PI / 2; ripple.position.set(0, -0.2, 0.2);
  const wakeL = new THREE.Object3D(); wakeL.position.set(-1.25, -0.18, 2.3);
  const wakeR = new THREE.Object3D(); wakeR.position.set(1.25, -0.18, 2.3);
  root.add(deck, trim, mast, sail, pennant, ripple, wakeL, wakeR);
  const tmpL = new THREE.Vector3(), tmpR = new THREE.Vector3();
  return {
    root,
    update(_dt, st) {
      const s = st.skiff; root.position.set(s.x, s.y + Math.sin(st.elapsed * 3.1) * 0.14, s.z); root.rotation.y = s.yaw;
      root.rotation.z = s.occupied ? -st.player.bank * 0.45 : Math.sin(st.elapsed * 1.9) * 0.04;
      sail.rotation.y = Math.PI / 2 + Math.sin(st.elapsed * 3.8) * 0.09; pennant.rotation.y = Math.sin(st.elapsed * 6.0) * 0.22;
      rU.uT.value = st.elapsed; rU.uS.value = Math.abs(s.speed);
    },
    getWakePoints() { wakeL.getWorldPosition(tmpL); wakeR.getWorldPosition(tmpR); return { left: tmpL, right: tmpR }; },
  };
}
