// Procedural PBR CanvasTexture generator and shared MaterialKit for SUNSPIRE DRIFT.
import * as THREE from 'three';
import { PALETTE } from '../core/config.js';
import { createSeededRandom } from '../core/random.js';

function makeTex(size, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  drawFn(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function createMaterialKit(seed = 42) {
  const rng = createSeededRandom(seed + 701);
  const sandstoneTex = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#d8a158'; ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      const sh = Math.floor((rng() - 0.5) * 26);
      ctx.fillStyle = `rgb(${214 + sh},${158 + Math.floor(sh * 0.8)},${84 + Math.floor(sh * 0.6)})`;
      ctx.fillRect(0, y, s, 6 + rng() * 5);
    }
    ctx.strokeStyle = 'rgba(110,66,30,0.24)'; ctx.lineWidth = 2;
    for (let i = 0; i < 36; i += 1) {
      const y = rng() * s; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y + (rng() - 0.5) * 6); ctx.stroke();
    }
  }, 6, 6);

  const grassTex = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#4ea84c'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 380; i += 1) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(118,206,90,0.42)' : 'rgba(42,114,52,0.36)';
      ctx.fillRect(rng() * s, rng() * s, 2 + rng() * 4, 5 + rng() * 8);
    }
  }, 12, 12);

  const templeTex = makeTex(256, (ctx, s) => {
    ctx.fillStyle = '#e4b760'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(125,76,22,0.42)'; ctx.lineWidth = 3;
    for (let i = 0; i <= s; i += 32) ctx.strokeRect(4, i, s - 8, 28);
    ctx.strokeStyle = 'rgba(255,240,180,0.45)'; ctx.lineWidth = 2;
    for (let i = 16; i < s; i += 64) { ctx.beginPath(); ctx.arc(s * 0.5, i, 12, 0, Math.PI * 2); ctx.stroke(); }
  }, 3, 3);

  const sailTex = makeTex(128, (ctx, s) => {
    ctx.fillStyle = '#f8efd7'; ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(164,112,54,0.38)'; ctx.lineWidth = 2;
    for (let i = 0; i < s; i += 16) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke(); }
    ctx.fillStyle = 'rgba(217,138,44,0.25)'; ctx.fillRect(0, s * 0.42, s, 14 + rng() * 4);
  });

  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    textures: { sandstoneTex, grassTex, templeTex, sailTex },
    terrain: std({ vertexColors: true, map: sandstoneTex, roughness: 0.88, metalness: 0.04 }),
    sandstone: std({ color: 0xe6b56d, map: sandstoneTex, roughness: 0.82, metalness: 0.06 }),
    templeStone: std({ color: 0xf2c975, map: templeTex, roughness: 0.68, metalness: 0.18 }),
    gildedBrass: std({ color: PALETTE.heroGold, roughness: 0.28, metalness: 0.82, emissive: 0x3b2504, emissiveIntensity: 0.25 }),
    woodBeam: std({ color: 0x7b4c29, roughness: 0.84, metalness: 0.05 }),
    windmillSail: std({ color: 0xfff6df, map: sailTex, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide }),
    foliage: std({ color: 0x389c46, map: grassTex, roughness: 0.78, metalness: 0.02 }),
    glassCrystal: new THREE.MeshPhysicalMaterial({ color: PALETTE.crystalCyan, emissive: 0x0b6d72, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.12, transparent: true, opacity: 0.88 }),
    emeraldCrystal: std({ color: PALETTE.crystalEmerald, emissive: 0x074d40, emissiveIntensity: 0.34, roughness: 0.24, metalness: 0.28 }),
    stormBasalt: std({ color: PALETTE.stormBasalt, roughness: 0.88, metalness: 0.18 }),
    stormVein: std({ color: PALETTE.stormAccent, emissive: PALETTE.stormAccent, emissiveIntensity: 1.5, roughness: 0.3, metalness: 0.2 }),
    beaconDormant: std({ color: 0xffa62b, emissive: 0xff7b00, emissiveIntensity: 1.15, roughness: 0.32, metalness: 0.45 }),
    beaconLit: std({ color: 0xfff099, emissive: 0xffc83d, emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.5 }),
    windRing: std({ color: 0x5df7ff, emissive: 0x1ae3ff, emissiveIntensity: 1.45, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.9 }),
    relicGold: std({ color: 0xffd54f, emissive: 0xff8c1a, emissiveIntensity: 1.35, roughness: 0.22, metalness: 0.85 }),
    heroTunic: std({ color: PALETTE.heroTunic, roughness: 0.72, metalness: 0.08 }),
    heroScarf: std({ color: PALETTE.heroScarf, emissive: 0x52110a, emissiveIntensity: 0.2, roughness: 0.62, metalness: 0.04, side: THREE.DoubleSide }),
    heroSkin: std({ color: 0xe6b58d, roughness: 0.65, metalness: 0.02 }),
    wingCanvas: std({ color: PALETTE.wingCanvas, map: sailTex, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide }),
    cloudMat: std({ color: 0xffffff, emissive: 0xc2ebff, emissiveIntensity: 0.22, roughness: 0.92, metalness: 0.0, transparent: true, opacity: 0.88 }),
  };
}
