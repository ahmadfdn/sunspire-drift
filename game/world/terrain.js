// Authoritative mathematical heightfield and biome sampler shared by 3D terrain, physics, and 2D maps.
import { fbm2D } from '../core/random.js';
import { WORLD_CONFIG } from '../core/config.js';
import { BIOMES, CAUSEWAYS } from './biomes.js';

function smoothStep(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function sampleIslandElevation(x, z, seed = WORLD_CONFIG.defaultSeed) {
  let maxH = -5.5, dominant = null, domW = 0;
  for (let i = 0; i < BIOMES.length; i += 1) {
    const b = BIOMES[i], dx = x - b.cx, dz = z - b.cz, dist = Math.hypot(dx, dz), ang = Math.atan2(dz, dx);
    const effR = b.radius * (1 + 0.14 * Math.sin(ang * 3 + i * 1.7) + 0.08 * Math.cos(ang * 5 - i));
    if (dist < effR * 1.25) {
      const cliff = 1 - smoothStep(0.56, 1.04, dist / effR);
      const raw = b.baseElevation * cliff, st = b.id === 'storm' ? 4.2 : 3.6;
      const stepped = Math.floor(raw / st) * st + smoothStep(0.18, 0.85, (raw % st) / st) * st;
      let h = stepped + (fbm2D(x * 0.022, z * 0.022, seed + i * 31, 3) - 0.5) * (b.id === 'storm' ? 6.5 : 3.4) * cliff;
      if (b.id === 'windmill') {
        const sf = 1 - smoothStep(8, 22, Math.hypot(x + 98, z - 76)); h = h * (1 - sf * 0.72) + 21.8 * sf * 0.72;
        const af = 1 - smoothStep(6, 16, Math.hypot(x + 66, z - 48)); h = h * (1 - af * 0.75) + 19.6 * af * 0.75;
      } else if (b.id === 'sunspire') {
        const pf = 1 - smoothStep(14, 28, dist); h = h * (1 - pf * 0.8) + 15.2 * pf * 0.8;
      } else if (b.id === 'storm') {
        h += Math.abs(fbm2D(x * 0.045, z * 0.045, seed + 211, 2) - 0.5) * 14 * cliff;
      }
      if (h > maxH) maxH = h;
      if (cliff > domW) { domW = cliff; dominant = b; }
    }
  }
  for (let i = 0; i < CAUSEWAYS.length; i += 1) {
    const c = CAUSEWAYS[i], d = segDist(x, z, c.ax, c.az, c.bx, c.bz);
    if (d < c.width * 1.4) {
      const ch = -2.2 + (c.height + 2.2) * (1 - smoothStep(c.width * 0.55, c.width * 1.35, d));
      if (ch > maxH) maxH = ch;
    }
  }
  return { height: maxH, biome: dominant };
}

export function sampleTowerSurface(x, z, currentY) {
  const r = Math.hypot(x, z);
  if (r <= WORLD_CONFIG.summitRadius + 1.5 && currentY >= WORLD_CONFIG.summitHeight - 4.5) return WORLD_CONFIG.summitHeight;
  if (r >= 9 && r <= 18.5 && currentY >= 40 && currentY <= 48) return 44.0;
  if (r >= 13 && r <= 20.5) {
    const rampY = 15.2 + ((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 29.0;
    if (Math.abs(currentY - rampY) < 4.5) return rampY;
  }
  return -999;
}

export function sampleHeight(x, z, currentY = 30) {
  return Math.max(sampleIslandElevation(x, z).height, sampleTowerSurface(x, z, currentY));
}

export function sampleBiome(x, z) {
  const res = sampleIslandElevation(x, z);
  if (res.biome && res.height > 1.0) return res.biome;
  let nearest = BIOMES[0], bestD = Infinity;
  for (let i = 0; i < BIOMES.length; i += 1) {
    const d = Math.hypot(x - BIOMES[i].cx, z - BIOMES[i].cz) - BIOMES[i].radius;
    if (d < bestD) { bestD = d; nearest = BIOMES[i]; }
  }
  return bestD > 26 ? { id: 'sea', name: 'Azure Drift Sea', hazard: false, colorHex: '#16b8be' } : nearest;
}

export function sampleNormal(x, z) {
  const e = 1.2;
  const nx = sampleIslandElevation(x - e, z).height - sampleIslandElevation(x + e, z).height;
  const nz = sampleIslandElevation(x, z - e).height - sampleIslandElevation(x, z + e).height;
  const ny = 2 * e, l = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / l, y: ny / l, z: nz / l };
}
