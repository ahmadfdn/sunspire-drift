// Custom sunlit azure sky dome, golden solar disc, directional PCFSoft shadows, atmospheric fog, and puffy cumulus clouds.

import * as THREE from 'three';
import { PALETTE } from '../core/config.js';
import { createSeededRandom } from '../core/random.js';

export function createSkyAndLighting(scene, seed = 42) {
  const rng = createSeededRandom(seed + 404);
  scene.fog = new THREE.FogExp2(PALETTE.fogColor, 0.00175);

  // Sun placed in the upper-east-northeast sky for warm golden rim, with front-quarter key fill for vivid cliffs
  const skyUniforms = {
    uZenith: { value: new THREE.Color(PALETTE.skyZenith) },
    uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
    uSunColor: { value: new THREE.Color(PALETTE.sunGold) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uZenith, uHorizon, uSunColor, uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir + vec3(1e-5));
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(max(0.0001, h), 0.55));
        float sunAmt = max(0.0, dot(d, uSunDir));
        col += uSunColor * pow(max(0.0001, sunAmt), 48.0) * 1.1;
        col += vec3(1.0, 0.88, 0.64) * pow(max(0.0001, sunAmt), 5.0) * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(760, 24, 16), skyMat);
  skyDome.name = 'sunlitSkyDome';
  scene.add(skyDome);

  // Bright sunlit Mediterranean lighting stack: warm golden key from SW-top so cliffs & Sunspire gleam!
  const hemi = new THREE.HemisphereLight(0xb5ebff, 0xd8a862, 1.05);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xfff2cc, 2.35);
  sunLight.position.set(-105, 165, 125);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 480;
  const sCam = 190;
  sunLight.shadow.camera.left = -sCam;
  sunLight.shadow.camera.right = sCam;
  sunLight.shadow.camera.top = sCam;
  sunLight.shadow.camera.bottom = -sCam;
  sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x8ae4ff, 0.85);
  rimLight.position.set(130, 95, -140);
  scene.add(rimLight);

  // Sculpted puffy cumulus cloud clusters high around the sunlit horizon (3 overlapping puffs per cloud)
  const clusterCount = 26;
  const puffCount = clusterCount * 3;
  const cloudGeo = new THREE.IcosahedronGeometry(7.2, 2);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff5ff,
    emissiveIntensity: 0.35,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  });
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, puffCount);
  const cloudSeeds = [];
  const dummy = new THREE.Object3D();

  for (let c = 0; c < clusterCount; c += 1) {
    const ring = 225 + rng() * 175;
    const angle = (c / clusterCount) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const baseX = Math.cos(angle) * ring;
    const baseY = 78 + rng() * 58;
    const baseZ = Math.sin(angle) * ring;
    const speed = 0.5 + rng() * 0.8;
    const phase = rng() * Math.PI * 2;
    const offsets = [
      { ox: 0, oy: 2.2, oz: 0, sx: 2.1, sy: 1.35, sz: 1.7 },
      { ox: -10.5, oy: -0.6, oz: 2.4, sx: 1.55, sy: 1.0, sz: 1.45 },
      { ox: 11.2, oy: -0.9, oz: -1.8, sx: 1.65, sy: 1.05, sz: 1.4 },
    ];
    for (let k = 0; k < 3; k += 1) {
      const o = offsets[k];
      const idx = c * 3 + k;
      cloudSeeds.push({
        x: baseX + o.ox,
        y: baseY + o.oy,
        z: baseZ + o.oz,
        sx: o.sx,
        sy: o.sy,
        sz: o.sz,
        speed,
        phase,
      });
      dummy.position.set(baseX + o.ox, baseY + o.oy, baseZ + o.oz);
      dummy.scale.set(o.sx, o.sy, o.sz);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(idx, dummy.matrix);
    }
  }
  cloudInst.name = 'archipelagoClouds';
  scene.add(cloudInst);

  function update(_dt, elapsed) {
    for (let i = 0; i < cloudSeeds.length; i += 1) {
      const c = cloudSeeds[i];
      const drift = Math.sin(elapsed * 0.03 * c.speed + c.phase) * 14;
      dummy.position.set(c.x + drift, c.y + Math.cos(elapsed * 0.09 + c.phase) * 1.1, c.z);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.rotation.set(0, c.phase, 0);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
  }

  return { sunLight, skyDome, cloudInst, update };
}
