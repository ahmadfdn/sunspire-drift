// Volumetric golden Wind Anchor sky-pillars (soft Fresnel-faded inner core + feathered outer beam + ground shockwave).
import * as THREE from 'three';
function mkBeamMat(hex, edge, alpha) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(hex) }, uE: { value: edge }, uA: { value: alpha } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uT,uE,uA;uniform vec3 uC;varying vec2 vUv;varying vec3 vN,vV;void main(){float r=pow(max(0.0001,abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),uE);float vf=smoothstep(0.0,0.04,vUv.y)*(1.0-smoothstep(0.80,1.0,vUv.y));float st=0.86+0.14*sin(vUv.y*26.0-uT*3.8+vUv.x*12.56);gl_FragColor=vec4(uC,r*vf*st*uA);}`,
  });
}
export function createAnchorPillarsVfx(scene, _vfx, anchors) {
  const root = new THREE.Group(); root.name = 'anchorSkyPillars'; scene.add(root);
  const coreM = mkBeamMat(0xfff6c4, 1.15, 0.96), outerM = mkBeamMat(0xffbe38, 1.85, 0.58), pillars = new Map();
  for (const a of anchors.list()) {
    const g = new THREE.Group(); g.position.set(a.x, a.y, a.z); g.visible = false; root.add(g);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.3, 240, 18, 1, true), coreM); inner.position.y = 120;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.6, 230, 20, 1, true), outerM); outer.position.y = 115;
    const shock = new THREE.Mesh(new THREE.RingGeometry(2.5, 4.4, 28), new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    shock.rotation.x = -Math.PI / 2; shock.position.y = 1.6; g.add(inner, outer, shock);
    pillars.set(a.id, { g, inner, outer, shock, age: 0, on: false });
  }
  return {
    activatePillar(id) { const p = pillars.get(id); if (p) { p.on = true; p.age = 0; p.g.visible = true; } },
    update(dt, e) {
      coreM.uniforms.uT.value = e; outerM.uniforms.uT.value = e * 0.85;
      for (const p of pillars.values()) {
        if (!p.on) continue; p.age += dt; const gr = Math.min(1, p.age / 0.18), pl = 1 + Math.sin(e * 3.0) * 0.06, st = Math.min(1, p.age / 1.1);
        p.inner.scale.set(1, gr, 1); p.outer.scale.set(pl, gr, pl);
        p.shock.visible = st < 1; p.shock.scale.setScalar(1 + st * 8.5); p.shock.material.opacity = (1 - st) * 0.78;
      }
    },
    resetVisuals() { for (const p of pillars.values()) { p.on = false; p.age = 0; p.g.visible = false; } },
  };
}
