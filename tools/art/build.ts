// Builds every sprite into one texture atlas: public/sprites/atlas.png + atlas.json (PixiJS
// spritesheet format). Run with `npm run art` after changing anything in tools/art.

import { PNG } from 'pngjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Sprite } from './paint.ts';
import { landmarks } from './landmarks.ts';
import { tiles } from './tiles.ts';
import * as props from './props.ts';

const frames: Record<string, Sprite> = {};
const animations: Record<string, string[]> = {};
const flags: Record<string, [number, number]> = {};

const add = (name: string, s: Sprite) => { frames[name] = s; };
const anim = (name: string, list: Sprite[]) => { animations[name] = list.map((s, i) => { add(`${name}_${i}`, s); return `${name}_${i}`; }); };

for (const [name, make] of Object.entries(landmarks)) {
  const { sprite, flag } = make();
  add(name, sprite);
  if (flag) flags[name] = flag;
}
for (const [name, s] of Object.entries(tiles)) add(name, s);
anim('water', [tiles.water0, tiles.water1, tiles.water2]);
anim('pool', [tiles.pool0, tiles.pool1, tiles.pool2]);

add('tree', props.tree());
add('treeDeep', props.tree(['#9ad06a', '#5fae48', '#3f8a36', '#2a5e2a']));
add('treeCherry', props.tree(['#ffe4f0', '#ffc1da', '#f39abd', '#c86a92']));
add('pine', props.pine());
add('shrub', props.shrub()); add('shrubFlowers', props.shrub(true));
add('flowerbed', props.flowerbed());
add('lamp', props.lamp());
add('bench', props.bench());
add('flagRing', props.flagRing());
add('bubble', props.bubble());
anim('fountain', props.fountain());
props.carColors.forEach((c, i) => { add(`carH${i}`, props.carH(c)); add(`carV${i}`, props.carV(c)); });
props.shirtColors.forEach((_, i) => {
  const all = props.walkers().slice(i * 4, i * 4 + 4);
  anim(`walkDown${i}`, all.slice(0, 2));
  anim(`walkSide${i}`, all.slice(2, 4));
});
for (let i = 0; i < 6; i++) add(`rowhouse${i}`, props.rowhouse(i));
for (let i = 0; i < 4; i++) add(`office${i}`, props.officeBlock(i));

// Shelf packing: tallest first, left to right, 1px gutter so neighbours never bleed.
const W = 1024;
const order = Object.entries(frames).sort((a, b) => b[1].h - a[1].h);
const pos: Record<string, { x: number; y: number }> = {};
let x = 0, y = 0, shelf = 0;
for (const [name, s] of order) {
  if (x + s.w > W) { x = 0; y += shelf + 1; shelf = 0; }
  pos[name] = { x, y };
  x += s.w + 1; shelf = Math.max(shelf, s.h);
}
const H = 2 ** Math.ceil(Math.log2(y + shelf));

const png = new PNG({ width: W, height: H });
png.data.fill(0);
for (const [name, s] of order) {
  const { x: ox, y: oy } = pos[name];
  for (let j = 0; j < s.h; j++) png.data.set(s.data.subarray(j * s.w * 4, (j + 1) * s.w * 4), ((oy + j) * W + ox) * 4);
}

mkdirSync('public/sprites', { recursive: true });
writeFileSync('public/sprites/atlas.png', PNG.sync.write(png));
writeFileSync('public/sprites/atlas.json', JSON.stringify({
  frames: Object.fromEntries(order.map(([n, s]) => [n, { frame: { ...pos[n], w: s.w, h: s.h }, sourceSize: { w: s.w, h: s.h }, spriteSourceSize: { x: 0, y: 0, w: s.w, h: s.h } }])),
  animations,
  meta: { image: 'atlas.png', size: { w: W, h: H }, scale: 1, flags },
}));
console.log(`atlas ${W}x${H}, ${order.length} frames`);
