// Small scenery and the moving bits of city life. Animated props return several frames.

import { Sprite, P, INK, SHADOW } from './paint.ts';

const [L0, L1, L2, L3, L4] = P.leaf;

// A big round deciduous tree: layered canopy blobs, lit top-left, with a trunk and shadow.
export function tree(leaf = P.leaf): Sprite {
  const [a, b, c, d] = leaf;
  const s = new Sprite(32, 40);
  s.ellipse(17, 36, 12, 4, SHADOW);
  s.rect(14, 26, 5, 10, P.bark[1]); s.vline(14, 26, 10, P.bark[0]); s.vline(18, 26, 10, P.bark[2]);
  s.ellipse(16, 17, 14, 12, d);
  s.ellipse(15, 15, 13, 11, c);
  for (const [x, y, r] of [[9, 13, 6], [20, 10, 6], [13, 8, 6], [22, 18, 5], [8, 20, 5]]) s.ellipse(x, y, r, r * 0.9, c);
  for (const [x, y, r] of [[9, 11, 4], [13, 6, 4], [19, 8, 4], [7, 18, 3]]) s.ellipse(x, y, r, r * 0.9, b);
  for (const [x, y] of [[8, 9], [12, 5], [13, 4], [18, 6], [6, 16], [9, 10]]) s.px(x, y, a);
  for (const [x, y] of [[24, 20], [20, 25], [25, 14], [12, 25]]) s.px(x, y, d);   // depth flecks
  s.outline();
  return s;
}

export function pine(): Sprite {
  const s = new Sprite(24, 40);
  s.ellipse(12, 37, 9, 3, SHADOW);
  s.rect(10, 30, 4, 7, P.bark[1]);
  for (let i = 0; i < 4; i++) {
    const y = 4 + i * 7, w = 5 + i * 2.6;
    s.shape(0, y, 24, 10, (x, py) => Math.abs(x - 11.5) <= ((py - y) / 10) * w, L3);
    s.shape(0, y, 24, 10, (x, py) => x < 12 && Math.abs(x - 11.5) <= ((py - y) / 10) * w - 1, L2);
    s.shape(0, y + 8, 24, 2, (x) => Math.abs(x - 11.5) <= w - 1 && x % 3 === 0, '#f4fbff');  // snow on branches
  }
  s.outline();
  return s;
}

export function shrub(flowers = false): Sprite {
  const s = new Sprite(18, 14);
  s.ellipse(9, 11, 8, 3, SHADOW);
  s.ellipse(9, 7, 8, 5.5, L3); s.ellipse(8, 6, 6, 4, L2); s.ellipse(6, 5, 3, 2, L1);
  if (flowers) for (const [x, y, c] of [[5, 7, 0], [10, 4, 1], [13, 8, 0], [8, 9, 2], [12, 6, 3]] as const) s.px(x, y, P.flower[c]);
  s.outline();
  return s;
}

export function flowerbed(): Sprite {
  const s = new Sprite(32, 12);
  s.rect(1, 2, 30, 9, P.bark[1]); s.hline(1, 2, 30, P.bark[0]);
  for (let x = 2; x < 30; x += 2) { s.px(x, 4 + (x % 3), L2); s.px(x + 1, 5 + (x % 4), P.flower[(x / 2) % 4]); s.px(x, 7 + (x % 2), P.flower[(x + 1) % 4]); }
  s.outline();
  return s;
}

export function lamp(lit = false): Sprite {
  const s = new Sprite(10, 28);
  s.ellipse(6, 26, 4, 1.5, SHADOW);
  s.rect(4, 6, 2, 20, '#3e4258'); s.rect(3, 24, 4, 2, '#3e4258');
  s.rect(2, 1, 6, 6, lit ? '#fff2a8' : '#dfe8f0'); s.hline(2, 0, 6, '#3e4258'); s.hline(3, 1, 4, lit ? '#ffffff' : '#ffffff');
  s.outline();
  return s;
}

export function bench(): Sprite {
  const s = new Sprite(18, 10);
  s.rect(1, 8, 16, 2, SHADOW);
  s.rect(1, 2, 16, 2, P.bark[0]); s.rect(1, 5, 16, 2, P.bark[1]);
  s.vline(2, 7, 2, '#3e4258'); s.vline(15, 7, 2, '#3e4258');
  s.outline();
  return s;
}

export function flagRing(): Sprite {
  // The circle of flags around the Monument.
  const s = new Sprite(64, 30);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = 32 + Math.cos(a) * 28, y = 18 + Math.sin(a) * 9;
    s.vline(x, y - 10, 10, '#6c7088');
    s.rect(x + 1, y - 10, 4, 3, i % 2 ? '#e0433a' : '#ffffff'); s.rect(x + 1, y - 10, 2, 2, '#2f5fc0');
  }
  return s;
}

// Fountain: 3 frames of splashing water.
export function fountain(): Sprite[] {
  return [0, 1, 2].map((f) => {
    const s = new Sprite(40, 30);
    s.ellipse(20, 24, 19, 6, SHADOW);
    s.ellipse(20, 20, 18, 7, P.marble[2]); s.ellipse(20, 19, 17, 6, P.marble[1]);
    s.ellipse(20, 19, 14, 4.5, P.water[2]); s.ellipse(18, 18, 9, 2.5, P.water[1]);
    s.rect(18, 10, 4, 9, P.marble[1]); s.ellipse(20, 10, 6, 2, P.marble[0]);
    const jet = [[20, 2], [16, 4 + f], [24, 4 + ((f + 1) % 3)], [12, 8 + f], [28, 8 + ((f + 2) % 3)]];
    for (const [x, y] of jet) { s.vline(x, y, 8 - (y % 3), P.water[0]); s.px(x, y, '#ffffff'); }
    for (let i = 0; i < 6; i++) s.px(8 + i * 5 + f, 17 + ((i + f) % 3), '#ffffff');
    s.outline();
    return s;
  });
}

// Cars, seen from above-side. Horizontal (facing right) and vertical (facing down) versions.
export const carColors = ['#e0433a', '#2f78e0', '#f2c14e', '#f6f6f6', '#3fae6a', '#2d2d3a'];

export function carH(color: string): Sprite {
  const s = new Sprite(24, 14);
  s.rect(2, 10, 21, 3, SHADOW);
  s.rect(1, 3, 22, 8, color);
  s.rect(6, 1, 11, 6, color); s.rect(7, 2, 4, 4, P.glass[1]); s.rect(12, 2, 4, 4, P.glass[1]); s.px(7, 2, P.glass[0]);
  s.rect(3, 10, 4, 3, INK); s.rect(17, 10, 4, 3, INK);
  s.px(22, 5, '#fff7c0'); s.px(1, 5, '#ff6060');
  s.outline();
  return s;
}

export function carV(color: string): Sprite {
  const s = new Sprite(14, 24);
  s.rect(3, 3, 10, 20, SHADOW);
  s.rect(2, 1, 10, 21, color);
  s.rect(3, 5, 8, 4, P.glass[1]); s.rect(3, 14, 8, 3, P.glass[2]); s.hline(3, 5, 8, P.glass[0]);
  s.rect(3, 9, 8, 5, color);
  s.px(3, 21, '#fff7c0'); s.px(10, 21, '#fff7c0');
  s.outline();
  return s;
}

// Pedestrians: 2-frame walk, facing down/right/up/left handled by flipping in the engine.
export const shirtColors = ['#e0433a', '#2f78e0', '#f2c14e', '#8a4fd6', '#3fae6a', '#ff8c42', '#2d2d3a'];
const skins = ['#f6d2b0', '#d9a77c', '#a8714a', '#6e4630'];

export function walker(shirt: string, skin: number, f: 0 | 1, side = false): Sprite {
  const s = new Sprite(10, 16);
  s.ellipse(5, 15, 3.5, 1, SHADOW);
  const hair = ['#3a2a20', '#c48a3a', '#1e1a1a', '#8a5a32'][skin];
  s.rect(3, 1, 4, 4, skins[skin]); s.hline(3, 1, 4, hair); s.px(side ? 3 : 3, 2, hair);
  s.rect(2, 5, 6, 6, shirt); s.vline(2, 5, 6, shirt);
  s.rect(3, 11, 4, 2, '#3e4258');
  if (side) { s.vline(f ? 3 : 4, 13, 2, '#3e4258'); s.vline(f ? 6 : 5, 13, 2, '#3e4258'); }
  else { s.vline(3, 13, f ? 2 : 1, '#3e4258'); s.vline(6, 13, f ? 1 : 2, '#3e4258'); }
  s.outline();
  return s;
}

export const walkers = () => shirtColors.flatMap((c, i) => {
  const skin = i % 4;
  return [walker(c, skin, 0), walker(c, skin, 1), walker(c, skin, 0, true), walker(c, skin, 1, true)];
});

// Speech-bubble envelope that pops over a building with new items.
export function bubble(): Sprite {
  const s = new Sprite(20, 20);
  s.rect(1, 1, 18, 14, '#ffffff'); s.rect(8, 15, 4, 2, '#ffffff'); s.px(9, 17, '#ffffff');
  s.rect(4, 4, 12, 8, '#fdf3d0'); s.hline(4, 4, 12, '#e0a13a');
  for (let i = 0; i < 6; i++) { s.px(4 + i, 5 + i * 0.6, '#e0a13a'); s.px(15 - i, 5 + i * 0.6, '#e0a13a'); }
  s.rect(9, 9, 2, 2, '#e0433a');
  s.outline();
  return s;
}

// A row house with a coloured facade, as found on Capitol Hill. Used to fill city blocks.
const facades = [P.brick, ['#f2d27a', '#d9b45a', '#b08a3a'], ['#9bd3c9', '#72b5aa', '#4d8a80'], ['#c7b3e6', '#a690cc', '#7d68a6'], ['#f4b6a8', '#e08f80', '#b86a5c'], ['#e8e2d4', '#cfc6b2', '#a89d86']];

export function rowhouse(i: number): Sprite {
  const [w0, w1, w2] = facades[i % facades.length];
  const s = new Sprite(20, 34);
  s.rect(1, 30, 19, 3, SHADOW);
  s.rect(0, 2, 20, 8, i % 2 ? '#7c8398' : '#a6472f'); s.hline(0, 2, 20, i % 2 ? '#a2a9b9' : '#d0643f');
  for (let y = 4; y < 10; y += 2) s.hline(0, y, 20, i % 2 ? '#6c7088' : '#8a3a28');
  s.rect(0, 10, 20, 22, w1); s.vline(0, 10, 22, w0); s.hline(0, 10, 20, '#ffffff');
  for (const x of [3, 12]) for (const y of [13, 21]) { s.rect(x, y, 5, 6, P.glass[2]); s.px(x, y, P.glass[0]); s.hline(x - 1, y + 6, 7, '#ffffff'); }
  s.rect(12, 21, 5, 11, w2); s.rect(13, 22, 3, 10, '#5a3a2a');
  s.hline(11, 31, 7, P.marble[2]);
  s.outline();
  return s;
}

// A generic mid-rise office block in a few colourways, to make downtown feel dense.
const blocks = [P.lime, P.marble, ['#cfd8e3', '#b1bdcc', '#8e9bb0', '#6c7890'], ['#e7c9a4', '#d1ab80', '#ad8659', '#86643c']];

export function officeBlock(i: number): Sprite {
  const [w0, w1, w2, w3] = blocks[i % blocks.length];
  const s = new Sprite(48, 56);
  s.rect(3, 52, 45, 4, SHADOW);
  s.rect(0, 0, 48, 14, '#c8cdd8'); s.hline(0, 0, 48, '#e4e7ee'); s.hline(0, 13, 48, '#a2a9b9');
  s.rect(6, 3, 10, 5, '#e4e7ee'); s.hline(6, 8, 10, '#7c8398'); s.rect(30, 4, 6, 4, '#e4e7ee'); s.hline(30, 8, 6, '#7c8398');
  s.rect(0, 14, 48, 40, w1); s.vline(0, 14, 40, w0); s.vline(47, 14, 40, w2); s.hline(0, 14, 48, w0); s.hline(0, 15, 48, w3);
  for (let y = 18; y < 46; y += 8) for (let x = 4; x < 44; x += 6) { s.rect(x, y, 4, 5, P.glass[2]); s.px(x, y, P.glass[0]); s.px(x + 3, y + 4, P.glass[3]); }
  s.rect(19, 44, 10, 10, w3); s.rect(20, 45, 8, 9, P.glass[1]); s.vline(24, 45, 9, P.glass[3]);
  s.rect(17, 42, 14, 2, i % 2 ? '#2f6fe0' : '#3fae6a');                       // awning
  s.outline();
  return s;
}
