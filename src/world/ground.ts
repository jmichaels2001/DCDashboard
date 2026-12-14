// Turns the layout's tile grid into display objects: animated water sitting a few pixels low,
// and one baked texture for the land (tiles, river embankments, lane markings).

import { AnimatedSprite, Container, Graphics, RenderTexture, Sprite, type Renderer, type Spritesheet } from 'pixi.js';
import { TW, TH, WORLD_W, WORLD_H, eachTile, groundAt, iso, roads, type Ground } from './layout';

const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
const WATER_DROP = 5;                 // water sits this many px below the land around it
const isWet = (g: Ground) => g === 'water' || g === 'pool';

function tileFor(g: Ground, x: number, y: number): string {
  switch (g) {
    case 'grass': { const h = hash(x, y) % 10; return h < 5 ? 'grass0' : h < 8 ? 'grass1' : h < 9 ? 'grass2' : 'grass3'; }
    case 'lawn': return (x + y) % 2 ? 'lawnA' : 'lawnB';
    default: return g;
  }
}

const diamond = (x: number, y: number, dy = 0) => {
  const [cx, cy] = iso(x, y);
  return [cx, cy + dy, cx + TW / 2, cy + TH / 2 + dy, cx, cy + TH + dy, cx - TW / 2, cy + TH / 2 + dy];
};

// Embankment faces where land meets water on the near (+x / +y) sides, so water reads as lower.
function banks(g: Graphics) {
  eachTile((x, y) => {
    if (isWet(groundAt(x, y))) return;
    const [cx, cy] = iso(x, y);
    const left = [cx - TW / 2, cy + TH / 2], bottom = [cx, cy + TH], right = [cx + TW / 2, cy + TH / 2];
    if (isWet(groundAt(x, y + 1)))
      g.poly([left[0], left[1], bottom[0], bottom[1], bottom[0], bottom[1] + WATER_DROP, left[0], left[1] + WATER_DROP]).fill(0xc9b48f);
    if (isWet(groundAt(x + 1, y)))
      g.poly([bottom[0], bottom[1], right[0], right[1], right[0], right[1] + WATER_DROP, bottom[0], bottom[1] + WATER_DROP]).fill(0xa8936f);
  });
}

// Yellow centre dashes along every road, zebra crossings just before intersections.
function markings(g: Graphics) {
  const dash = (a: [number, number], b: [number, number], color: number) => g.poly([a[0], a[1] - 1, b[0], b[1] - 1, b[0], b[1] + 1, a[0], a[1] + 1]).fill(color);
  const isRoad = (x: number, y: number) => groundAt(x, y) === 'road';
  for (const r of roads) {
    const len = r.horizontal ? r.w : r.h;
    for (let i = 0; i < len; i++) {
      const tx = r.horizontal ? r.x + i : r.x, ty = r.horizontal ? r.y : r.y + i;
      const crossing = r.horizontal ? isRoad(tx, ty - 1) || isRoad(tx, ty + 2) : isRoad(tx - 1, ty) || isRoad(tx + 2, ty);
      if (!isRoad(tx, ty) || crossing) continue;
      if (r.horizontal) dash(iso(tx + 0.2, r.y + 1), iso(tx + 0.7, r.y + 1), 0xf5d76e);
      else dash(iso(r.x + 1, ty + 0.2), iso(r.x + 1, ty + 0.7), 0xf5d76e);
      const nextCrossing = r.horizontal ? isRoad(tx + 1, ty - 1) || isRoad(tx + 1, ty + 2) : isRoad(tx - 1, ty + 1) || isRoad(tx + 2, ty + 1);
      if (nextCrossing) for (let k = 0.15; k < 2; k += 0.3) {
        if (r.horizontal) dash(iso(tx + 0.55, r.y + k), iso(tx + 0.95, r.y + k), 0xf4f4f4);
        else dash(iso(r.x + k, ty + 0.55), iso(r.x + k, ty + 0.95), 0xf4f4f4);
      }
    }
  }
}

// plates: tiles under city buildings, drawn as pavement instead of grass.
export function buildGround(renderer: Renderer, sheet: Spritesheet, plates: Set<string>): Container {
  const layer = new Container();

  const deep = new Graphics();
  const water = new Container();
  eachTile((x, y) => {
    const g = groundAt(x, y);
    if (!isWet(g)) return;
    deep.poly(diamond(x, y)).fill(0x2f86c8);
    const s = new AnimatedSprite(sheet.animations[g]);
    const [cx, cy] = iso(x, y);
    s.position.set(cx - TW / 2, cy + WATER_DROP);
    s.animationSpeed = 0.025;
    s.gotoAndPlay(hash(x, y) % 3);
    water.addChild(s);
  });

  const land = new Container();
  eachTile((x, y) => {
    const g = groundAt(x, y);
    if (isWet(g)) return;
    const s = new Sprite(sheet.textures[plates.has(`${x},${y}`) ? 'sidewalk' : tileFor(g, x, y)]);
    const [cx, cy] = iso(x, y);
    s.position.set(cx - TW / 2, cy);
    land.addChild(s);
  });
  const lines = new Graphics();
  banks(lines);
  markings(lines);
  land.addChild(lines);

  // Bake the land: thousands of tiles become one texture and one draw call.
  const baked = RenderTexture.create({ width: WORLD_W, height: WORLD_H, scaleMode: 'nearest' });
  renderer.render({ container: land, target: baked });
  land.destroy({ children: true });

  layer.addChild(deep, water, new Sprite(baked));
  return layer;
}
