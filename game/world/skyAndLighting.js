// Sunlit azure sky dome, golden solar disc, directional PCFSoft shadows, fog, and puffy cumulus cloud clusters.
import * as THREE from 'three';
import { PALETTE } from '../core/config.js';
import { createSeededRandom } from '../core/random.js';

export function createSkyAndLighting(scene, seed = 42) {
  const rng = createSeededRandom(seed + 404);
  scene.fog = new THREE.FogExp2(PALETTE.fogColor, 0.00175);

  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(PALETTE.skyZenith) }, uHorizon: { value: new THREE.Color(PALETTE.skyHorizon) },
      uSunColor: { value: new THREE.Color(PALETTE.sunGold) }, uSunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
    },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uZenith,uHorizon,uSunColor,uSunDir; varying vec3 vDir; void main(){ vec3 d=normalize(vDir+vec3(1e-5)); vec3 col=mix(uHorizon,uZenith,pow(max(0.0001,clamp(d.y,0.0,1.0)),0.55)); float s=max(0.0,dot(d,uSunDir)); col+=uSunColor*pow(max(0.0001,s),48.0)*1.1+vec3(1.0,0.88,0.64)*pow(max(0.0001,s),5.0)*0.28; gl_FragColor=vec4(col,1.0); }`,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(760, 24, 16), skyMat); skyDome.name = 'sunlitSkyDome'; scene.add(skyDome);

  scene.add(new THREE.HemisphereLight(0xb5ebff, 0xd8a862, 1.05));
  const sunLight = new THREE.DirectionalLight(0xfff2cc, 2.35);
  sunLight.position.set(-105, 165, 125); sunLight.castShadow = true; sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 20; sunLight.shadow.camera.far = 480;
  sunLight.shadow.camera.left = sunLight.shadow.camera.bottom = -190;
  sunLight.shadow.camera.right = sunLight.shadow.camera.top = 190; sunLight.shadow.bias = -0.0006;
  scene.add(sunLight);
  const rimLight = new THREE.DirectionalLight(0x8ae4ff, 0.85); rimLight.position.set(130, 95, -140); scene.add(rimLight);

  const clusterCount = 26, cloudInst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(7.2, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff5ff, emissiveIntensity: 0.35, roughness: 0.92, transparent: true, opacity: 0.92 }), clusterCount * 3);
  const seeds = [], dummy = new THREE.Object3D();
  const offs = [[0, 2.2, 0, 2.1, 1.35, 1.7], [-10.5, -0.6, 2.4, 1.55, 1.0, 1.45], [11.2, -0.9, -1.8, 1.65, 1.05, 1.4]];
  for (let c = 0; c < clusterCount; c += 1) {
    const ring = 225 + rng() * 175, ang = (c / clusterCount) * 6.283 + (rng() - 0.5) * 0.22;
    const bx = Math.cos(ang) * ring, by = 78 + rng() * 58, bz = Math.sin(ang) * ring, spd = 0.5 + rng() * 0.8, ph = rng() * 6.283;
    for (let k = 0; k < 3; k += 1) {
      const o = offs[k], idx = c * 3 + k;
      seeds.push({ x: bx + o[0], y: by + o[1], z: bz + o[2], sx: o[3], sy: o[4], sz: o[5], spd, ph });
      dummy.position.set(bx + o[0], by + o[1], bz + o[2]); dummy.scale.set(o[3], o[4], o[5]); dummy.updateMatrix();
      cloudInst.setMatrixAt(idx, dummy.matrix);
    }
  }
  cloudInst.name = 'archipelagoClouds'; scene.add(cloudInst);

  function update(_dt, elapsed) {
    for (let i = 0; i < seeds.length; i += 1) {
      const c = seeds[i];
      dummy.position.set(c.x + Math.sin(elapsed * 0.03 * c.spd + c.ph) * 14, c.y + Math.cos(elapsed * 0.09 + c.ph) * 1.1, c.z);
      dummy.scale.set(c.sx, c.sy, c.sz); dummy.rotation.set(0, c.ph, 0); dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
  }
  return { sunLight, skyDome, cloudInst, update };
}
