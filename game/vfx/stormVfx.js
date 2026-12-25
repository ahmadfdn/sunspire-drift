// Storm Spire jagged fractal lightning bolts, dark wind-shear cones, and low-Thermal crimson danger vignette.
import * as THREE from 'three';
import { THERMAL_CONFIG } from '../core/config.js';
import { getBiomeById } from '../world/biomes.js';

export function createStormVfx(scene, _vfxAtlas, state, bus) {
  const stormBiome = getBiomeById('storm');
  const root = new THREE.Group(); root.name = 'stormSpireVfx'; scene.add(root);

  const funnelMat = new THREE.MeshBasicMaterial({ color: 0xa25bff, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const funnels = [0, 1, 2].map((i) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(16 + i * 9, 44, 6, 1, true), funnelMat);
    c.position.set(stormBiome.cx, 54 + i * 6, stormBiome.cz); c.rotation.x = Math.PI; root.add(c); return c;
  });

  const BOLT_VERTS = 10;
  const boltMat = new THREE.LineBasicMaterial({ color: 0xffd670, transparent: true, opacity: 0.95 });
  const redBoltMat = new THREE.LineBasicMaterial({ color: 0xff5a36, transparent: true, opacity: 0.95 });
  const bolts = [0, 1, 2].map((b) => {
    const geo = new THREE.BufferGeometry();
    const attr = new THREE.BufferAttribute(new Float32Array(BOLT_VERTS * 3), 3);
    attr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', attr);
    const line = new THREE.Line(geo, b % 2 === 0 ? boltMat : redBoltMat);
    line.visible = false; line.frustumCulled = false; root.add(line);
    return { line, attr, life: 0 };
  });

  function strikeBolt(tx, ty, tz) {
    for (let b = 0; b < bolts.length; b += 1) {
      const bolt = bolts[b], arr = bolt.attr.array, sx = tx + (b - 1) * 9, sz = tz + (b - 1) * 7;
      for (let i = 0; i < BOLT_VERTS; i += 1) {
        const t = i / (BOLT_VERTS - 1), j = (1 - Math.abs(t - 0.5) * 1.6) * 5.2;
        arr[i * 3] = sx + (state.rng() - 0.5) * j; arr[i * 3 + 1] = ty + 56 * (1 - t); arr[i * 3 + 2] = sz + (state.rng() - 0.5) * j;
      }
      bolt.attr.needsUpdate = true; bolt.life = 0.36; bolt.line.visible = true;
    }
  }
  bus.on('stormHazard', (e) => strikeBolt(e.x, e.y, e.z));
  bus.on('thermalDepleted', () => strikeBolt(state.player.x + 6, state.player.y - 2, state.player.z - 6));

  const vignetteEl = document.getElementById('storm-vignette');
  function update(dt, elapsed) {
    const calmed = state.ignitedAnchors.has('anchor-storm');
    for (let i = 0; i < funnels.length; i += 1) {
      funnels[i].visible = !calmed;
      funnels[i].rotation.y = elapsed * (0.9 + i * 0.45) * (i % 2 === 0 ? 1 : -1);
    }
    for (let b = 0; b < bolts.length; b += 1) {
      if (bolts[b].life > 0) { bolts[b].life -= dt; if (bolts[b].life <= 0) bolts[b].line.visible = false; }
    }
    if (vignetteEl) {
      const low = Math.max(0, 1 - state.thermal / THERMAL_CONFIG.lowWarningThreshold);
      vignetteEl.style.opacity = String(Number((state.phase === 'failed' ? 0.85 : Math.max(state.stormExposure * 0.55, low * 0.72)).toFixed(2)));
    }
  }
  return { update, strikeBolt };
}
