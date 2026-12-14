// The map of Washington, as data. Ground is a grid of 16px tiles described by painted rectangles
// (later entries win); scenery is a list of placed sprites. North is up, the Potomac is on the left.
// To move a road or a park, edit a line here: nothing else needs to change.

export const TILE = 16;
export const COLS = 96;
export const ROWS = 60;

export type Ground = 'grass' | 'lawn' | 'gravel' | 'sidewalk' | 'plaza' | 'road' | 'water' | 'pool';
type Rect = [Ground, number, number, number, number];   // terrain, x, y, w, h (tiles)

// The river's west bank, per row: straight in the north, bending east toward the south.
export const riverX = (y: number) => (y < 26 ? 3 : Math.round(3 + (y - 26) * 0.7));
const RIVER_WIDTH = 6;

const rects: Rect[] = [
  // Avenues and streets (east-west first, then north-south).
  ['road', 0, 24, COLS, 2],      // Constitution Ave
  ['road', 0, 39, COLS, 2],      // Independence Ave
  ['road', 57, 13, 39, 2],       // Pennsylvania Ave
  ['road', 0, 54, COLS, 2],      // Maine Ave
  ['road', 34, 0, 2, 24],        // 17th St
  ['road', 55, 0, 2, 41],        // 15th St
  ['road', 20, 0, 2, 24],        // 23rd St
  ['road', 77, 41, 2, 19],       // 7th St SW
  ['road', 92, 0, 2, 24],        // 1st St NE

  // Lafayette Square and the Ellipse around the White House.
  ['plaza', 36, 0, 19, 4],
  ['lawn', 38, 14, 16, 10],
  ['gravel', 38, 14, 16, 1], ['gravel', 38, 23, 16, 1], ['gravel', 38, 14, 1, 10], ['gravel', 53, 14, 1, 10],

  // The National Mall: Lincoln Memorial to the Capitol.
  ['lawn', 22, 27, 53, 11],
  ['gravel', 22, 27, 53, 1], ['gravel', 22, 37, 53, 1],
  ['gravel', 22, 28, 1, 9], ['gravel', 42, 28, 1, 9], ['gravel', 53, 28, 1, 9], ['gravel', 64, 28, 1, 9],
  ['pool', 30, 31, 11, 3],                                  // Reflecting Pool
  ['plaza', 45, 29, 6, 7],                                  // Monument grounds
  ['lawn', 74, 26, 22, 13],                                 // Capitol grounds
  ['plaza', 74, 30, 3, 6], ['gravel', 74, 37, 22, 1], ['gravel', 74, 26, 22, 1],
  ['plaza', 82, 37, 8, 2],                                  // Capitol east front
  ['plaza', 84, 15, 6, 3],                                  // Supreme Court plaza
  ['plaza', 22, 28, 8, 8],                                  // Lincoln Memorial steps
  ['road', 3, 31, 19, 2],                                   // Memorial Bridge
];

// Tidal Basin: an oval pond south of the Monument.
const inBasin = (x: number, y: number) => ((x - 46) / 6.5) ** 2 + ((y - 47) / 4.5) ** 2 <= 1;

export function groundAt(x: number, y: number): Ground {
  let g: Ground = 'grass';
  for (const [t, rx, ry, w, h] of rects) if (x >= rx && x < rx + w && y >= ry && y < ry + h) g = t;
  const r = riverX(y);
  if (x >= r && x < r + RIVER_WIDTH && !(g === 'road' && y >= 31 && y <= 32)) g = 'water';
  if (inBasin(x, y)) g = 'water';
  // Sidewalks line every road.
  if (g === 'grass' || g === 'lawn') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (rawRoad(x + dx, y + dy)) return 'sidewalk';
  }
  return g;
}

// Roads as rectangles, for lane markings and traffic. Wider than tall = east-west.
export const roads = rects.filter(([t]) => t === 'road').map(([, x, y, w, h]) => ({ x, y, w, h, horizontal: w > h }));

const rawRoad = (x: number, y: number) => rects.some(([t, rx, ry, w, h]) => t === 'road' && x >= rx && x < rx + w && y >= ry && y < ry + h)
  && !(x >= riverX(y) && x < riverX(y) + RIVER_WIDTH && !(y >= 31 && y <= 32));

// Placed scenery. Positions are in tiles; the sprite's bottom-centre sits on that point.
export type Prop = { sprite: string; x: number; y: number; anim?: boolean };

export const scenery: Prop[] = [
  { sprite: 'lincoln', x: 26, y: 34.5 },
  { sprite: 'monument', x: 48, y: 34 },
  { sprite: 'flagRing', x: 48, y: 35.2 },
  { sprite: 'fountain', x: 46, y: 21, anim: true },
  { sprite: 'fountain', x: 85, y: 38.6, anim: true },
  { sprite: 'fountain', x: 45.5, y: 3, anim: true },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ sprite: 'flowerbed', x: 39.5 + i * 2.4, y: 19 })),
  // Cherry trees around the Tidal Basin.
  ...Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return { sprite: 'treeCherry', x: 46 + Math.cos(a) * 8.5, y: 47.8 + Math.sin(a) * 6 };
  }),
  // Rows of elms along the Mall walks.
  ...Array.from({ length: 24 }, (_, i) => ({ sprite: i % 3 ? 'tree' : 'treeDeep', x: 24 + i * 2.1, y: 27.6 })),
  ...Array.from({ length: 24 }, (_, i) => ({ sprite: i % 3 ? 'treeDeep' : 'tree', x: 25 + i * 2.1, y: 38 })).filter((p) => p.x < 74),
  // Trees framing the Capitol grounds.
  ...[76, 78, 93, 95].flatMap((x) => [28, 31, 34].map((y) => ({ sprite: 'treeDeep', x, y: y + 1 }))),
  // Lamps and benches along the Mall.
  ...Array.from({ length: 12 }, (_, i) => ({ sprite: 'lamp', x: 27 + i * 4.2, y: 28.2 })),
  ...Array.from({ length: 10 }, (_, i) => ({ sprite: 'bench', x: 29 + i * 4.2, y: 37.6 })),
];
