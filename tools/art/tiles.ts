// 16 x 16 ground tiles. Variants of the same terrain are picked by position at runtime so the
// ground never looks like a repeating checkerboard.

import { Sprite, P } from './paint.ts';

const T = 16;
const rand = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function grass(v: number): Sprite {
  const s = new Sprite(T, T), r = rand(v * 97 + 13);
  s.rect(0, 0, T, T, P.grass[1]);
  for (let i = 0; i < 10; i++) s.px(r() * T, r() * T, P.grass[2]);
  for (let i = 0; i < 4; i++) { const x = r() * 14 + 1, y = r() * 13 + 2; s.px(x, y, P.grass[3]); s.px(x + 1, y - 1, P.grass[2]); s.px(x - 1, y - 1, P.grass[2]); }  // tufts
  for (let i = 0; i < 4; i++) s.px(r() * T, r() * T, P.grass[0]);
  if (v === 3) for (let i = 0; i < 3; i++) { const x = r() * 13 + 1, y = r() * 13 + 1; s.px(x, y, P.flower[i % 3]); s.px(x, y + 1, P.grass[3]); }
  return s;
}

function lawn(dark: boolean): Sprite {
  const s = new Sprite(T, T);
  s.rect(0, 0, T, T, dark ? P.grass[2] : P.grass[1]);
  for (let i = 0; i < T; i += 4) s.px((i * 7) % T, i, dark ? P.grass[3] : P.grass[0]);
  return s;
}

function gravel(): Sprite {
  const s = new Sprite(T, T), r = rand(5);
  s.rect(0, 0, T, T, P.path[1]);
  for (let i = 0; i < 18; i++) s.px(r() * T, r() * T, i % 3 ? P.path[2] : P.path[0]);
  return s;
}

function sidewalk(): Sprite {
  const s = new Sprite(T, T);
  s.rect(0, 0, T, T, '#e2dfd8');
  s.hline(0, 0, T, '#c9c5bb'); s.vline(0, 0, T, '#c9c5bb'); s.hline(0, 8, T, '#d3cfc6'); s.vline(8, 0, 8, '#d3cfc6');
  s.px(4, 4, '#f2f0ea'); s.px(12, 11, '#f2f0ea');
  return s;
}

function plaza(): Sprite {
  const s = new Sprite(T, T);
  s.rect(0, 0, T, T, P.marble[1]);
  s.hline(0, 0, T, P.marble[2]); s.vline(0, 0, T, P.marble[2]); s.px(1, 1, P.marble[0]); s.px(9, 9, P.marble[0]);
  s.hline(0, 8, T, P.marble[2]); s.vline(8, 0, T, P.marble[2]);
  return s;
}

function road(mark: '' | 'h' | 'v' | 'x'): Sprite {
  const s = new Sprite(T, T), r = rand(mark.length + 3);
  s.rect(0, 0, T, T, P.road[1]);
  for (let i = 0; i < 12; i++) s.px(r() * T, r() * T, i % 2 ? P.road[0] : P.road[2]);
  if (mark === 'h') s.rect(2, 7, 8, 2, '#f5d76e');
  if (mark === 'v') s.rect(7, 2, 2, 8, '#f5d76e');
  if (mark === 'x') for (let i = 0; i < T; i += 4) s.rect(i, 0, 2, T, '#f4f4f4');   // crosswalk
  return s;
}

function water(f: number, pool = false): Sprite {
  const s = new Sprite(T, T);
  s.rect(0, 0, T, T, pool ? P.water[1] : P.water[2]);
  const hi = pool ? P.water[0] : P.water[1];
  for (const [x, y] of [[2, 3], [9, 7], [4, 12], [12, 1]]) s.hline((x + f * 2) % 14, y, 3, hi);
  return s;
}

export const tiles = {
  grass0: grass(0), grass1: grass(1), grass2: grass(2), grass3: grass(3),
  lawnLight: lawn(false), lawnDark: lawn(true),
  gravel: gravel(), sidewalk: sidewalk(), plaza: plaza(),
  road: road(''), roadH: road('h'), roadV: road('v'), crosswalk: road('x'),
  water0: water(0), water1: water(1), water2: water(2),
  pool0: water(0, true), pool1: water(1, true), pool2: water(2, true),
};
