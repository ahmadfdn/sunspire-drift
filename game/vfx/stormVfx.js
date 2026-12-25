// Soft multi-layered swirling Storm Spire vortex ribbons (vertical + Fresnel fade), storm mist, and curved wind-shear arcs.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';
export function createStormVfx(scene, vfxAtlas, state, bus) {
  const stormBiome = getBiomeById('storm'), root = new THREE.Group(); root.name = 'stormSpireVfx'; scene.add(root);
  const vortexUniforms = { uTime: { value: 0 } };
  const ribbonMat = new THREE.ShaderMaterial({
    uniforms: vortexUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uTime;varying vec2 vUv;varying vec3 vN,vV;void main(){float vf=smoothstep(0.0,0.32,vUv.y)*(1.0-smoothstep(0.68,1.0,vUv.y));float hf=pow(max(0.0001,abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),1.7);float s1=smoothstep(0.15,0.85,sin(vUv.x*18.85+vUv.y*5.0-uTime*2.6)*0.5+0.5);float s2=smoothstep(0.25,0.9,sin(vUv.x*31.4-vUv.y*8.0+uTime*1.9)*0.5+0.5);gl_FragColor=vec4(mix(vec3(0.36,0.25,0.56),vec3(0.72,0.58,0.96),s2),vf*hf*(0.18+s1*0.26+s2*0.16));}`,
  });
  const bands = [];
  for (let i = 0; i < 6; i += 1) {
    const rBot = 10 + i * 3.8, band = new THREE.Mesh(new THREE.CylinderGeometry(rBot + 4.4, rBot, 9.5 + i * 1.2, 24, 1, true), ribbonMat);
    band.position.set(stormBiome.cx, 38 + i * 6.2, stormBiome.cz); root.add(band);
    bands.push({ mesh: band, spd: (0.75 + i * 0.18) * (i % 2 === 0 ? 1 : -1) });
  }
  const MIST_COUNT = 32, mistInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: vfxAtlas.softGlow, color: 0xb998ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }), MIST_COUNT);
  mistInst.frustumCulled = false; root.add(mistInst);
  const mistSeeds = Array.from({ length: MIST_COUNT }, (_, i) => ({ rad: 9 + (i % 6) * 4.5, y: 34 + (i % 8) * 5.5, ph: i * 1.13, spd: 0.65 + (i % 4) * 0.22 })), dummy = new THREE.Object3D();
  // Soft curved atmospheric wind-shear ribbons replacing thin 1px wireframe lines (smooth fade at 256px & 1280px)
  function mkShearMat(hex, alpha) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: vortexUniforms.uTime, uCol: { value: new THREE.Color(hex) }, uAlpha: { value: alpha } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float uTime,uAlpha;uniform vec3 uCol;varying vec2 vUv;varying vec3 vN,vV;void main(){float along=smoothstep(0.0,0.22,vUv.x)*(1.0-smoothstep(0.78,1.0,vUv.x));float soft=pow(max(0.0001,abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),1.4);float gust=0.55+0.45*sin(vUv.x*16.0-uTime*7.0);gl_FragColor=vec4(uCol,along*soft*gust*uAlpha);}`,
    });
  }
  const shearMats = [mkShearMat(0xc8a4ff, 0.56), mkShearMat(0xff9b6a, 0.52), mkShearMat(0x9b82ff, 0.48)];
  const shearArcs = [0, 1, 2].map((idx) => {
    const pts = [], r0 = 15 + idx * 6.5, y0 = 40 + idx * 9, a0 = idx * 2.1;
    for (let k = 0; k <= 8; k += 1) {
      const t = k / 8, ang = a0 + t * 2.35, rad = r0 + Math.sin(t * Math.PI) * 5.5;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, y0 + Math.sin(t * Math.PI * 1.3) * 6.5 + t * 5.0, Math.sin(ang) * rad));
    }
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.58 + idx * 0.08, 6, false), shearMats[idx]);
    mesh.position.set(stormBiome.cx, 0, stormBiome.cz); root.add(mesh);
    return { mesh, spd: (0.95 + idx * 0.25) * (idx % 2 === 0 ? 1 : -1), boost: 0 };
  });
  function triggerShear() { for (const a of shearArcs) a.boost = 0.55; }
  bus.on('stormHazard', triggerShear); bus.on('thermalDepleted', triggerShear);
  const vignetteEl = document.getElementById('storm-vignette');
  function update(dt, elapsed) {
    vortexUniforms.uTime.value = elapsed; const calmed = state.ignitedAnchors.has('anchor-storm');
    for (const b of bands) { b.mesh.visible = !calmed; b.mesh.rotation.y = elapsed * b.spd; }
    for (let i = 0; i < shearArcs.length; i += 1) {
      const a = shearArcs[i]; a.mesh.visible = !calmed; a.mesh.rotation.y = elapsed * a.spd;
      if (a.boost > 0) a.boost = Math.max(0, a.boost - dt);
      shearMats[i].uniforms.uAlpha.value = (i === 1 ? 0.48 : 0.42) + a.boost * 0.4;
    }
    mistInst.visible = !calmed;
    if (!calmed) {
      for (let i = 0; i < MIST_COUNT; i += 1) {
        const m = mistSeeds[i], a = elapsed * m.spd + m.ph;
        dummy.position.set(stormBiome.cx + Math.cos(a) * m.rad, m.y + Math.sin(elapsed * 1.8 + m.ph) * 2.0, stormBiome.cz + Math.sin(a) * m.rad);
        dummy.rotation.set(0, -a, 0); dummy.scale.setScalar(0.75 + 0.45 * Math.sin(elapsed * 2.4 + m.ph));
        dummy.updateMatrix(); mistInst.setMatrixAt(i, dummy.matrix);
      }
      mistInst.instanceMatrix.needsUpdate = true;
    }
    if (vignetteEl) { const low = Math.max(0, 1 - state.thermal / THERMAL_CONFIG.lowWarningThreshold); vignetteEl.style.opacity = String(Number((state.phase === 'failed' ? 0.85 : Math.max(state.stormExposure * 0.55, low * 0.72)).toFixed(2))); }
  }
  return { update, strikeBolt: triggerShear };
}
