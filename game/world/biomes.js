// Declarative biome definitions and causeway descriptors shared by terrain, landmarks, and maps.
export const BIOMES = Object.freeze([
  ['sunspire', 'Sunspire Isle', 0, 0, 38, 15],
  ['windmill', 'Windmill Cliffs', -92, 72, 54, 21],
  ['glass', 'Glass Forest', -102, -74, 50, 25],
  ['storm', 'Storm Spire', 104, -72, 52, 31],
  ['temple', 'Sun Temple Ruins', 96, 74, 50, 20],
].map(([id, name, cx, cz, radius, baseElevation]) => ({ id, name, cx, cz, radius, baseElevation })));

export const CAUSEWAYS = Object.freeze([
  [-52, 42, -26, 20, 9.5, 3.4], [52, 44, 24, 20, 9.0, 3.4], [-62, -42, -24, -18, 8.5, 3.2],
  [60, -40, 24, -18, 8.5, 3.2], [-96, 24, -100, -26, 8.0, 2.8], [96, 26, 100, -24, 8.0, 2.8],
].map(([ax, az, bx, bz, width, height]) => ({ ax, az, bx, bz, width, height })));

export function getBiomeById(id) {
  return BIOMES.find((b) => b.id === id) || BIOMES[0];
}
