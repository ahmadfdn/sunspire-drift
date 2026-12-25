// Zero-allocation glider wingtip trails, Wind-Skiff turquoise sea-wake ribbons, wind motes, and burst sparks.
import * as THREE from 'three';

const TRAIL_SEGS = 24, SPARK_POOL = 36, MOTE_COUNT = 90;

function createRibbon(scene, colorHex, width = 0.24) {
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(new Float32Array(TRAIL_SEGS * 6), 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const idx = [];
  for (let i = 0; i < TRAIL_SEGS - 1; i += 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  mesh.frustumCulled = false; scene.add(mesh);
  const hist = Array.from({ length: TRAIL_SEGS }, () => new THREE.Vector3());
  let init = false;
  function reset() { init = false; mesh.visible = false; }
  function push(pt, active, flatXZ = false) {
    mesh.visible = active;
    if (!active) { init = false; return; }
    if (!init) { for (let i = 0; i < TRAIL_SEGS; i += 1) hist[i].copy(pt); init = true; }
    else { for (let i = TRAIL_SEGS - 1; i > 0; i -= 1) hist[i].copy(hist[i - 1]); hist[0].copy(pt); }
    const arr = attr.array;
    for (let i = 0; i < TRAIL_SEGS; i += 1) {
      const w = (1 - i / TRAIL_SEGS) * width, p = hist[i], b = i * 6;
      if (flatXZ) { arr[b] = p.x - w; arr[b + 1] = p.y; arr[b + 2] = p.z; arr[b + 3] = p.x + w; arr[b + 4] = p.y; arr[b + 5] = p.z; }
      else { arr[b] = p.x; arr[b + 1] = p.y + w; arr[b + 2] = p.z; arr[b + 3] = p.x; arr[b + 4] = p.y - w; arr[b + 5] = p.z; }
    }
    attr.needsUpdate = true;
  }
  return { push, reset };
}

export function createWindAndTrailsVfx(scene, vfxAtlas, state, bus) {
  const leftWing = createRibbon(scene, 0x9ef8ff, 0.24), rightWing = createRibbon(scene, 0x9ef8ff, 0.24);
  const wakeL = createRibbon(scene, 0xd8feff, 0.65), wakeR = createRibbon(scene, 0xd8feff, 0.65);

  const sparkInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false }), SPARK_POOL);
  sparkInst.frustumCulled = false; scene.add(sparkInst);
  const sparks = Array.from({ length: SPARK_POOL }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 }));
  let cursor = 0;

  function spawnBurst(x, y, z, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const s = sparks[cursor % SPARK_POOL]; cursor += 1;
      const ang = (i / count) * Math.PI * 2 + state.rng() * 0.5, spd = 8 + state.rng() * 14;
      s.x = x; s.y = y; s.z = z; s.vx = Math.cos(ang) * spd; s.vy = (state.rng() - 0.2) * 12; s.vz = Math.sin(ang) * spd;
      s.life = s.maxLife = 0.55 + state.rng() * 0.3;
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
    const gliding = state.player.mode === 'glide' || state.player.mode === 'grapple';
    const tips = hero.getWingTips();
    leftWing.push(tips.left, gliding, false); rightWing.push(tips.right, gliding, false);
    const skiffMoving = state.skiff.occupied && Math.abs(state.skiff.speed) > 4;
    if (skiff) {
      const wp = skiff.getWakePoints();
      wakeL.push(wp.left, skiffMoving, true); wakeR.push(wp.right, skiffMoving, true);
    }

    for (let i = 0; i < SPARK_POOL; i += 1) {
      const s = sparks[i];
      if (s.life > 0) {
        s.life -= realDt; s.x += s.vx * realDt; s.y += s.vy * realDt; s.z += s.vz * realDt; s.vy -= 9 * realDt;
        dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(s.life * 6, s.life * 4, 0); dummy.scale.setScalar(Math.max(0.001, s.life / s.maxLife) * 1.15);
      } else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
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

  function reset() { leftWing.reset(); rightWing.reset(); wakeL.reset(); wakeR.reset(); for (let i = 0; i < SPARK_POOL; i += 1) sparks[i].life = 0; }
  return { update, reset };
}
