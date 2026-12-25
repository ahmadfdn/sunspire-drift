// Deterministic Mulberry32 seeded PRNG and smooth 2D value/FBM noise.
export function createSeededRandom(seed = 42) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2D(ix, iz, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul((h ^ (h >>> 13)) >>> 0, 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function valueNoise2D(x, z, seed = 42) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = (x - ix) * (x - ix) * (3 - 2 * (x - ix)), fz = (z - iz) * (z - iz) * (3 - 2 * (z - iz));
  const ab = hash2D(ix, iz, seed) + (hash2D(ix + 1, iz, seed) - hash2D(ix, iz, seed)) * fx;
  const cd = hash2D(ix, iz + 1, seed) + (hash2D(ix + 1, iz + 1, seed) - hash2D(ix, iz + 1, seed)) * fx;
  return ab + (cd - ab) * fz;
}
export function fbm2D(x, z, seed = 42, octaves = 3) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i += 1) { sum += valueNoise2D(x * freq, z * freq, seed + i * 97) * amp; norm += amp; amp *= 0.5; freq *= 2.02; }
  return sum / norm;
}
