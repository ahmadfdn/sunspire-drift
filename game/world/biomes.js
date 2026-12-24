// Declarative biome definitions and archipelago geometry descriptors.
// Shared across terrain sampling, 3D landmark builders, storm hazards, and minimap rendering.

export const BIOMES = Object.freeze([
  {
    id: 'sunspire',
    name: 'Sunspire Isle',
    cx: 0,
    cz: 0,
    radius: 38,
    baseElevation: 15,
    colorHex: '#e0b35c',
    mapFill: '#e6be6c',
    accent: '#ffd15c',
    hazard: false,
  },
  {
    id: 'windmill',
    name: 'Windmill Cliffs',
    cx: -92,
    cz: 72,
    radius: 54,
    baseElevation: 21,
    colorHex: '#4ca94b',
    mapFill: '#5bb456',
    accent: '#f4c44e',
    hazard: false,
  },
  {
    id: 'glass',
    name: 'Glass Forest',
    cx: -102,
    cz: -74,
    radius: 50,
    baseElevation: 25,
    colorHex: '#25b59c',
    mapFill: '#33c3aa',
    accent: '#42f5ef',
    hazard: false,
  },
  {
    id: 'storm',
    name: 'Storm Spire',
    cx: 104,
    cz: -72,
    radius: 52,
    baseElevation: 31,
    colorHex: '#4b4563',
    mapFill: '#5a5275',
    accent: '#ff6438',
    hazard: true,
  },
  {
    id: 'temple',
    name: 'Sun Temple Ruins',
    cx: 96,
    cz: 74,
    radius: 50,
    baseElevation: 20,
    colorHex: '#d99e4e',
    mapFill: '#dfb062',
    accent: '#ffae2b',
    hazard: false,
  },
]);

export const CAUSEWAYS = Object.freeze([
  // Low stone sandbars / causeways enabling on-foot & skiff crossings between islands
  { ax: -52, az: 42, bx: -26, bz: 20, width: 9.5, height: 3.4 },
  { ax: 52, az: 44, bx: 24, bz: 20, width: 9.0, height: 3.4 },
  { ax: -62, az: -42, bx: -24, bz: -18, width: 8.5, height: 3.2 },
  { ax: 60, az: -40, bx: 24, bz: -18, width: 8.5, height: 3.2 },
  { ax: -96, az: 24, bx: -100, bz: -26, width: 8.0, height: 2.8 },
  { ax: 96, az: 26, bx: 100, bz: -24, width: 8.0, height: 2.8 },
]);

export function getBiomeById(id) {
  for (let i = 0; i < BIOMES.length; i += 1) {
    if (BIOMES[i].id === id) return BIOMES[i];
  }
  return BIOMES[0];
}
