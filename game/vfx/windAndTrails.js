// Zero-allocation glider trails, feathered Wind-Skiff V-wake & foam spray, wind motes, and burst sparks.
import * as THREE from 'three';
const SEGS = 24, SPARKS = 36, FOAMS = 36, MOTES = 80;
function mkRibbon(sc, hex, w = 0.24, wake = false) {
  const geo = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(new Float32Array(SEGS * 6), 3), uvs = new Float32Array(SEGS * 4);
  for (let i = 0; i < SEGS; i += 1) { const v = i / (SEGS - 1); uvs[i * 4] = 0; uvs[i * 4 + 1] = v; uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = v; }
  attr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr); geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  const idx = []; for (let i = 0; i < SEGS - 1; i += 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
  const mat = wake ? new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(hex) }, uI: { value: 0.85 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform vec3 uC;uniform float uI;varying vec2 vUv;void main(){float se=smoothstep(0.0,0.48,1.0-abs(vUv.x*2.0-1.0));float af=(1.0-smoothstep(0.12,1.0,vUv.y))*smoothstep(0.0,0.06,vUv.y);gl_FragColor=vec4(uC,se*af*uI);}`,
  }) : new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if (wake) m.renderOrder = 3; sc.add(m);
  const hist = Array.from({ length: SEGS }, () => new THREE.Vector3()), rH = Array.from({ length: SEGS }, () => new THREE.Vector3(1, 0, 0)); let init = false;
  return {
    reset() { init = false; m.visible = false; },
    push(pt, on, side = 0, yaw = 0, spd = 1) {
      m.visible = on; if (!on) { init = false; return; }
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      if (!init) { for (let i = 0; i < SEGS; i += 1) { hist[i].copy(pt); rH[i].set(rx, 0, rz); } init = true; }
      else { for (let i = SEGS - 1; i > 0; i -= 1) { hist[i].copy(hist[i - 1]); rH[i].copy(rH[i - 1]); } hist[0].copy(pt); rH[0].set(rx, 0, rz); }
      if (wake) mat.uniforms.uI.value = Math.min(0.92, 0.48 + spd * 0.44);
      const a = attr.array;
      for (let i = 0; i < SEGS; i += 1) {
        const t = i / (SEGS - 1), p = hist[i], r = rH[i], b = i * 6;
        if (wake) { const fn = side * t * (3.6 + spd * 3.0), hw = w * (0.7 + t * 2.5), cx = p.x + r.x * fn, cz = p.z + r.z * fn; a[b] = cx - r.x * hw; a[b + 1] = p.y; a[b + 2] = cz - r.z * hw; a[b + 3] = cx + r.x * hw; a[b + 4] = p.y; a[b + 5] = cz + r.z * hw; }
        else { const hw = (1 - t) * w; a[b] = p.x; a[b + 1] = p.y + hw; a[b + 2] = p.z; a[b + 3] = p.x; a[b + 4] = p.y - hw; a[b + 5] = p.z; }
      }
      attr.needsUpdate = true;
    },
  };
}
export function createWindAndTrailsVfx(sc, atlas, st, bus) {
  const lW = mkRibbon(sc, 0x9ef8ff, 0.24), rW = mkRibbon(sc, 0x9ef8ff, 0.24), wkL = mkRibbon(sc, 0xf4ffff, 0.92, true), wkR = mkRibbon(sc, 0xf4ffff, 0.92, true);
  const fInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshBasicMaterial({ map: atlas.softGlow, color: 0xf4ffff, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide }), FOAMS);
  fInst.frustumCulled = false; fInst.renderOrder = 4; sc.add(fInst);
  const foams = Array.from({ length: FOAMS }, () => ({ x: 0, y: -999, z: 0, vx: 0, vz: 0, life: 0, ml: 0.9 })); let fIdx = 0, fCd = 0;
  const sInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }), SPARKS);
  sInst.frustumCulled = false; sc.add(sInst);
  const sparks = Array.from({ length: SPARKS }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, ml: 0.6 })); let cur = 0;
  function burst(x, y, z, n = 14) {
    for (let i = 0; i < n; i += 1) { const s = sparks[cur % SPARKS]; cur += 1; const a = (i / n) * 6.2832 + st.rng() * 0.5, sp = 8 + st.rng() * 14; s.x = x; s.y = y; s.z = z; s.vx = Math.cos(a) * sp; s.vy = (st.rng() - 0.2) * 12; s.vz = Math.sin(a) * sp; s.life = s.ml = 0.55 + st.rng() * 0.3; }
  }
  bus.on('ringBoost', (e) => burst(e.x, e.y, e.z, 16)); bus.on('relicCollected', (e) => burst(e.x, e.y, e.z, 22)); bus.on('anchorIgnited', (e) => burst(e.x, e.y + 4, e.z, 26));
  const mInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: atlas.starGlint, color: 0xfff8d6, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), MOTES);
  mInst.frustumCulled = false; sc.add(mInst);
  const motes = Array.from({ length: MOTES }, (_, i) => ({ ox: ((i * 37) % 80) - 40, oy: ((i * 19) % 34) - 8, oz: ((i * 53) % 80) - 40, ph: i * 0.61 })), d = new THREE.Object3D();
  return {
    update(dt, _sDt, hero, skf) {
      const gl = st.player.mode === 'glide' || st.player.mode === 'grapple', tips = hero.getWingTips(); lW.push(tips.left, gl); rW.push(tips.right, gl);
      const sr = Math.min(1, Math.abs(st.skiff.speed) / 34), mv = st.skiff.occupied && Math.abs(st.skiff.speed) > 3;
      if (skf) {
        const wp = skf.getWakePoints(); wkL.push(wp.left, mv, -1, st.skiff.yaw, sr); wkR.push(wp.right, mv, 1, st.skiff.yaw, sr); fCd -= dt;
        if (mv && fCd <= 0) { fCd = 0.025; const rx = Math.cos(st.skiff.yaw), rz = -Math.sin(st.skiff.yaw); for (const sd of [-1, 1]) { const f = foams[fIdx % FOAMS]; fIdx += 1; const bp = sd < 0 ? wp.left : wp.right; f.x = bp.x; f.y = 0.56; f.z = bp.z; f.vx = rx * sd * (3.8 + st.rng() * 2.8); f.vz = rz * sd * (3.8 + st.rng() * 2.8); f.life = f.ml = 0.78 + st.rng() * 0.35; } }
      }
      for (let i = 0; i < FOAMS; i += 1) { const f = foams[i]; if (f.life > 0) { f.life -= dt; f.x += f.vx * dt; f.z += f.vz * dt; const k = Math.max(0.001, f.life / f.ml); d.position.set(f.x, f.y, f.z); d.rotation.set(-1.5708, 0, i); d.scale.setScalar((1.85 - k * 0.65) * k * 1.75); } else { d.position.set(0, -999, 0); d.scale.setScalar(0.001); } d.updateMatrix(); fInst.setMatrixAt(i, d.matrix); } fInst.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < SPARKS; i += 1) { const s = sparks[i]; if (s.life > 0) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.vy -= 9 * dt; d.position.set(s.x, s.y, s.z); d.rotation.set(s.life * 6, s.life * 4, 0); d.scale.setScalar(Math.max(0.001, s.life / s.ml) * 1.15); } else { d.position.set(0, -999, 0); d.scale.setScalar(0.001); } d.updateMatrix(); sInst.setMatrixAt(i, d.matrix); } sInst.instanceMatrix.needsUpdate = true;
      const { x: px, y: py, z: pz } = st.player, el = st.elapsed;
      for (let i = 0; i < MOTES; i += 1) { const m = motes[i]; d.position.set(px + m.ox + Math.sin(el * 0.9 + m.ph) * 3.5, py + m.oy + Math.cos(el * 1.1 + m.ph) * 2.2, pz + m.oz + Math.cos(el * 0.7 + m.ph) * 3.5); d.rotation.set(0, el + m.ph, 0); d.scale.setScalar(0.65 + 0.35 * Math.sin(el * 2.8 + m.ph)); d.updateMatrix(); mInst.setMatrixAt(i, d.matrix); } mInst.instanceMatrix.needsUpdate = true;
    },
    reset() { lW.reset(); rW.reset(); wkL.reset(); wkR.reset(); sparks.forEach((s) => { s.life = 0; }); foams.forEach((f) => { f.life = 0; }); },
  };
}
