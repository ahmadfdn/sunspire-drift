// Storm Spire jagged fractal lightning bolts, dark wind-shear cones, and low-Thermal crimson danger vignette.

import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';

export function createStormVfx(scene, _vfxAtlas, state, bus) {
  const stormBiome = getBiomeById('storm');
  const root = new THREE.Group();
  root.name = 'stormSpireVfx';
  scene.add(root);

  // Swirling angled wind-shear funnel ribbons over Storm Spire (angular non-circle silhouettes)
  const funnelMat = new THREE.MeshBasicMaterial({
    color: 0xa25bff,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const funnels = [];
  for (let i = 0; i < 3; i += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(16 + i * 9, 44, 6, 1, true), funnelMat);
    cone.position.set(stormBiome.cx, 54 + i * 6, stormBiome.cz);
    cone.rotation.x = Math.PI;
    root.add(cone);
    funnels.push(cone);
  }

  // Dynamic jagged lightning bolt pool (3 bolts, pre-allocated BufferGeometry)
  const BOLT_VERTS = 10;
  const boltMat = new THREE.LineBasicMaterial({ color: 0xffd670, transparent: true, opacity: 0.95 });
  const redBoltMat = new THREE.LineBasicMaterial({ color: 0xff5a36, transparent: true, opacity: 0.95 });
  const bolts = [];

  for (let b = 0; b < 3; b += 1) {
    const arr = new Float32Array(BOLT_VERTS * 3);
    const geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(arr, 3);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr);
    const line = new THREE.Line(geo, b % 2 === 0 ? boltMat : redBoltMat);
    line.visible = false;
    line.frustumCulled = false;
    root.add(line);
    bolts.push({ line, attr, life: 0 });
  }

  function strikeBolt(targetX, targetY, targetZ) {
    for (let b = 0; b < bolts.length; b += 1) {
      const bolt = bolts[b];
      const arr = bolt.attr.array;
      const sx = targetX + (b - 1) * 9;
      const sz = targetZ + (b - 1) * 7;
      for (let i = 0; i < BOLT_VERTS; i += 1) {
        const t = i / (BOLT_VERTS - 1);
        const jitter = (1 - Math.abs(t - 0.5) * 1.6) * 5.2;
        arr[i * 3] = sx + (state.rng() - 0.5) * jitter;
        arr[i * 3 + 1] = targetY + 56 * (1 - t);
        arr[i * 3 + 2] = sz + (state.rng() - 0.5) * jitter;
      }
      bolt.attr.needsUpdate = true;
      bolt.life = 0.36;
      bolt.line.visible = true;
    }
  }

  bus.on('stormHazard', (evt) => strikeBolt(evt.x, evt.y, evt.z));
  bus.on('thermalDepleted', () => strikeBolt(state.player.x + 6, state.player.y - 2, state.player.z - 6));

  const vignetteEl = document.getElementById('storm-vignette');

  function update(dt, elapsed) {
    for (let i = 0; i < funnels.length; i += 1) {
      funnels[i].rotation.y = elapsed * (0.9 + i * 0.45) * (i % 2 === 0 ? 1 : -1);
    }

    for (let b = 0; b < bolts.length; b += 1) {
      const bolt = bolts[b];
      if (bolt.life > 0) {
        bolt.life -= dt;
        if (bolt.life <= 0) bolt.line.visible = false;
      }
    }

    // Keep storm vignette & danger flash crisp when Thermal is critical or failed in Storm Spire
    if (vignetteEl) {
      const lowRatio = Math.max(0, 1 - state.thermal / THERMAL_CONFIG.lowWarningThreshold);
      const danger = state.phase === 'failed' ? 0.85 : Math.max(state.stormExposure * 0.55, lowRatio * 0.72);
      vignetteEl.style.opacity = String(Number(danger.toFixed(2)));
    }
  }

  return { update, strikeBolt };
}
