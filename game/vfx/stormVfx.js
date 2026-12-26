// Swirling Storm Spire vortex ribbons (vertical + Fresnel fade), storm mist & curved atmospheric wind-shear arcs.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';

const VERT = `varying vec2 vUv;varying vec3 vN,vV;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;

const SHEAR_FRAG = `uniform float uTime,uAlpha;uniform vec3 uCol;varying vec2 vUv;varying vec3 vN,vV;
void main(){
  float al=smoothstep(0.0,0.22,vUv.x)*(1.0-smoothstep(0.78,1.0,vUv.x));
  float sf=pow(max(0.0001,abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),1.4);
  gl_FragColor=vec4(uCol,al*sf*(0.55+0.45*sin(vUv.x*16.0-uTime*7.0))*uAlpha);
}`;

const VORTEX_FRAG = `uniform float uTime;varying vec2 vUv;varying vec3 vN,vV;
void main(){
  float vf=smoothstep(0.0,0.32,vUv.y)*(1.0-smoothstep(0.68,1.0,vUv.y));
  float hf=pow(max(0.0001,abs(dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),1.7);
  float s1=smoothstep(0.15,0.85,sin(vUv.x*18.85+vUv.y*5.0-uTime*2.6)*0.5+0.5);
  float s2=smoothstep(0.25,0.9,sin(vUv.x*31.4-vUv.y*8.0+uTime*1.9)*0.5+0.5);
  gl_FragColor=vec4(mix(vec3(0.36,0.25,0.56),vec3(0.72,0.58,0.96),s2),vf*hf*(0.18+s1*0.26+s2*0.16));
}`;

function createShearRibbonMaterial(uTime, hex, alpha) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uCol: { value: new THREE.Color(hex) }, uAlpha: { value: alpha } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VERT, fragmentShader: SHEAR_FRAG,
  });
}

export function createStormVfx(scene, atlas, state, bus) {
  const storm = getBiomeById('storm');
  const root = new THREE.Group();
  root.name = 'stormSpireVfx';
  scene.add(root);

  const uTime = { value: 0 };
  const ribbonMat = new THREE.ShaderMaterial({ uniforms: { uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: VORTEX_FRAG });

  const bands = Array.from({ length: 6 }, (_, i) => {
    const r = 10 + i * 3.8;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r + 4.4, r, 9.5 + i * 1.2, 24, 1, true), ribbonMat);
    mesh.position.set(storm.cx, 38 + i * 6.2, storm.cz);
    root.add(mesh);
    return { mesh, spd: (0.75 + i * 0.18) * (i % 2 === 0 ? 1 : -1) };
  });

  const mistInst = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: atlas.softGlow, color: 0xb998ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
    32,
  );
  mistInst.frustumCulled = false;
  root.add(mistInst);
  const mist = Array.from({ length: 32 }, (_, i) => ({ rad: 9 + (i % 6) * 4.5, y: 34 + (i % 8) * 5.5, ph: i * 1.13, spd: 0.65 + (i % 4) * 0.22 }));
  const dummy = new THREE.Object3D();

  const shearMats = [[0xc8a4ff, 0.56], [0xff9b6a, 0.52], [0x9b82ff, 0.48]].map(([h, a]) => createShearRibbonMaterial(uTime, h, a));
  const shearArcs = shearMats.map((mat, idx) => {
    const pts = [];
    for (let k = 0; k <= 8; k += 1) {
      const t = k / 8; const ang = idx * 2.1 + t * 2.35; const rad = 15 + idx * 6.5 + Math.sin(t * Math.PI) * 5.5;
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, 40 + idx * 9 + Math.sin(t * Math.PI * 1.3) * 6.5 + t * 5.0, Math.sin(ang) * rad));
    }
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.58 + idx * 0.08, 6, false), mat);
    mesh.position.set(storm.cx, 0, storm.cz);
    root.add(mesh);
    return { mesh, spd: (0.95 + idx * 0.25) * (idx % 2 === 0 ? 1 : -1), boost: 0 };
  });

  function triggerShearBurst() { for (const a of shearArcs) a.boost = 0.55; }
  bus.on('stormHazard', triggerShearBurst);
  bus.on('thermalDepleted', triggerShearBurst);
  const vig = document.getElementById('storm-vignette');

  function update(dt, elapsed) {
    uTime.value = elapsed;
    const calmed = state.ignitedAnchors.has('anchor-storm');
    for (const b of bands) { b.mesh.visible = !calmed; b.mesh.rotation.y = elapsed * b.spd; }
    for (let i = 0; i < shearArcs.length; i += 1) {
      const a = shearArcs[i];
      a.mesh.visible = !calmed; a.mesh.rotation.y = elapsed * a.spd;
      if (a.boost > 0) a.boost = Math.max(0, a.boost - dt);
      shearMats[i].uniforms.uAlpha.value = (i === 1 ? 0.48 : 0.42) + a.boost * 0.4;
    }
    mistInst.visible = !calmed;
    if (!calmed) {
      for (let i = 0; i < mist.length; i += 1) {
        const m = mist[i]; const ang = elapsed * m.spd + m.ph;
        dummy.position.set(storm.cx + Math.cos(ang) * m.rad, m.y + Math.sin(elapsed * 1.8 + m.ph) * 2.0, storm.cz + Math.sin(ang) * m.rad);
        dummy.rotation.set(0, -ang, 0); dummy.scale.setScalar(0.75 + 0.45 * Math.sin(elapsed * 2.4 + m.ph));
        dummy.updateMatrix(); mistInst.setMatrixAt(i, dummy.matrix);
      }
      mistInst.instanceMatrix.needsUpdate = true;
    }
    if (vig) {
      const low = Math.max(0, 1 - state.thermal / THERMAL_CONFIG.lowWarningThreshold);
      vig.style.opacity = String(Number((state.phase === 'failed' ? 0.85 : Math.max(state.stormExposure * 0.55, low * 0.72)).toFixed(2)));
    }
  }

  return { update, strikeBolt: triggerShearBurst };
}
