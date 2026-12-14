// Isometric ground tiles: 32 x 16 diamonds. Texture lines follow the iso axes so paving and
// stripes read as lying flat on the ground. Water tiles come in three frames for shimmer.

import { Sprite, P } from '../paint.ts';

const W = 32, H = 16;
const inDiamond = (x: number, y: number) => Math.abs(x + 0.5 - W / 2) / (W / 2) + Math.abs(y + 0.5 - H / 2) / (H / 2) <= 1.0001;
const rand = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// Iso grid coordinates of a pixel inside the tile: u runs along +x (lower-right), v along +y (lower-left).
const uv = (x: number, y: number) => [(x / 2 + y) / 16, (y - x / 2 + 16) / 16] as const;

function tile(paint: (x: number, y: number, u: number, v: number) => string | null): Sprite {
  const s = new Sprite(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inDiamond(x, y)) continue;
    const [u, v] = uv(x, y);
    const c = paint(x, y, u, v);
    if (c) s.px(x, y, c);
  }
  return s;
}

function grass(seed: number) {
  const r = rand(seed * 31 + 7);
  const spots = new Map<string, string>();
  for (let i = 0; i < 14; i++) spots.set(`${Math.floor(r() * W)},${Math.floor(r() * H)}`, r() < 0.6 ? P.grass[2] : P.grass[0]);
  if (seed === 3) for (let i = 0; i < 4; i++) spots.set(`${Math.floor(r() * 24) + 4},${Math.floor(r() * 10) + 3}`, P.flower[i % 4]);
  return tile((x, y) => spots.get(`${x},${y}`) ?? P.grass[1]);
}

const lawn = (dark: boolean) => tile((x, y, u) => (Math.floor(u * 4) % 2 === (dark ? 1 : 0) ? P.grass[1] : P.grass[0]));
const gravel = () => { const r = rand(5); return tile(() => (r() < 0.12 ? P.path[2] : r() < 0.1 ? P.path[0] : P.path[1])); };
const sidewalk = () => tile((x, y, u, v) => ((u * 4) % 1 < 0.12 || (v * 4) % 1 < 0.12 ? '#c9c5bb' : '#e4e1da'));
const plaza = () => tile((x, y, u, v) => ((u * 2) % 1 < 0.08 || (v * 2) % 1 < 0.08 ? P.marble[2] : (Math.floor(u * 2) + Math.floor(v * 2)) % 2 ? P.marble[1] : P.marble[0]));
const cobble = () => { const r = rand(9); return tile((x, y, u, v) => ((u * 5) % 1 < 0.15 || ((v * 5 + Math.floor(u * 5) * 0.5) % 1) < 0.15 ? '#9a8f80' : r() < 0.2 ? '#cbbfa9' : '#bcb09b')); };
const road = () => { const r = rand(3); return tile(() => (r() < 0.08 ? P.road[0] : r() < 0.06 ? P.road[2] : P.road[1])); };
const water = (f: number, pool = false) => tile((x, y, u, v) => {
  const wave = Math.sin((u * 6 + v * 2 + f * 0.7) * Math.PI) > 0.92;
  return wave ? (pool ? P.water[0] : P.water[1]) : pool ? P.water[1] : P.water[2];
});
const dirt = () => { const r = rand(4); return tile(() => (r() < 0.15 ? '#a0704a' : '#b98a5e')); };

export const groundTiles = {
  grass0: grass(0), grass1: grass(1), grass2: grass(2), grass3: grass(3),
  lawnA: lawn(false), lawnB: lawn(true), gravel: gravel(), sidewalk: sidewalk(), plaza: plaza(), cobble: cobble(),
  road: road(), dirt: dirt(),
  water0: water(0), water1: water(1), water2: water(2), pool0: water(0, true), pool1: water(1, true), pool2: water(2, true),
};

// --- People: tiny 2D sprites, 2 walking frames, facing the viewer (front) or away (back). -------
const SKIN = ['#f6d2b0', '#d9a77c', '#a8714a', '#6e4630'], HAIR = ['#3a2a20', '#c48a3a', '#1e1a1a', '#8a5a32', '#d0d0d0'];
export const SHIRTS = ['#e0433a', '#2f78e0', '#f2c14e', '#8a4fd6', '#3fae6a', '#ff8c42', '#2d2d3a', '#f4f4f4', '#1f9e9e', '#ff7a9c'];

export function person(shirt: string, i: number, frame: 0 | 1, back: boolean) {
  const s = new Sprite(7, 13);
  const skin = SKIN[i % 4], hair = HAIR[(i * 3) % 5], pants = ['#3e4258', '#5b4a3e', '#2f4f7a'][i % 3];
  s.ellipse(3.5, 12, 3, 1, [30, 20, 50, 70]);
  s.rect(2, 1, 3, 3, skin); s.rect(2, 0, 3, 1, hair); if (back) s.rect(2, 1, 3, 2, hair); else s.px(2, 1, hair);
  s.rect(1, 4, 5, 4, shirt); s.px(1, 7, skin); s.px(5, 7, skin);
  s.rect(2, 8, 3, 2, pants);
  s.vline(2, 10, frame ? 2 : 1, pants); s.vline(4, 10, frame ? 1 : 2, pants);
  s.outline('#2a1f2b');
  return s;
}
