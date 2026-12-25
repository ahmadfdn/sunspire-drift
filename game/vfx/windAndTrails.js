// Zero-allocation glider trails, dynamic feathered V-wake & foam spray behind Wind-Skiff, wind motes, and burst sparks.
import * as THREE from 'three';
const TRAIL_SEGS = 24, SPARK_POOL = 36, FOAM_POOL = 36, MOTE_COUNT = 80;
function createRibbon(scene, colorHex, width = 0.24, isWake = false) {
  const geo = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(new Float32Array(TRAIL_SEGS * 6), 3);
  const uvArr = new Float32Array(TRAIL_SEGS * 4);
  for (let i = 0; i < TRAIL_SEGS; i += 1) { const v = i / (TRAIL_SEGS - 1); uvArr[i * 4] = 0; uvArr[i * 4 + 1] = v; uvArr[i * 4 + 2] = 1; uvArr[i * 4 + 3] = v; }
  attr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr); geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const idx = []; for (let i = 0; i < TRAIL_SEGS - 1; i += 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const mat = isWake ? new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(colorHex) }, uIntensity: { value: 0.85 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `uniform vec3 uColor;uniform float uIntensity;varying vec2 vUv;void main(){float a=1.0-abs(vUv.x*2.0-1.0);float se=smoothstep(0.0,0.48,a);float af=(1.0-smoothstep(0.12,1.0,vUv.y))*smoothstep(0.0,0.06,vUv.y);gl_FragColor=vec4(uColor,se*af*uIntensity);}`,
  }) : new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; if (isWake) mesh.renderOrder = 3; scene.add(mesh);
  const hist = Array.from({ length: TRAIL_SEGS }, () => new THREE.Vector3()), rightHist = Array.from({ length: TRAIL_SEGS }, () => new THREE.Vector3(1, 0, 0));
  let init = false;
  function reset() { init = false; mesh.visible = false; }
  function push(pt, active, spreadSide = 0, yaw = 0, speedScale = 1) {
    mesh.visible = active; if (!active) { init = false; return; }
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    if (!init) { for (let i = 0; i < TRAIL_SEGS; i += 1) { hist[i].copy(pt); rightHist[i].set(rx, 0, rz); } init = true; }
    else { for (let i = TRAIL_SEGS - 1; i > 0; i -= 1) { hist[i].copy(hist[i - 1]); rightHist[i].copy(rightHist[i - 1]); } hist[0].copy(pt); rightHist[0].set(rx, 0, rz); }
    if (isWake) mat.uniforms.uIntensity.value = Math.min(0.92, 0.48 + speedScale * 0.44);
    const arr = attr.array;
    for (let i = 0; i < TRAIL_SEGS; i += 1) {
      const t = i / (TRAIL_SEGS - 1), p = hist[i], r = rightHist[i], b = i * 6;
      if (isWake) {
        const fan = spreadSide * t * (3.6 + speedScale * 3.0), w = width * (0.7 + t * 2.5), cx = p.x + r.x * fan, cz = p.z + r.z * fan;
        arr[b] = cx - r.x * w; arr[b + 1] = p.y; arr[b + 2] = cz - r.z * w;
        arr[b + 3] = cx + r.x * w; arr[b + 4] = p.y; arr[b + 5] = cz + r.z * w;
      } else {
        const w = (1 - t) * width;
        arr[b] = p.x; arr[b + 1] = p.y + w; arr[b + 2] = p.z; arr[b + 3] = p.x; arr[b + 4] = p.y - w; arr[b + 5] = p.z;
      }
    }
    attr.needsUpdate = true;
  }
  return { push, reset };
}
export function createWindAndTrailsVfx(scene, vfxAtlas, state, bus) {
  const leftWing = createRibbon(scene, 0x9ef8ff, 0.24, false), rightWing = createRibbon(scene, 0x9ef8ff, 0.24, false);
  const wakeL = createRibbon(scene, 0xf4ffff, 0.92, true), wakeR = createRibbon(scene, 0xf4ffff, 0.92, true);
  const foamInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshBasicMaterial({ map: vfxAtlas.softGlow, color: 0xf4ffff, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide }), FOAM_POOL);
  foamInst.frustumCulled = false; foamInst.renderOrder = 4; scene.add(foamInst);
  const foams = Array.from({ length: FOAM_POOL }, () => ({ x: 0, y: -999, z: 0, vx: 0, vz: 0, life: 0, maxLife: 0.9 }));
  let foamIdx = 0, foamCd = 0;
  const sparkInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }), SPARK_POOL);
  sparkInst.frustumCulled = false; scene.add(sparkInst);
  const sparks = Array.from({ length: SPARK_POOL }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 }));
  let cursor = 0;
  function spawnBurst(x, y, z, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const s = sparks[cursor % SPARK_POOL]; cursor += 1;
      const ang = (i / count) * Math.PI * 2 + state.rng() * 0.5, spd = 8 + state.rng() * 14;
      s.x = x; s.y = y; s.z = z; s.vx = Math.cos(ang) * spd; s.vy = (state.rng() - 0.2) * 12; s.vz = Math.sin(ang) * spd; s.life = s.maxLife = 0.55 + state.rng() * 0.3;
    }
  }
  bus.on('ringBoost', (e) => spawnBurst(e.x, e.y, e.z, 16));
  bus.on('relicCollected', (e) => spawnBurst(e.x, e.y, e.z, 22));
  bus.on('anchorIgnited', (e) => spawnBurst(e.x, e.y + 4, e.z, 26));
  const moteInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: vfxAtlas.starGlint, color: 0xfff8d6, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), MOTE_COUNT);
  moteInst.frustumCulled = false; scene.add(moteInst);
  const motes = Array.from({ length: MOTE_COUNT }, (_, i) => ({ ox: ((i * 37) % 80) - 40, oy: ((i * 19) % 34) - 8, oz: ((i * 53) % 80) - 40, phase: i * 0.61 }));
  const dummy = new THREE.Object3D();
  function update(realDt, _simDt, hero, skiff) {
    const gliding = state.player.mode === 'glide' || state.player.mode === 'grapple', tips = hero.getWingTips();
    leftWing.push(tips.left, gliding); rightWing.push(tips.right, gliding);
    const spdRatio = Math.min(1, Math.abs(state.skiff.speed) / 34), skiffMoving = state.skiff.occupied && Math.abs(state.skiff.speed) > 3;
    if (skiff) {
      const wp = skiff.getWakePoints();
      wakeL.push(wp.left, skiffMoving, -1, state.skiff.yaw, spdRatio); wakeR.push(wp.right, skiffMoving, 1, state.skiff.yaw, spdRatio);
      foamCd -= realDt;
      if (skiffMoving && foamCd <= 0) {
        foamCd = 0.025; const rx = Math.cos(state.skiff.yaw), rz = -Math.sin(state.skiff.yaw);
        for (const side of [-1, 1]) {
          const f = foams[foamIdx % FOAM_POOL]; foamIdx += 1; const bp = side < 0 ? wp.left : wp.right;
          f.x = bp.x; f.y = 0.56; f.z = bp.z; f.vx = rx * side * (3.8 + state.rng() * 2.8); f.vz = rz * side * (3.8 + state.rng() * 2.8); f.life = f.maxLife = 0.78 + state.rng() * 0.35;
        }
      }
    }
    for (let i = 0; i < FOAM_POOL; i += 1) {
      const f = foams[i];
      if (f.life > 0) { f.life -= realDt; f.x += f.vx * realDt; f.z += f.vz * realDt; const k = Math.max(0.001, f.life / f.maxLife); dummy.position.set(f.x, f.y, f.z); dummy.rotation.set(-Math.PI / 2, 0, i); dummy.scale.setScalar((1.85 - k * 0.65) * k * 1.75); }
      else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      dummy.updateMatrix(); foamInst.setMatrixAt(i, dummy.matrix);
    }
    foamInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < SPARK_POOL; i += 1) {
      const s = sparks[i];
      if (s.life > 0) { s.life -= realDt; s.x += s.vx * realDt; s.y += s.vy * realDt; s.z += s.vz * realDt; s.vy -= 9 * realDt; dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(s.life * 6, s.life * 4, 0); dummy.scale.setScalar(Math.max(0.001, s.life / s.maxLife) * 1.15); }
      else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      dummy.updateMatrix(); sparkInst.setMatrixAt(i, dummy.matrix);
    }
    sparkInst.instanceMatrix.needsUpdate = true;
    const { x: px, y: py, z: pz } = state.player;
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const m = motes[i];
      dummy.position.set(px + m.ox + Math.sin(state.elapsed * 0.9 + m.phase) * 3.5, py + m.oy + Math.cos(state.elapsed * 1.1 + m.phase) * 2.2, pz + m.oz + Math.cos(state.elapsed * 0.7 + m.phase) * 3.5);
      dummy.rotation.set(0, state.elapsed + m.phase, 0); dummy.scale.setScalar(0.65 + 0.35 * Math.sin(state.elapsed * 2.8 + m.phase));
      dummy.updateMatrix(); moteInst.setMatrixAt(i, dummy.matrix);
    }
    moteInst.instanceMatrix.needsUpdate = true;
  }
  function reset() { leftWing.reset(); rightWing.reset(); wakeL.reset(); wakeR.reset(); for (let i = 0; i < SPARK_POOL; i += 1) sparks[i].life = 0; for (let i = 0; i < FOAM_POOL; i += 1) foams[i].life = 0; }
  return { update, reset };
}
