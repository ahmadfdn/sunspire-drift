// Volumetric golden Wind Anchor sky-pillars (soft Fresnel-faded inner core + feathered outer beam + ground shockwave).
import * as THREE from 'three';

function createVolumetricBeamMat(colorHex, edgePower, maxAlpha) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(colorHex) }, uEdge: { value: edgePower }, uAlpha: { value: maxAlpha } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: `
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime, uEdge, uAlpha; uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vN, vV;
      void main() {
        float radial = pow(max(0.0001, abs(dot(normalize(vN + vec3(1e-5)), normalize(vV + vec3(1e-5))))), uEdge);
        float vFade = smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));
        float streak = 0.86 + 0.14 * sin(vUv.y * 26.0 - uTime * 3.8 + vUv.x * 12.56);
        gl_FragColor = vec4(uColor, radial * vFade * streak * uAlpha);
      }
    `,
  });
}

export function createAnchorPillarsVfx(scene, _vfxAtlas, anchorsSystem) {
  const root = new THREE.Group(); root.name = 'anchorSkyPillars'; scene.add(root);
  const coreMat = createVolumetricBeamMat(0xfff6c4, 1.25, 0.92);
  const outerMat = createVolumetricBeamMat(0xffbe38, 2.0, 0.52);

  const pillars = new Map();
  const list = anchorsSystem.list();
  for (let i = 0; i < list.length; i += 1) {
    const a = list[i];
    const group = new THREE.Group();
    group.position.set(a.x, a.y, a.z); group.visible = false; root.add(group);

    const innerBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.75, 210, 18, 1, true), coreMat);
    innerBeam.position.y = 105;
    const outerSheath = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.4, 200, 20, 1, true), outerMat);
    outerSheath.position.y = 100;
    const shockRing = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 4.4, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    shockRing.rotation.x = -Math.PI / 2; shockRing.position.y = 1.6;
    group.add(innerBeam, outerSheath, shockRing);
    pillars.set(a.id, { group, innerBeam, outerSheath, shockRing, age: 0, active: false });
  }

  function activatePillar(anchorId) {
    const p = pillars.get(anchorId); if (!p) return;
    p.active = true; p.age = 0; p.group.visible = true;
  }

  function update(dt, elapsed) {
    coreMat.uniforms.uTime.value = elapsed;
    outerMat.uniforms.uTime.value = elapsed * 0.85;
    for (const p of pillars.values()) {
      if (!p.active) continue;
      p.age += dt;
      const grow = Math.min(1, p.age / 0.18);
      p.innerBeam.scale.set(1, grow, 1);
      const pulse = 1 + Math.sin(elapsed * 3.0) * 0.06;
      p.outerSheath.scale.set(pulse, grow, pulse);
      const shockT = Math.min(1, p.age / 1.1);
      p.shockRing.visible = shockT < 1;
      p.shockRing.scale.setScalar(1 + shockT * 8.5);
      p.shockRing.material.opacity = (1 - shockT) * 0.78;
    }
  }

  function resetVisuals() { for (const p of pillars.values()) { p.active = false; p.age = 0; p.group.visible = false; } }
  return { activatePillar, update, resetVisuals };
}
