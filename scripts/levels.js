// All blocks you can play: how deep, and in which shape. To add a shape, add a line to SHAPES.

// Deeper is harder. `mines`: which part of the cubes is a mine. `clever: false` makes blocks where looking at one number at a time is always
// enough. The others sometimes need two numbers compared. The names and depths are those of the real sea.
export const ZONES = [
  { id: 'sunlight', name: 'Sunlight', from: 0, to: 200, mines: 0.08, clever: false },
  { id: 'twilight', name: 'Twilight', from: 200, to: 1000, mines: 0.09, clever: true },
  { id: 'midnight', name: 'Midnight', from: 1000, to: 4000, mines: 0.105, clever: true },
  { id: 'abyss', name: 'Abyss', from: 4000, to: 6000, mines: 0.125, clever: true },
];

// `sizes`: how many cubes wide and high, for each of the four zones. `inside(x, y, z)` says whether there is a cube at a place;
// all three go from -1 to 1, with y up. Things that are 5, 8 or 11 cubes thick often end in a coin flip, because of the way
// numbers add up. 4, 6, 7, 9 and 10 are fine.
export const SHAPES = [
  { id: 'cube', name: 'Cube', sizes: [[6, 6], [7, 7], [9, 9], [10, 10]], inside: () => true },
  { id: 'ball', name: 'Pearl', sizes: [[7, 7], [9, 9], [11, 11], [12, 12]], inside: (x, y, z) => x * x + y * y + z * z <= 1 },
  { id: 'pyramid', name: 'Pyramid', sizes: [[10, 6], [12, 7], [15, 9], [17, 10]], inside: (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) <= 1.02 - (y + 1) * 0.475 },
  { id: 'ring', name: 'Lifebuoy', sizes: [[10, 4], [12, 4], [16, 4], [17, 6]], inside: (x, y, z) => ((Math.hypot(x, z) - 0.68) / 0.36) ** 2 + y * y * 0.8 <= 1 },
  { id: 'tree', name: 'Tree', sizes: [[10, 13], [11, 14], [14, 18], [16, 20]], inside: tree },
];

/** Three skirts of branches on a trunk. */
function tree(x, y, z) {
  const up = (y + 1) / 2, away = Math.hypot(x, z);
  if (up < 0.14) return away < 0.3;
  const high = (up - 0.14) / 0.86, skirt = (high * 3) % 1;
  return away <= (1 - high) * 0.75 + (1 - skirt) * 0.28;
}

/** The places of all cubes of a shape, as a list of [x, y, z] in whole steps. `zone` is 0 to 3. */
export function placesOf(shape, zone) {
  const [wide, tall] = shape.sizes[zone], places = [];
  for (let y = 0; y < tall; y++) for (let z = 0; z < wide; z++) for (let x = 0; x < wide; x++) {
    if (shape.inside((x + 0.5) / wide * 2 - 1, (y + 0.5) / tall * 2 - 1, (z + 0.5) / wide * 2 - 1)) places.push([x, y, z]);
  }
  return places;
}
