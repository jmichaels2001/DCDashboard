// Builds every sprite into one texture atlas: public/sprites/atlas.png + atlas.json (PixiJS
// spritesheet format). Run with `npm run art` after changing anything in tools/art.
//
// Voxel sprites also record, in meta.models, where their (0,0,0) corner sits in the image
// (anchor) and their size in voxels, so the game can place them on the tile grid exactly.
// Lit windows go into a second frame named "<name>@lights" for the night layer.

import { PNG } from 'pngjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Sprite } from './paint.ts';
import { render, type Vox } from './voxel.ts';
import { landmarkModels } from './iso/landmarks.ts';
import { cityBuilding, type Kind } from './iso/city.ts';
import * as props from './iso/props.ts';
import { groundTiles, person, SHIRTS } from './iso/ground.ts';

const frames: Record<string, Sprite> = {};
const animations: Record<string, string[]> = {};
const models: Record<string, { anchor: [number, number]; size: [number, number, number] }> = {};

const hasPixels = (s: Sprite) => { for (let i = 3; i < s.data.length; i += 4) if (s.data[i]) return true; return false; };

function model(name: string, m: Vox, shadow = true) {
  const r = render(m, { shadow });
  frames[name] = r.sprite;
  if (hasPixels(r.lights)) frames[`${name}@lights`] = r.lights;
  models[name] = { anchor: r.anchor, size: r.size };
}

// Landmarks.
for (const [name, make] of Object.entries(landmarkModels)) model(name, make());

// City buildings: several seeds per kind and footprint (tiles).
export const cityVariants: [Kind, number, number][] = [
  ['rowhouses', 2, 1], ['rowhouses', 3, 1], ['rowhouses', 4, 1],
  ['shop', 1, 1], ['shop', 2, 1], ['shop', 2, 2],
  ['brick', 2, 1], ['brick', 2, 2],
  ['office', 2, 2], ['office', 3, 2], ['office', 2, 3],
  ['tower', 2, 2],
];
const SEEDS = 4;
for (const [kind, w, d] of cityVariants) for (let s = 0; s < SEEDS; s++) model(`city-${kind}-${w}x${d}-${s}`, cityBuilding(kind, w, d, s * 13 + w * 5 + d));

// Scenery.
for (const [k, seeds] of [['oak', 3], ['elm', 3], ['cherry', 2], ['pine', 1]] as const)
  for (let s = 0; s < seeds; s++) model(`tree-${k}-${s}`, props.tree(k, s * 5 + 1));
model('shrub', props.shrub()); model('shrub-flowers', props.shrub(true));
model('hedge', props.hedge(8)); model('flowerbed', props.flowerbed());
model('lamp', props.lamp(), false); model('bench', props.bench());
model('flag-ring', props.flagRing());
for (let i = 0; i < 4; i++) model(`stall-${i}`, props.stall(['#e0433a', '#2f78e0', '#3fae6a', '#f2c14e'][i]));
for (let i = 0; i < 4; i++) model(`umbrella-${i}`, props.umbrellaTable(['#e0433a', '#2f78e0', '#3fae6a', '#ff8c42'][i]));
for (let f = 0; f < 3; f++) model(`fountain_${f}`, props.fountain(f));
animations.fountain = ['fountain_0', 'fountain_1', 'fountain_2'];

// Vehicles: one sprite per colour per axis.
props.CAR_COLORS.forEach((c, i) => { model(`car-x-${i}`, props.car(c, 'x')); model(`car-y-${i}`, props.car(c, 'y')); });
model('bus-x', props.bus('x')); model('bus-y', props.bus('y'));
for (let i = 0; i < 3; i++) for (const a of ['x', 'y'] as const) model(`truck-${a}-${i}`, props.foodTruck(['#f2c14e', '#ff7a9c', '#1f9e9e'][i], a));

// Ground tiles.
for (const [n, s] of Object.entries(groundTiles)) frames[n] = s;
animations.water = ['water0', 'water1', 'water2'];
animations.pool = ['pool0', 'pool1', 'pool2'];

// People.
SHIRTS.forEach((c, i) => {
  for (const back of [false, true]) {
    const dir = back ? 'back' : 'front';
    animations[`walk-${dir}-${i}`] = [0, 1].map((f) => { const n = `person-${dir}-${i}-${f}`; frames[n] = person(c, i, f as 0 | 1, back); return n; });
  }
});

// Shelf packing, tallest first, with a 1px gutter.
const W = 2048;
const order = Object.entries(frames).sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w);
const pos: Record<string, { x: number; y: number }> = {};
let x = 0, y = 0, shelf = 0;
for (const [name, s] of order) {
  if (x + s.w > W) { x = 0; y += shelf + 1; shelf = 0; }
  pos[name] = { x, y };
  x += s.w + 1; shelf = Math.max(shelf, s.h);
}
const H = 2 ** Math.ceil(Math.log2(y + shelf));
if (H > 4096) throw new Error(`atlas too tall: ${H}`);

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
  meta: { image: 'atlas.png', size: { w: W, h: H }, scale: 1, models, cityVariants, seeds: SEEDS },
}));
console.log(`atlas ${W}x${H}, ${order.length} frames`);
