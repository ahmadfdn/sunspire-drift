// Storm Spire (craggy faceted violet-slate spires + base mist) and Sun Temple Ruins (stepped altar + obelisks).
import * as THREE from 'three';
import { createSeededRandom } from '../core/random.js';
import { sampleIslandElevation } from './terrain.js';

function createCraggySpireGeo(radius, height, rSegs, hSegs, rng) {
  const geo = new THREE.CylinderGeometry(radius * 0.14, radius, height, rSegs, hSegs);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(0x3a374f); const cMid = new THREE.Color(0x5b5578); const cRim = new THREE.Color(0x9a8ec2);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    const t = (pos.getY(i) + height * 0.5) / height;
    const jag = 1 + Math.sin(t * Math.PI * 3.0) * 0.14 + (rng() - 0.5) * 0.26 * (1 - t * 0.5);
    pos.setXYZ(i, pos.getX(i) * jag, pos.getY(i), pos.getZ(i) * jag);
    tmp.copy(cBase).lerp(cMid, Math.min(1, t * 1.25));
    if (t > 0.55) tmp.lerp(cRim, ((t - 0.55) / 0.45) * 0.82);
    cols.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createStormAndTempleBiomes(scene, mats, seed = 42) {
  const rng = createSeededRandom(seed + 303);
  const root = new THREE.Group();
  root.name = 'stormAndTempleBiomes';
  scene.add(root);

  const cragMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: 0.22, flatShading: true, emissive: 0x221b38, emissiveIntensity: 0.28 });
  const coils = [[108, -76, 6.4, 46, -0.1, 0.08], [92, -64, 4.8, 32, 0.12, -0.08], [118, -58, 5.0, 35, -0.08, -0.12], [96, -88, 4.5, 30, 0.1, 0.1]].map(([x, z, r, h, tx, tz], i) => {
    const gy = sampleIslandElevation(x, z, seed).height;
    const peak = new THREE.Mesh(createCraggySpireGeo(r, h, 7, 5, rng), cragMat);
    peak.position.set(x, gy + h * 0.42, z); peak.rotation.set(tx, i * 1.1, tz); peak.castShadow = true;
    const coil = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, 0.34, 8, 18), mats.stormVein);
    coil.position.set(x, gy + h * 0.72, z); coil.rotation.x = Math.PI / 2;
    root.add(peak, coil);
    return { coil, ph: i * 1.4 };
  });

  const shardInst = new THREE.InstancedMesh(createCraggySpireGeo(2.0, 9.2, 6, 3, rng), cragMat, 40);
  const dummy = new THREE.Object3D();
  let placed = 0;
  for (let tries = 0; tries < 180 && placed < 40; tries += 1) {
    const x = 104 + (rng() - 0.5) * 86; const z = -72 + (rng() - 0.5) * 86;
    const h = sampleIslandElevation(x, z, seed).height;
    if (h < 14) continue;
    const sc = 0.7 + rng() * 1.15;
    dummy.position.set(x, h + 2.8 * sc, z);
    dummy.rotation.set((rng() - 0.5) * 0.32, rng() * 6, (rng() - 0.5) * 0.32);
    dummy.scale.set(sc * (0.85 + rng() * 0.4), sc, sc * (0.85 + rng() * 0.4));
    dummy.updateMatrix(); shardInst.setMatrixAt(placed++, dummy.matrix);
  }
  shardInst.count = placed;
  root.add(shardInst);

  const mistMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec2 vUv;void main(){float r=length((vUv-0.5)*2.0);gl_FragColor=vec4(0.42,0.36,0.62,(1.0-smoothstep(0.15,0.98,r))*0.42);}',
  });
  for (let i = 0; i < 2; i += 1) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(92 - i * 16, 92 - i * 16), mistMat);
    m.rotation.x = -Math.PI / 2; m.position.set(104, 29 + i * 4.5, -72); root.add(m);
  }

  const altar = new THREE.Group();
  altar.position.set(96, sampleIslandElevation(96, 74, seed).height - 0.5, 74);
  for (const [w, h, y, m] of [[24, 3.2, 1.6, mats.sandstone], [17, 3.0, 4.5, mats.templeStone], [10, 2.6, 7.2, mats.templeStone]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), m); b.position.y = y; b.castShadow = b.receiveShadow = true; altar.add(b);
  }
  const colGeo = new THREE.CylinderGeometry(1.0, 1.25, 13.5, 8);
  const capGeo = new THREE.BoxGeometry(2.8, 1.2, 2.8);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2; const cx = Math.cos(a) * 20; const cz = Math.sin(a) * 20;
    const ch = i === 3 || i === 7 ? 7.5 : 13.5;
    const col = new THREE.Mesh(colGeo, mats.templeStone);
    col.position.set(cx, ch * 0.5, cz); col.scale.y = ch / 13.5; col.castShadow = true; altar.add(col);
    if (ch > 10) { const cap = new THREE.Mesh(capGeo, mats.gildedBrass); cap.position.set(cx, ch + 0.5, cz); altar.add(cap); }
  }
  const obGeo = new THREE.CylinderGeometry(0.6, 1.9, 22, 4);
  const tipGeo = new THREE.ConeGeometry(0.95, 3.4, 4);
  for (const s of [-1, 1]) {
    const ob = new THREE.Mesh(obGeo, mats.templeStone); ob.position.set(-22, 10.5, s * 11); ob.castShadow = true;
    const tip = new THREE.Mesh(tipGeo, mats.gildedBrass); tip.position.set(-22, 23.2, s * 11);
    altar.add(ob, tip);
  }
  root.add(altar);

  function update(elapsed) {
    for (const c of coils) { c.coil.rotation.z = elapsed * 1.4 + c.ph; c.coil.scale.setScalar(1 + 0.08 * Math.sin(elapsed * 5 + c.ph)); }
  }

  return { root, update };
}
