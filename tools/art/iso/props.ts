// Voxel scenery: trees, street furniture, vehicles, market stalls, fountains.

import { Vox } from '../voxel.ts';

const noise = (x: number, y: number, z: number) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0;

export function tree(kind: 'oak' | 'elm' | 'cherry' | 'pine' = 'oak', seed = 1) {
  const m = new Vox();
  const pal = kind === 'cherry' ? ['#ffd6e8', '#f7a8c8', '#e483ab', '#c86a92'] : kind === 'elm' ? ['#8fd05a', '#6fbf4a', '#4f9e3a', '#3b8030'] : ['#7cc85a', '#5fae48', '#478f39', '#33702e'];
  const leaf = (x: number, y: number, z: number) => {
    const n = noise(x + seed, y, z) % 100;
    return n < 12 ? pal[0] : n < 50 ? pal[1] : n < 85 ? pal[2] : pal[3];
  };
  m.box(5, 5, 0, 2, 2, kind === 'pine' ? 3 : 6, '#7a5233');
  if (kind === 'pine') {
    for (let i = 0; i < 4; i++) m.dome(6, 6, 3 + i * 3, 5 - i, 4, (x, y, z) => (z % 3 === 2 && noise(x, y, z) % 3 === 0 ? '#eef6ff' : noise(x, y, z) % 4 ? '#2f7a3a' : '#3f8f45'));
    return m;
  }
  m.dome(6, 6, 5, 5.5, 8, leaf);
  m.dome(6 + (seed % 3) - 1, 6, 9, 4, 5, leaf);
  return m;
}

export function shrub(flowers = false) {
  const m = new Vox();
  m.dome(2.5, 2.5, 0, 2.5, 3, (x, y, z) => (flowers && noise(x, y, z) % 5 === 0 ? ['#ff7a9c', '#ffd45e', '#ffffff'][noise(x, z, y) % 3] : noise(x, y, z) % 3 ? '#4f9e3a' : '#6fbf4a'));
  return m;
}

export function hedge(len: number) {
  return new Vox().box(0, 0, 0, len, 2, 2, (x, y, z) => (noise(x, y, z) % 3 ? '#3f8a36' : '#5fae48'));
}

export function flowerbed() {
  const m = new Vox();
  m.box(0, 0, 0, 8, 4, 1, '#7a5233');
  m.box(1, 1, 1, 6, 2, 1, (x, y) => ['#ff7a9c', '#ffd45e', '#ffffff', '#b98cff', '#ff8c42'][noise(x, y, 1) % 5]);
  return m;
}

export function lamp() {
  const m = new Vox();
  m.box(0, 0, 0, 1, 1, 7, '#3e4258');
  m.set(0, 0, 7, '#fff2a8', true);
  return m;
}

export function bench() {
  return new Vox().box(0, 0, 1, 4, 1, 1, '#a0704a').box(0, 0, 0, 1, 1, 1, '#3e4258').box(3, 0, 0, 1, 1, 1, '#3e4258').box(0, -0, 2, 4, 1, 1, '#8a5a3a');
}

export function fountain(frame: number) {
  const m = new Vox();
  m.cyl(7, 7, 0, 7, 2, '#dcd2bf');
  m.cyl(7, 7, 1, 6, 1, (x, y) => ((x + y + frame) % 4 === 0 ? '#c8f2ff' : '#46aee6'));
  m.cyl(7, 7, 2, 1.5, 3, '#f1eadb');
  m.cyl(7, 7, 5, 3, 1, '#f1eadb');
  for (let z = 6; z < 9 + (frame % 2); z++) m.set(7, 7, z, '#c8f2ff');
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) m.set(7 + dx, 7 + dy, 5 + ((frame + dx + dy) % 3 === 0 ? 1 : 0), '#e8fbff');
  return m;
}

// Cars along x (heading lower-right) or along y (heading lower-left).
export const CAR_COLORS = ['#e0433a', '#2f78e0', '#f2c14e', '#f4f4f4', '#3fae6a', '#2d2d3a', '#ff8c42'];

export function car(color: string, axis: 'x' | 'y') {
  const m = new Vox();
  const L = 9, Wd = 4;
  const at = (a: number, b: number, z: number, c: string, glow = false) => (axis === 'x' ? m.set(a, b, z, c, glow) : m.set(b, a, z, c, glow));
  for (let a = 0; a < L; a++) for (let b = 0; b < Wd; b++) {
    at(a, b, 0, (a === 1 || a === L - 2) && (b === 0 || b === Wd - 1) ? '#222' : color);
    at(a, b, 1, color);
    if (a >= 2 && a <= 6) at(a, b, 2, a === 2 || a === 6 ? '#9fc8f0' : (b === 0 || b === Wd - 1) ? '#9fc8f0' : color);
  }
  at(L - 1, 0, 1, '#fff7c0', true); at(L - 1, Wd - 1, 1, '#fff7c0', true);
  return m;
}

export function bus(axis: 'x' | 'y') {
  const m = new Vox();
  const at = (a: number, b: number, z: number, c: string, glow = false) => (axis === 'x' ? m.set(a, b, z, c, glow) : m.set(b, a, z, c, glow));
  for (let a = 0; a < 18; a++) for (let b = 0; b < 4; b++) for (let z = 0; z < 5; z++)
    at(a, b, z, z === 0 && (a === 2 || a === 15) && (b === 0 || b === 3) ? '#222' : z === 3 && (b === 0 || b === 3) && a % 2 ? '#9fc8f0' : z === 4 ? '#f4f4f4' : '#d94a3a', z === 3 && a % 4 === 1);
  return m;
}

export function foodTruck(color: string, axis: 'x' | 'y') {
  const m = new Vox();
  const at = (a: number, b: number, z: number, c: string, glow = false) => (axis === 'x' ? m.set(a, b, z, c, glow) : m.set(b, a, z, c, glow));
  for (let a = 0; a < 12; a++) for (let b = 0; b < 5; b++) for (let z = 0; z < 6; z++) {
    if (a > 9 && z > 3) continue;
    const c = z === 0 && (a === 2 || a === 9) && (b === 0 || b === 4) ? '#222' : z === 5 ? '#f4f4f4' : color;
    at(a, b, z, c);
  }
  for (let a = 2; a < 8; a++) { at(a, 4, 3, '#2b2b3a', true); at(a, 5, 4, '#ffffff'); at(a, 6, 4, color); }   // serving hatch + awning
  return m;
}

export function stall(color: string) {
  const m = new Vox();
  m.box(0, 0, 0, 8, 4, 2, '#a0704a');
  m.box(1, 1, 2, 6, 2, 1, (x) => ['#ff7a5c', '#ffd45e', '#8fd05a', '#ff9ec4'][x % 4]);       // produce
  for (const [x, y] of [[0, 0], [7, 0], [0, 3], [7, 3]]) m.box(x, y, 2, 1, 1, 3, '#5b4a3e');
  m.box(-1 + 1, -1 + 1, 5, 8, 5, 1, (x) => (x % 2 ? '#ffffff' : color));
  return m;
}

export function umbrellaTable(color: string) {
  const m = new Vox();
  m.box(1, 1, 0, 2, 2, 1, '#e8e2d4');
  m.box(2, 2, 1, 1, 1, 3, '#5b4a3e');
  m.fill(0, 0, 4, 5, 5, 1, (x, y) => Math.abs(x - 2) + Math.abs(y - 2) <= 2, color);
  return m;
}

export function flagRing() {
  const m = new Vox();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, x = Math.round(14 + Math.cos(a) * 13), y = Math.round(14 + Math.sin(a) * 13);
    for (let z = 0; z < 9; z++) m.set(x, y, z, '#6c7088');
    m.set(x, y, 9, i % 2 ? '#e0433a' : '#ffffff'); m.set(x + 1, y, 9, '#2f5fc0'); m.set(x + 1, y, 8, i % 2 ? '#ffffff' : '#e0433a');
  }
  return m;
}
