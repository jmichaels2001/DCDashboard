// Landmarks as voxel models. Facades that matter face +y (screen lower-left) or +x (lower-right),
// the two sides the isometric camera sees. 8 voxels = 1 map tile.

import { Vox } from '../voxel.ts';

const MARBLE = '#f3eee2', MARBLE_D = '#ddd5c4', SHADE = '#b9ae98', ROOF = '#c3c9d4', ROOF_D = '#9aa2b3';
const LIME = '#ecd6ac', GLASS = '#41689f', DOOR = '#3a2f3a', BRONZE = '#6b5a48', TILE = '#cf6a45', TILE_D = '#a94d33';

// A row of round-ish columns in front of a shadowed recess, along the +y face (dir 'y') or +x face (dir 'x').
function colonnade(m: Vox, dir: 'x' | 'y', at: number, from: number, to: number, z0: number, h: number, step = 3) {
  for (let i = from; i < to; i++) {
    const col = (i - from) % step === 0;
    for (let z = z0; z < z0 + h; z++) {
      const [x, y] = dir === 'y' ? [i, at] : [at, i];
      if (col) m.set(x, y, z, z === z0 + h - 1 || z === z0 ? MARBLE : MARBLE_D);
    }
    // recessed wall two voxels behind
    const [rx, ry] = dir === 'y' ? [i, at - 2] : [at - 2, i];
    for (let z = z0; z < z0 + h; z++) m.set(rx, ry, z, (i % 4 === 1 && z > z0 + 1 && z < z0 + h - 3) ? GLASS : SHADE);
  }
  // entablature
  for (let i = from - 1; i <= to; i++) for (let k = 0; k < 3; k++) {
    const [x, y] = dir === 'y' ? [i, at - k] : [at - k, i];
    m.set(x, y, z0 + h, MARBLE); m.set(x, y, z0 + h + 1, k === 0 ? MARBLE_D : MARBLE);
  }
}

// Triangular pediment above a colonnade.
function pediment(m: Vox, dir: 'x' | 'y', at: number, from: number, to: number, z0: number) {
  const mid = (from + to) / 2, half = (to - from) / 2;
  for (let i = from - 1; i <= to; i++) {
    const hgt = Math.max(0, Math.round((half + 1 - Math.abs(i - mid)) * 0.38));
    for (let z = z0; z < z0 + hgt; z++) for (let k = 0; k < 3; k++) {
      const [x, y] = dir === 'y' ? [i, at - k] : [at - k, i];
      m.set(x, y, z, z === z0 + hgt - 1 ? MARBLE : (k === 0 && Math.abs(i - mid) < half * 0.5 && z > z0) ? MARBLE_D : MARBLE);
    }
  }
}

function steps(m: Vox, dir: 'x' | 'y', at: number, from: number, to: number, n: number) {
  for (let s = 0; s < n; s++) for (let i = from; i < to; i++) {
    const [x, y] = dir === 'y' ? [i, at + s] : [at + s, i];
    for (let z = 0; z < n - s; z++) m.set(x, y, z, (n - s + z) % 2 ? MARBLE : MARBLE_D);
  }
}

function balustrade(m: Vox, x0: number, y0: number, w: number, d: number, z: number) {
  for (let x = x0; x < x0 + w; x++) for (let y = y0; y < y0 + d; y++) {
    const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + d - 1;
    if (edge && (x + y) % 2 === 0) m.set(x, y, z, MARBLE);
  }
}

// Windows punched into a wall face, with a light sill under each.
function windowRow(m: Vox, dir: 'x' | 'y', at: number, from: number, to: number, z: number, every = 3, glow = 0.4, seed = 1) {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = from; i < to; i += every) {
    const lit = rand() < glow;
    const [x, y] = dir === 'y' ? [i, at] : [at, i];
    m.set(x, y, z, GLASS, lit); m.set(x, y, z + 1, GLASS, lit);
    m.set(x, y, z - 1, MARBLE);
  }
}

const flagpole = (m: Vox, x: number, y: number, z: number, h = 8) => { for (let k = 0; k < h; k++) m.set(x, y, z + k, '#4a4458'); };

// --- The Capitol: long axis north-south (y), east front facing +x. -----------------------------
export function capitol() {
  const m = new Vox();
  // Terrace and wings.
  m.box(0, 0, 0, 52, 120, 2, MARBLE_D);
  for (const [y0, y1] of [[4, 40], [80, 116]]) {
    m.box(8, y0, 2, 36, y1 - y0, 18, MARBLE);
    m.box(9, y0 + 1, 20, 34, y1 - y0 - 2, 1, ROOF);
    balustrade(m, 8, y0, 36, y1 - y0, 20);
    for (const z of [5, 10, 15]) { windowRow(m, 'x', 43, y0 + 2, y1 - 1, z, 3, 0.35, y0 + z); windowRow(m, 'y', y1 - 1, 10, 43, z, 3, 0.35, z); }
    colonnade(m, 'x', 47, y0 + 10, y1 - 10, 2, 14, 3);
    pediment(m, 'x', 47, y0 + 10, y1 - 10, 18);
    steps(m, 'x', 48, y0 + 12, y1 - 12, 3);
  }
  // Centre block.
  m.box(4, 36, 2, 40, 48, 22, MARBLE);
  m.box(5, 37, 24, 38, 46, 1, ROOF);
  balustrade(m, 4, 36, 40, 48, 24);
  for (const z of [6, 12, 18]) windowRow(m, 'x', 43, 38, 83, z, 3, 0.4, 40 + z);
  colonnade(m, 'x', 49, 46, 74, 2, 17, 3);
  pediment(m, 'x', 49, 46, 74, 21);
  steps(m, 'x', 50, 48, 72, 4);
  // Dome: drum with a ring of columns, the dome itself with ribs, the lantern and the statue.
  const cx = 24, cy = 60;
  m.cyl(cx, cy, 25, 17, 3, MARBLE);
  m.cyl(cx, cy, 28, 15, 12, (x, y, z) => {
    const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx), ring = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > 13.5;
    if (!ring) return MARBLE_D;
    const pillar = Math.round((a / Math.PI) * 18) % 2 === 0;
    return z === 39 ? MARBLE : pillar ? MARBLE : SHADE;
  });
  m.cyl(cx, cy, 40, 14, 2, MARBLE);
  m.cyl(cx, cy, 42, 12.5, 5, (x, y, z) => (Math.round(Math.atan2(y + 0.5 - cy, x + 0.5 - cx) * 6) % 2 && z % 3 === 1 ? GLASS : MARBLE));
  m.dome(cx, cy, 47, 12.5, 14, (x, y) => (Math.round(Math.atan2(y + 0.5 - cy, x + 0.5 - cx) * 5) % 3 === 0 ? MARBLE_D : MARBLE));
  m.cyl(cx, cy, 60, 3, 5, (x, y, z) => (z === 62 && (x + y) % 2 ? SHADE : MARBLE));
  m.dome(cx, cy, 65, 3, 2, MARBLE);
  m.box(cx, cy, 66, 1, 1, 4, BRONZE);
  flagpole(m, 40, 116, 21, 9);
  return m;
}

// --- The White House: long axis east-west (x), south portico bulging toward +y. ----------------
export function whiteHouse() {
  const m = new Vox();
  m.box(0, 0, 0, 84, 34, 1, MARBLE_D);
  // Low wings with colonnades.
  for (const [x0, x1] of [[0, 16], [68, 84]]) {
    m.box(x0, 6, 1, x1 - x0, 14, 7, MARBLE); m.box(x0, 6, 8, x1 - x0, 14, 1, ROOF);
    colonnade(m, 'y', 22, x0 + 1, x1 - 1, 1, 6, 2);
  }
  // Residence.
  m.box(14, 2, 1, 56, 22, 17, MARBLE);
  m.box(15, 3, 18, 54, 20, 1, MARBLE_D);
  for (let i = 0; i < 4; i++) m.box(17 + i, 5 + i, 19 + i, 50 - i * 2, 14 - i * 2, 1, i % 2 ? ROOF : ROOF_D);   // low hipped roof
  for (const x of [22, 60]) m.box(x, 8, 19, 3, 3, 6, MARBLE_D);                                      // chimneys
  balustrade(m, 14, 2, 56, 22, 18);
  for (const z of [4, 11]) { windowRow(m, 'y', 23, 16, 34, z, 3, 0.5, z); windowRow(m, 'y', 23, 51, 69, z, 3, 0.5, z + 9); windowRow(m, 'x', 69, 4, 23, z, 3, 0.5, z + 3); }
  // South portico: a half-ring of columns under a round balcony.
  const cx = 42, cy = 23;
  for (let a = 0; a <= Math.PI; a += Math.PI / 10) {
    const x = Math.round(cx + Math.cos(a) * 9), y = Math.round(cy + Math.sin(a) * 7);
    for (let z = 1; z < 15; z++) m.set(x, y, z, z === 1 || z === 14 ? MARBLE : MARBLE_D);
  }
  m.fill(cx - 10, cy, 15, 21, 9, 2, (x, y) => ((x - cx) / 10) ** 2 + ((y - cy) / 8) ** 2 <= 1, MARBLE);
  m.fill(cx - 10, cy, 17, 21, 9, 1, (x, y) => ((x - cx) / 10) ** 2 + ((y - cy) / 8) ** 2 <= 1 && ((x - cx) / 10) ** 2 + ((y - cy) / 8) ** 2 > 0.7 && (x + y) % 2 === 0, MARBLE);
  for (let x = 38; x < 47; x++) for (let z = 1; z < 13; z++) m.set(x, 23, z, z < 9 && x > 40 && x < 44 ? DOOR : SHADE);
  steps(m, 'y', 31, 36, 48, 2);
  flagpole(m, 42, 12, 23, 10);
  return m;
}

// --- The Supreme Court: a marble temple facing +y. ---------------------------------------------
export function supremeCourt() {
  const m = new Vox();
  m.box(0, 0, 0, 48, 44, 2, MARBLE_D);
  m.box(4, 2, 2, 40, 34, 22, MARBLE);
  m.box(5, 3, 24, 38, 32, 1, MARBLE_D);
  for (let i = 0; i < 4; i++) m.box(7 + i, 5 + i, 25 + i, 34 - i * 2, 28 - i * 2, 1, i % 2 ? ROOF : ROOF_D);
  for (const z of [7, 14]) windowRow(m, 'x', 43, 4, 34, z, 3, 0.3, z);
  colonnade(m, 'y', 39, 8, 40, 2, 18, 4);
  pediment(m, 'y', 39, 8, 40, 22);
  steps(m, 'y', 40, 6, 42, 4);
  for (const x of [6, 41]) m.box(x, 40, 2, 2, 2, 3, MARBLE_D);                                      // seated statues
  flagpole(m, 24, 14, 29, 9);
  return m;
}

// --- Federal office buildings ------------------------------------------------------------------
type OfficeStyle = { wall: string; trim: string; roof: 'flat' | 'hip'; colonnade?: 'x' | 'y'; floors: number; w: number; d: number; seed: number };

export function office({ wall, trim, roof, colonnade: colDir, floors, w, d, seed }: OfficeStyle) {
  const m = new Vox();
  const h = floors * 5 + 2;
  m.box(0, 0, 0, w, d, 1, MARBLE_D);
  m.box(1, 1, 1, w - 2, d - 2, h, (x, y, z) => (z === h || z === 1 ? trim : wall));
  m.box(0, 0, h + 1, w, d, 1, trim);                                                                 // cornice
  for (let f = 0; f < floors; f++) {
    const z = 3 + f * 5;
    windowRow(m, 'y', d - 2, 3, w - 2, z, 3, 0.45, seed + f);
    windowRow(m, 'x', w - 2, 3, d - 2, z, 3, 0.45, seed + f * 7);
  }
  if (colDir === 'y') colonnade(m, 'y', d + 1, Math.floor(w * 0.25), Math.ceil(w * 0.75), 1, h - 3, 3);
  if (colDir === 'x') colonnade(m, 'x', w + 1, Math.floor(d * 0.2), Math.ceil(d * 0.8), 1, h - 3, 3);
  // Entrance on the +y face.
  const ex = Math.floor(w / 2) - 2;
  m.box(ex, d - 2, 1, 4, 1, 4, DOOR);
  m.box(ex - 1, d - 1, 5, 6, 2, 1, trim);
  if (roof === 'hip') {
    for (let i = 0; i < 7; i++) m.box(1 + i, 1 + i, h + 2 + i, w - 2 - i * 2, d - 2 - i * 2, 1, i % 2 ? TILE_D : TILE);
  } else {
    m.box(2, 2, h + 2, w - 4, d - 4, 1, ROOF);
    m.box(4, 4, h + 3, 6, 4, 3, '#d7dbe3'); m.box(w - 12, 5, h + 3, 4, 4, 2, '#d7dbe3');           // rooftop units
    m.box(Math.floor(w / 2) - 4, Math.floor(d / 2) - 3, h + 3, 8, 6, 1, '#7fb3e0');               // skylight
  }
  flagpole(m, Math.floor(w / 2), Math.floor(d / 2) + 4, h + 2, 8);
  return m;
}

// --- The Pentagon ------------------------------------------------------------------------------
export function pentagon() {
  const m = new Vox();
  const c = 40, R = 38, r = 16, H = 12;
  const pent = (k: number) => Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 4 + (i * 2 * Math.PI) / 5;
    return [c + k * Math.cos(a), c + k * Math.sin(a)] as const;
  });
  const inside = (poly: readonly (readonly [number, number])[], x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const rings = [R, R - 4.5, R - 9, R - 13.5, R - 18].map(pent), inner = pent(r);
  m.fill(0, 0, 0, 80, 80, H, (x, y) => inside(rings[0], x + 0.5, y + 0.5) && !inside(inner, x + 0.5, y + 0.5), (x, y, z) => {
    if (z === H - 1) {
      const ring = rings.findIndex((p) => !inside(p, x + 0.5, y + 0.5));
      return ring % 2 ? ROOF : ROOF_D;
    }
    const outer = !inside(pent(R - 1), x + 0.5, y + 0.5);
    return outer && z % 3 === 1 && (x + y) % 3 !== 0 ? GLASS : LIME;
  });
  m.fill(0, 0, 0, 80, 80, 1, (x, y) => inside(inner, x + 0.5, y + 0.5), '#6fbf4a');
  m.box(c - 2, c - 2, 1, 4, 4, 3, '#e8d7b2'); m.box(c - 2, c - 2, 4, 4, 4, 1, TILE);                 // the courtyard café
  flagpole(m, c, c + 30, H, 8);
  return m;
}

// --- Scenery landmarks -------------------------------------------------------------------------
export function monument() {
  const m = new Vox();
  for (let z = 0; z < 104; z++) {
    const half = 4.2 - z * 0.012;
    m.fill(0, 0, z, 10, 10, 1, (x, y) => Math.abs(x + 0.5 - 5) <= half && Math.abs(y + 0.5 - 5) <= half, z === 50 ? MARBLE_D : MARBLE);
  }
  for (let z = 104; z < 110; z++) { const half = (110 - z) * 0.55; m.fill(0, 0, z, 10, 10, 1, (x, y) => Math.abs(x + 0.5 - 5) <= half && Math.abs(y + 0.5 - 5) <= half, MARBLE); }
  return m;
}

export function lincoln() {
  const m = new Vox();
  m.box(0, 0, 0, 44, 34, 4, MARBLE_D);
  m.box(4, 3, 4, 36, 26, 14, MARBLE);
  m.box(6, 5, 18, 32, 22, 5, MARBLE_D);
  m.box(7, 6, 23, 30, 20, 1, MARBLE);
  colonnade(m, 'y', 30, 5, 40, 4, 13, 3);
  colonnade(m, 'x', 41, 4, 29, 4, 13, 3);
  for (let z = 4; z < 10; z++) for (let x = 20; x < 24; x++) m.set(x, 28, z, '#9a917f');               // the statue, seen through the columns
  steps(m, 'x', 44, 8, 26, 4);
  return m;
}

export function jefferson() {
  const m = new Vox();
  m.cyl(14, 14, 0, 14, 3, MARBLE_D);
  m.cyl(14, 14, 3, 11.5, 11, (x, y, z) => {
    const ring = Math.hypot(x + 0.5 - 14, y + 0.5 - 14) > 10;
    if (!ring) return SHADE;
    return z === 13 || Math.round(Math.atan2(y + 0.5 - 14, x + 0.5 - 14) * 4) % 2 === 0 ? MARBLE : null;
  });
  m.cyl(14, 14, 14, 12, 2, MARBLE);
  m.dome(14, 14, 16, 10, 9, MARBLE);
  return m;
}

export const landmarkModels = {
  capitol, 'white-house': whiteHouse, 'supreme-court': supremeCourt, pentagon, monument, lincoln, jefferson,
  treasury: () => office({ wall: '#e6e2d8', trim: MARBLE, roof: 'flat', colonnade: 'y', floors: 4, w: 32, d: 56, seed: 3 }),
  justice: () => office({ wall: LIME, trim: '#f6ead0', roof: 'hip', floors: 5, w: 48, d: 32, seed: 5 }),
  state: () => office({ wall: '#e3cfa6', trim: '#f2e6cc', roof: 'flat', floors: 6, w: 56, d: 40, seed: 9 }),
  hhs: () => office({ wall: '#cfccc4', trim: '#e6e4de', roof: 'flat', floors: 5, w: 48, d: 32, seed: 11 }),
};
