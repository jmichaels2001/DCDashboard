// Generic city buildings that fill the blocks between landmarks: row houses, shops with awnings
// and signs, offices with rooftop clutter, glass towers, and rooftop terraces. Each call with a
// different seed gives a different building, so the city never repeats obviously.

import { Vox } from '../voxel.ts';

const rnd = (seed: number) => () => ((seed = (seed * 16807 + 11) % 2147483647) / 2147483647);
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];

const BRICKS = ['#c0684e', '#b5523f', '#d27a5a', '#9c4a3c', '#c98b5e'];
const PAINT = ['#f2d27a', '#9bd3c9', '#c7b3e6', '#f4b6a8', '#e8e2d4', '#a8d58f', '#f6c28b', '#9fc4ec'];
const STONE = ['#e7c9a4', '#dcd6c8', '#cfd8e3', '#e9dcc0', '#d8c4a8'];
const AWNING = ['#e0433a', '#2f78e0', '#3fae6a', '#f2c14e', '#8a4fd6', '#ff8c42', '#1f9e9e'];
const SIGN = ['#ff5a5f', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#f78c6b', '#7b61ff'];
const GLASS = '#41689f', GLASS_L = '#6f9bd1', DARK = '#3a2f3a', ROOF = '#b9bfcc', TRIM = '#f4ead8', GREEN = '#5fae48', GREEN_D = '#3f8a36';

function rooftop(m: Vox, r: () => number, x0: number, y0: number, w: number, d: number, z: number) {
  m.box(x0 + 1, y0 + 1, z, w - 2, d - 2, 1, ROOF);
  const kind = r();
  if (kind < 0.25 && w >= 8 && d >= 8) {
    // Rooftop garden with planters and a little tree.
    m.box(x0 + 2, y0 + 2, z + 1, w - 4, d - 4, 1, (x, y) => ((x + y) % 5 === 0 ? GREEN_D : GREEN));
    m.dome(x0 + w / 2, y0 + d / 2, z + 2, 2.5, 3, (x, y, zz) => ((x * 3 + y + zz) % 4 ? '#4f9e3a' : '#6fbf4a'));
  } else if (kind < 0.45 && w >= 6) {
    // Water tower on legs.
    const cx = x0 + 2 + Math.floor(r() * (w - 6)), cy = y0 + 2 + Math.floor(r() * (d - 5));
    for (const [dx, dy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) m.box(cx + dx, cy + dy, z + 1, 1, 1, 3, '#5b4a3e');
    m.cyl(cx + 1.5, cy + 1.5, z + 4, 2, 4, '#9a6a44'); m.dome(cx + 1.5, cy + 1.5, z + 8, 2, 2, '#7a5233');
  } else if (kind < 0.65 && w >= 8) {
    // Terrace: umbrellas over tables.
    for (let i = 0; i < Math.floor(w / 5); i++) {
      const ux = x0 + 2 + i * 5, uy = y0 + 2 + Math.floor(r() * Math.max(1, d - 5));
      m.box(ux + 1, uy + 1, z + 1, 1, 1, 3, '#5b4a3e');
      m.fill(ux - 1, uy - 1, z + 4, 5, 5, 1, (x, y) => Math.abs(x - ux - 1) + Math.abs(y - uy - 1) <= 2, pick(r, AWNING));
    }
  }
  // Always some machinery.
  m.box(x0 + 1 + Math.floor(r() * Math.max(1, w - 4)), y0 + 1 + Math.floor(r() * Math.max(1, d - 4)), z + 1, 3, 2, 2, '#d7dbe3');
  if (r() < 0.5) m.box(x0 + w - 3, y0 + 1, z + 1, 1, 1, 3, '#7c8398');
}

// Shop frontage on the visible faces: big windows, a door, an awning and maybe a sign.
function storefront(m: Vox, r: () => number, x0: number, y0: number, w: number, d: number) {
  const awning = pick(r, AWNING), stripe = r() < 0.5;
  for (let x = x0 + 1; x < x0 + w - 1; x++) {
    for (let z = 1; z < 4; z++) m.set(x, y0 + d - 1, z, (x - x0) % 5 === 2 && z < 4 ? DARK : z === 3 ? GLASS_L : GLASS, z < 3);
    m.set(x, y0 + d, 4, stripe && x % 2 ? '#ffffff' : awning);
    m.set(x, y0 + d + 1, 4, stripe && x % 2 ? '#ffffff' : awning);
  }
  for (let y = y0 + 1; y < y0 + d - 1; y++) for (let z = 1; z < 4; z++) m.set(x0 + w - 1, y, z, z === 3 ? GLASS_L : GLASS, z < 3);
  if (r() < 0.7) {
    // A colourful sign board on the +x face.
    const c = pick(r, SIGN), sy = y0 + 1 + Math.floor(r() * Math.max(1, d - 5));
    m.box(x0 + w, sy, 5, 1, Math.min(4, d - 2), 2, c, true);
  }
}

function windows(m: Vox, r: () => number, x0: number, y0: number, w: number, d: number, z0: number, floors: number, floorH: number, every: number) {
  for (let f = 0; f < floors; f++) {
    const z = z0 + 1 + f * floorH;
    for (let x = x0 + 1; x < x0 + w - 1; x += every) { const lit = r() < 0.4; m.set(x, y0 + d - 1, z, GLASS, lit); m.set(x, y0 + d - 1, z + 1, GLASS, lit); }
    for (let y = y0 + 1; y < y0 + d - 1; y += every) { const lit = r() < 0.4; m.set(x0 + w - 1, y, z, GLASS, lit); m.set(x0 + w - 1, y, z + 1, GLASS, lit); }
  }
}

export type Kind = 'rowhouses' | 'shop' | 'office' | 'tower' | 'brick';

// w, d in tiles (8 voxels each).
export function cityBuilding(kind: Kind, wT: number, dT: number, seed: number) {
  const r = rnd(seed * 7919 + 1);
  const m = new Vox();
  const W = wT * 8, D = dT * 8;
  m.box(0, 0, 0, W, D, 1, '#d6d2c8');                       // sidewalk plate the building stands on

  if (kind === 'rowhouses') {
    // A terrace of narrow houses, each a different colour, with stoops and cornices.
    const n = Math.max(2, Math.floor(W / 5));
    const each = Math.floor((W - 2) / n);
    for (let i = 0; i < n; i++) {
      const x0 = 1 + i * each, h = 9 + Math.floor(r() * 4), c = r() < 0.5 ? pick(r, BRICKS) : pick(r, PAINT);
      m.box(x0, 1, 1, each, D - 3, h, c);
      m.box(x0, 1, h + 1, each, D - 3, 1, TRIM);
      m.box(x0, 1, h + 2, each, D - 4, 1, r() < 0.5 ? '#7c8398' : '#a6472f');
      for (const z of [3, 7]) for (let x = x0 + 1; x < x0 + each - 1; x += 2) { const lit = r() < 0.35; m.set(x, D - 3, z, GLASS, lit); m.set(x, D - 3, z + 1, GLASS, lit); }
      m.set(x0 + each - 2, D - 3, 1, DARK); m.set(x0 + each - 2, D - 3, 2, DARK);
      m.set(x0 + each - 2, D - 2, 1, '#cfc6b2');                         // stoop
      if (r() < 0.4) m.dome(x0 + 1.5, D - 1.5, 1, 1.2, 2, '#4f9e3a');      // planter shrub
    }
    return m;
  }

  if (kind === 'tower') {
    const h = 34 + Math.floor(r() * 24), inset = 1;
    m.box(inset, inset, 1, W - 2, D - 2, h, (x, y, z) => ((x + y) % 3 === 0 || z % 4 === 0 ? '#5d7fa8' : '#7fa6d4'));
    for (let z = 4; z < h; z += 4) for (let x = inset; x < W - 1; x += 2) if (r() < 0.25) { m.set(x, D - 2, z + 1, GLASS_L, true); }
    m.box(inset, inset, h + 1, W - 2, D - 2, 1, '#cfd8e3');
    rooftop(m, r, inset, inset, W - 2, D - 2, h + 2);
    return m;
  }

  const floors = kind === 'shop' ? 2 + Math.floor(r() * 2) : kind === 'brick' ? 3 + Math.floor(r() * 2) : 4 + Math.floor(r() * 4);
  const floorH = 4, h = 4 + floors * floorH;
  const wall = kind === 'brick' ? pick(r, BRICKS) : kind === 'shop' ? pick(r, PAINT) : pick(r, STONE);
  m.box(1, 1, 1, W - 3, D - 3, h, wall);
  m.box(0, 0, h + 1, W - 1, D - 1, 1, TRIM);                                  // cornice
  windows(m, r, 1, 1, W - 3, D - 3, 4, floors, floorH, kind === 'office' ? 2 : 3);
  storefront(m, r, 1, 1, W - 3, D - 3);
  rooftop(m, r, 0, 0, W - 1, D - 1, h + 2);
  return m;
}
