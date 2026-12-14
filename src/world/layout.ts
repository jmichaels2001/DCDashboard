// The map of Washington, as data, on an isometric tile grid.
// x runs east (screen lower-right), y runs south (screen lower-left). One tile = 32 x 16 px.
// Ground is painted by rectangles (later entries win); scenery is a list of placed props.
// To move a road or a park, edit a line here: nothing else needs to change.

export const TW = 32, TH = 16;
export const COLS = 72, ROWS = 48;
const TOP = 280;                                   // headroom for the tallest sprites at the back

export const WORLD_W = (COLS + ROWS) * (TW / 2);
export const WORLD_H = (COLS + ROWS) * (TH / 2) + TOP + 40;

// Screen position of a tile corner (fractional tiles allowed).
export const iso = (tx: number, ty: number): [number, number] => [ROWS * (TW / 2) + (tx - ty) * (TW / 2), TOP + (tx + ty) * (TH / 2)];

export type Ground = 'grass' | 'lawn' | 'gravel' | 'sidewalk' | 'plaza' | 'cobble' | 'road' | 'water' | 'pool' | 'dirt';
type Rect = [Ground, number, number, number, number];          // terrain, x, y, w, h (tiles)

// The Potomac's east bank: straight in the north, bending east toward the south.
export const riverX = (y: number) => (y < 18 ? 2 : Math.round(2 + (y - 18) * 0.6));
const RIVER = 5;
const BRIDGE_Y = [23, 24];

const mapped: Rect[] = [
  // East-west avenues.
  ['road', 0, 17, 56, 2],         // Constitution Ave
  ['road', 0, 29, 56, 2],         // Independence Ave
  ['road', 33, 11, 22, 2],        // Pennsylvania Ave
  ['road', 0, 44, COLS, 2],       // Maine Ave
  ['road', 0, BRIDGE_Y[0], 14, 2],// Memorial Bridge
  // North-south streets.
  ['road', 18, 0, 2, 17], ['road', 32, 0, 2, 17], ['road', 38, 31, 2, 13], ['road', 47, 0, 2, 11],
  ['road', 52, 31, 2, 13], ['road', 67, 0, 2, 44], ['road', 8, 0, 2, 17],

  // Lafayette Square, the White House grounds and the Ellipse.
  ['plaza', 20, 0, 12, 3], ['gravel', 20, 3, 12, 1],
  ['lawn', 20, 4, 12, 13], ['gravel', 20, 12, 12, 1], ['gravel', 20, 16, 12, 1], ['gravel', 25, 12, 2, 5],

  // The National Mall.
  ['lawn', 13, 19, 43, 10],
  ['gravel', 13, 19, 43, 1], ['gravel', 13, 28, 43, 1],
  ['plaza', 13, 20, 7, 8],                                   // Lincoln Memorial
  ['pool', 20, 22, 10, 3],                                   // Reflecting Pool
  ['plaza', 31, 20, 6, 8],                                   // Monument grounds
  ['gravel', 37, 23, 19, 1], ['gravel', 44, 20, 1, 8],

  // Capitol grounds and the Supreme Court plaza.
  ['lawn', 56, 13, 11, 22], ['plaza', 55, 20, 2, 8], ['gravel', 56, 13, 11, 1], ['gravel', 56, 34, 11, 1],
  ['plaza', 59, 4, 8, 9],

  // Eastern Market-style square south of the Capitol.
  ['cobble', 55, 36, 11, 7],

  // Plaza in front of the Treasury.
  ['plaza', 33, 2, 6, 9],
];

// Roads that reach the edge of the mapped area carry on into the city around it.
const EDGE = 80;
export const rects: Rect[] = mapped.map(([g, x, y, w, h]): Rect => {
  if (g !== 'road') return [g, x, y, w, h];
  const [x0, y0] = [x === 0 ? -EDGE : x, y === 0 ? -EDGE : y];
  return [g, x0, y0, (x + w === COLS ? x + w + EDGE : x + w) - x0, (y + h === ROWS ? y + h + EDGE : y + h) - y0];
});

// Every tile that shows on screen: the mapped area plus the plain city around it, out to the
// edges of the world rectangle so the map never ends in empty space.
export function eachTile(fn: (x: number, y: number) => void) {
  for (let y = -COLS; y < ROWS + COLS; y++) for (let x = -ROWS; x < COLS + ROWS; x++) {
    const [sx, sy] = iso(x, y);
    if (sx + TW / 2 > 0 && sx - TW / 2 < WORLD_W && sy + TH > 0 && sy < WORLD_H) fn(x, y);
  }
}
export const inMap = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

// Tidal Basin: an oval pond south of the Monument.
const inBasin = (x: number, y: number) => ((x + 0.5 - 28) / 4.8) ** 2 + ((y + 0.5 - 36) / 3.6) ** 2 <= 1;

const inRect = (x: number, y: number, [, rx, ry, w, h]: Rect) => x >= rx && x < rx + w && y >= ry && y < ry + h;
export const isRiver = (x: number, y: number) => x >= riverX(y) && x < riverX(y) + RIVER && !BRIDGE_Y.includes(y);

// Outside the mapped area, a plain street grid breaks the city into blocks.
const gridStreet = (x: number, y: number) => !inMap(x, y) && ((x + EDGE) % 9 < 2 || (y + EDGE) % 8 < 2);

function rawGround(x: number, y: number): Ground {
  let g: Ground = gridStreet(x, y) && x >= riverX(y) + RIVER ? 'road' : 'grass';
  for (const r of rects) if (inRect(x, y, r)) g = r[0];
  if (isRiver(x, y) || inBasin(x, y)) g = 'water';
  return g;
}

// Sidewalks line every road.
export function groundAt(x: number, y: number): Ground {
  const g = rawGround(x, y);
  if (g === 'grass' || g === 'lawn') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rawGround(x + dx, y + dy) === 'road') return 'sidewalk';
  return g;
}

export const roads = rects.filter((r) => r[0] === 'road').map(([, x, y, w, h]) => ({ x, y, w, h, horizontal: w > h }));

// Which part of town a tile is in, to choose what kind of buildings fill it.
export type District = 'downtown' | 'foggy' | 'hill' | 'southwest' | 'arlington' | 'park';
export function district(x: number, y: number): District {
  if (x < riverX(y)) return 'arlington';
  if (!inMap(x, y)) { const d = district(Math.min(COLS - 1, Math.max(0, x)), Math.min(ROWS - 1, Math.max(0, y))); return d === 'park' ? 'hill' : d; }
  if (x >= 69) return 'hill';
  if (y < 17) return x < 18 ? 'foggy' : 'downtown';
  if (y > 30) return 'southwest';
  return 'park';
}

// Placed scenery, in tiles. Voxel sprites sit with their model origin on (x, y).
export type Prop = { sprite: string; x: number; y: number; anim?: boolean };

const ring = (cx: number, cy: number, rx: number, ry: number, n: number, sprite: (i: number) => string): Prop[] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { sprite: sprite(i), x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }; });
const row = (x0: number, y0: number, dx: number, dy: number, n: number, sprite: (i: number) => string): Prop[] =>
  Array.from({ length: n }, (_, i) => ({ sprite: sprite(i), x: x0 + dx * i, y: y0 + dy * i }));

export const scenery: Prop[] = [
  { sprite: 'lincoln', x: 14, y: 21 },
  { sprite: 'monument', x: 33.4, y: 23.4 },
  { sprite: 'flag-ring', x: 32.25, y: 22.25 },
  { sprite: 'jefferson', x: 26.3, y: 40.2 },
  { sprite: 'fountain', x: 25.2, y: 13.6, anim: true },
  { sprite: 'fountain', x: 25.2, y: 0.6, anim: true },
  { sprite: 'fountain', x: 60, y: 38.6, anim: true },
  // Cherry trees around the Tidal Basin.
  ...ring(27.6, 35.6, 6.2, 5, 18, (i) => `tree-cherry-${i % 2}`),
  // Elms along both Mall walks, lamps and benches between them.
  ...row(37.5, 18.9, 1.6, 0, 12, (i) => `tree-elm-${i % 3}`), ...row(37.5, 28.3, 1.6, 0, 12, (i) => `tree-elm-${(i + 1) % 3}`),
  ...row(38.2, 20.1, 3.2, 0, 6, () => 'lamp'), ...row(38.6, 27.2, 3.2, 0, 6, () => 'bench'),
  ...row(20.2, 21.1, 2, 0, 5, (i) => `tree-elm-${i % 3}`), ...row(20.2, 25.3, 2, 0, 5, (i) => `tree-elm-${(i + 2) % 3}`),
  // Food trucks lined up on the Mall walks.
  ...row(46, 19.15, 2, 0, 4, (i) => `truck-x-${i % 3}`), ...row(46.8, 27.85, 2.4, 0, 3, (i) => `truck-x-${(i + 1) % 3}`),
  // Ellipse and Lafayette Square.
  ...ring(25.6, 14, 5.2, 1.8, 10, (i) => `tree-oak-${i % 3}`),
  ...row(20.5, 5, 0, 1.4, 5, (i) => `tree-oak-${i % 3}`), ...row(30.8, 5, 0, 1.4, 5, (i) => `tree-oak-${(i + 1) % 3}`),
  ...row(21, 1.4, 1.5, 0, 7, (i) => (i % 2 ? 'bench' : 'flowerbed')),
  // Capitol grounds.
  ...row(56.3, 14.5, 0, 1.6, 4, (i) => `tree-oak-${i % 3}`), ...row(56.3, 28.5, 0, 1.6, 4, (i) => `tree-oak-${(i + 2) % 3}`),
  ...row(65.4, 14.5, 0, 1.8, 11, (i) => `tree-elm-${i % 3}`),
  // Market square: stalls and café tables.
  ...row(55.6, 36.6, 1.4, 0, 6, (i) => `stall-${i % 4}`), ...row(55.8, 41.2, 1.5, 0, 6, (i) => `stall-${(i + 2) % 4}`),
  ...row(56, 38.4, 1.7, 0, 5, (i) => `umbrella-${i % 4}`), ...row(56.6, 39.8, 1.7, 0, 5, (i) => `umbrella-${(i + 1) % 4}`),
];
