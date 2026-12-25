// Colossal central Sunspire Tower landmark: stepped pedestal, spiraling buttresses, gilded rings, and smooth solar orb crown.
import * as THREE from 'three';
import { WORLD_CONFIG } from '../core/config.js';
export function createSunspireTower(scene, mat) {
  const root = new THREE.Group(); root.name = 'sunspireTower'; scene.add(root);
  const add = (geo, m, y, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.y = y; if (sh) o.castShadow = o.receiveShadow = true; root.add(o); return o; };
  add(new THREE.CylinderGeometry(20, 24, 6, 12), mat.sandstone, 14);
  add(new THREE.CylinderGeometry(14.5, 18.5, 10, 12), mat.templeStone, 21);
  add(new THREE.CylinderGeometry(6.8, 12.2, 48, 12), mat.templeStone, 49);
  add(new THREE.CylinderGeometry(18.2, 16.5, 2.4, 16), mat.sandstone, 43.2);
  add(new THREE.CylinderGeometry(3.4, 4.2, 52, 10), mat.glassCrystal, 47.6, false);
  add(new THREE.CylinderGeometry(WORLD_CONFIG.summitRadius + 1.2, 9.6, 3.2, 16), mat.templeStone, WORLD_CONFIG.summitHeight - 1.6);
  add(new THREE.CylinderGeometry(4.2, 4.6, 0.2, 16), mat.glassCrystal, WORLD_CONFIG.summitHeight + 0.02, false);
  const ramp = new THREE.InstancedMesh(new THREE.BoxGeometry(5.5, 1.4, 4.4), mat.sandstone, 34), d = new THREE.Object3D();
  for (let i = 0; i < 34; i += 1) { const t = i / 33, a = -Math.PI + t * 6.2832; d.position.set(Math.cos(a) * 16.8, 15 + t * 29, Math.sin(a) * 16.8); d.rotation.set(0, -a, 0); d.updateMatrix(); ramp.setMatrixAt(i, d.matrix); }
  ramp.castShadow = ramp.receiveShadow = true; root.add(ramp);
  const finGeo = new THREE.BoxGeometry(2.8, 52, 6.2);
  for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.2832, f = new THREE.Mesh(finGeo, mat.sandstone); f.position.set(Math.cos(a) * 11.2, 45, Math.sin(a) * 11.2); f.rotation.set(0, -a, 0.08); f.castShadow = true; root.add(f); }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(WORLD_CONFIG.summitRadius + 0.6, 0.75, 10, 28), mat.gildedBrass); rim.rotation.x = Math.PI / 2; rim.position.y = WORLD_CONFIG.summitHeight + 0.2; root.add(rim);
  const astro = new THREE.Group(); astro.position.y = WORLD_CONFIG.summitHeight + 11.5; root.add(astro);
  const rOut = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.68, 12, 36), mat.gildedBrass);
  const rMid = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.55, 12, 32), mat.gildedBrass); rMid.rotation.x = Math.PI / 3;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(3.15, 28, 20), mat.beaconLit);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(5.1, 24, 16), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vN,vV;void main(){float g=pow(max(0.0001,max(0.0,dot(normalize(vN+vec3(1e-5)),normalize(vV+vec3(1e-5))))),2.1);gl_FragColor=vec4(1.0,0.88,0.48,g*0.62);}`,
  }));
  astro.add(rOut, rMid, orb, halo); add(new THREE.ConeGeometry(1.1, 18, 6), mat.gildedBrass, WORLD_CONFIG.summitHeight + 25, false);
  return { root, update(e, lit) { const sp = 0.45 + lit * 0.28; rOut.rotation.y = e * sp; rOut.rotation.x = Math.sin(e * 0.5) * 0.25; rMid.rotation.z = -e * sp * 1.3; rMid.rotation.y = e * 0.35; const pl = 1 + 0.06 * Math.sin(e * 2.6) + lit * 0.04; orb.scale.setScalar(pl); halo.scale.setScalar(pl * 1.06); } };
}
