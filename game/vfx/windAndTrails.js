// Zero-allocation glider trails, feathered Wind-Skiff V-wake, sea-foam spray, wind motes & spark bursts.
import * as THREE from 'three';

const TRAIL_SEGS = 24;
const POOL_SIZE = 36;
const MOTE_COUNT = 80;

function createTrailRibbon(scene, hex, width = 0.24, isWake = false) {
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(new Float32Array(TRAIL_SEGS * 6), 3);
  const uvArr = new Float32Array(TRAIL_SEGS * 4);
  const idx = [];
  for (let i = 0; i < TRAIL_SEGS; i += 1) {
    const v = i / (TRAIL_SEGS - 1);
    uvArr.set([0, v, 1, v], i * 4);
    if (i < TRAIL_SEGS - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geo.setIndex(idx);

  const mat = isWake
    ? new THREE.ShaderMaterial({
        uniforms: { uC: { value: new THREE.Color(hex) }, uI: { value: 0.85 } },
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 uC;uniform float uI;varying vec2 vUv;void main(){float se=smoothstep(0.0,0.48,1.0-abs(vUv.x*2.0-1.0));float af=(1.0-smoothstep(0.12,1.0,vUv.y))*smoothstep(0.0,0.06,vUv.y);gl_FragColor=vec4(uC,se*af*uI);}',
      })
    : new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  if (isWake) mesh.renderOrder = 3;
  scene.add(mesh);

  const hist = Array.from({ length: TRAIL_SEGS }, () => new THREE.Vector3());
  const rHist = Array.from({ length: TRAIL_SEGS }, () => new THREE.Vector3(1, 0, 0));
  let init = false;

  function reset() { init = false; mesh.visible = false; }

  function push(pt, active, spread = 0, yaw = 0, spd = 1) {
    mesh.visible = active;
    if (!active) { init = false; return; }
    const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    if (!init) {
      for (let i = 0; i < TRAIL_SEGS; i += 1) { hist[i].copy(pt); rHist[i].set(rx, 0, rz); }
      init = true;
    } else {
      for (let i = TRAIL_SEGS - 1; i > 0; i -= 1) { hist[i].copy(hist[i - 1]); rHist[i].copy(rHist[i - 1]); }
      hist[0].copy(pt); rHist[0].set(rx, 0, rz);
    }
    if (isWake) mat.uniforms.uI.value = Math.min(0.92, 0.48 + spd * 0.44);

    const arr = posAttr.array;
    for (let i = 0; i < TRAIL_SEGS; i += 1) {
      const t = i / (TRAIL_SEGS - 1); const p = hist[i]; const r = rHist[i];
      if (isWake) {
        const fan = spread * t * (3.6 + spd * 3.0); const hw = width * (0.7 + t * 2.5);
        const cx = p.x + r.x * fan; const cz = p.z + r.z * fan;
        arr.set([cx - r.x * hw, p.y, cz - r.z * hw, cx + r.x * hw, p.y, cz + r.z * hw], i * 6);
      } else {
        const hw = (1 - t) * width;
        arr.set([p.x, p.y + hw, p.z, p.x, p.y - hw, p.z], i * 6);
      }
    }
    posAttr.needsUpdate = true;
  }

  return { push, reset };
}

export function createWindAndTrailsVfx(scene, atlas, state, bus) {
  const wingL = createTrailRibbon(scene, 0x9ef8ff, 0.24);
  const wingR = createTrailRibbon(scene, 0x9ef8ff, 0.24);
  const wakeL = createTrailRibbon(scene, 0xf4ffff, 0.92, true);
  const wakeR = createTrailRibbon(scene, 0xf4ffff, 0.92, true);

  const mkPool = (geo, mat, n, order = 0) => {
    const inst = new THREE.InstancedMesh(geo, mat, n); inst.frustumCulled = false; if (order) inst.renderOrder = order; scene.add(inst); return inst;
  };
  const foamInst = mkPool(new THREE.PlaneGeometry(1.45, 1.45), new THREE.MeshBasicMaterial({ map: atlas.softGlow, color: 0xf4ffff, transparent: true, opacity: 0.78, depthWrite: false, side: 2 }), POOL_SIZE, 4);
  const sparkInst = mkPool(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.92, blending: 2, depthWrite: false }), POOL_SIZE);
  const moteInst = mkPool(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: atlas.starGlint, color: 0xfff8d6, transparent: true, opacity: 0.72, blending: 2, depthWrite: false, side: 2 }), MOTE_COUNT);

  const mkItems = () => Array.from({ length: POOL_SIZE }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.8 }));
  const foams = mkItems(); const sparks = mkItems();
  const motes = Array.from({ length: MOTE_COUNT }, (_, i) => ({ ox: ((i * 37) % 80) - 40, oy: ((i * 19) % 34) - 8, oz: ((i * 53) % 80) - 40, ph: i * 0.61 }));
  let foamIdx = 0; let foamCd = 0; let sparkIdx = 0;
  const dummy = new THREE.Object3D();

  function spawnSparkBurst(x, y, z, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const s = sparks[sparkIdx++ % POOL_SIZE];
      const ang = (i / count) * Math.PI * 2 + state.rng() * 0.5;
      const spd = 8 + state.rng() * 14; const ml = 0.55 + state.rng() * 0.3;
      Object.assign(s, { x, y, z, vx: Math.cos(ang) * spd, vy: (state.rng() - 0.2) * 12, vz: Math.sin(ang) * spd, life: ml, maxLife: ml });
    }
  }
  bus.on('ringBoost', (e) => spawnSparkBurst(e.x, e.y, e.z, 16));
  bus.on('relicCollected', (e) => spawnSparkBurst(e.x, e.y, e.z, 22));
  bus.on('anchorIgnited', (e) => spawnSparkBurst(e.x, e.y + 4, e.z, 26));

  function updatePool(items, inst, dt, isSpark) {
    for (let i = 0; i < POOL_SIZE; i += 1) {
      const p = items[i];
      if (p.life > 0) {
        p.life -= dt; p.x += p.vx * dt; p.z += p.vz * dt;
        if (isSpark) { p.y += p.vy * dt; p.vy -= 9 * dt; }
        const k = Math.max(0.001, p.life / p.maxLife);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(isSpark ? p.life * 6 : -Math.PI / 2, isSpark ? p.life * 4 : 0, isSpark ? 0 : i);
        dummy.scale.setScalar(isSpark ? k * 1.15 : (1.85 - k * 0.65) * k * 1.75);
      } else { dummy.position.set(0, -999, 0); dummy.scale.setScalar(0.001); }
      dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function update(realDt, _simDt, hero, skiff) {
    const gliding = state.player.mode === 'glide' || state.player.mode === 'grapple';
    const tips = hero.getWingTips();
    wingL.push(tips.left, gliding); wingR.push(tips.right, gliding);

    const speedRatio = Math.min(1, Math.abs(state.skiff.speed) / 34);
    const sailing = state.skiff.occupied && Math.abs(state.skiff.speed) > 3;
    if (skiff) {
      const wp = skiff.getWakePoints();
      wakeL.push(wp.left, sailing, -1, state.skiff.yaw, speedRatio);
      wakeR.push(wp.right, sailing, 1, state.skiff.yaw, speedRatio);
      foamCd -= realDt;
      if (sailing && foamCd <= 0) {
        foamCd = 0.025;
        const rx = Math.cos(state.skiff.yaw); const rz = -Math.sin(state.skiff.yaw);
        for (const side of [-1, 1]) {
          const f = foams[foamIdx++ % POOL_SIZE]; const base = side < 0 ? wp.left : wp.right;
          const ml = 0.78 + state.rng() * 0.35; const spd = 3.8 + state.rng() * 2.8;
          Object.assign(f, { x: base.x, y: 0.56, z: base.z, vx: rx * side * spd, vy: 0, vz: rz * side * spd, life: ml, maxLife: ml });
        }
      }
    }

    updatePool(foams, foamInst, realDt, false);
    updatePool(sparks, sparkInst, realDt, true);

    const { x: px, y: py, z: pz } = state.player; const t = state.elapsed;
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const m = motes[i];
      dummy.position.set(px + m.ox + Math.sin(t * 0.9 + m.ph) * 3.5, py + m.oy + Math.cos(t * 1.1 + m.ph) * 2.2, pz + m.oz + Math.cos(t * 0.7 + m.ph) * 3.5);
      dummy.rotation.set(0, t + m.ph, 0); dummy.scale.setScalar(0.65 + 0.35 * Math.sin(t * 2.8 + m.ph));
      dummy.updateMatrix(); moteInst.setMatrixAt(i, dummy.matrix);
    }
    moteInst.instanceMatrix.needsUpdate = true;
  }

  function reset() { [wingL, wingR, wakeL, wakeR].forEach((r) => r.reset()); for (const s of sparks) s.life = 0; for (const f of foams) f.life = 0; }

  return { update, reset };
}
