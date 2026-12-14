// Turns the layout's tile grid into display objects: one baked texture for the still ground,
// plus animated sprites for water so the river and pools shimmer.

import { AnimatedSprite, Container, Graphics, RenderTexture, Sprite, type Renderer, type Spritesheet } from 'pixi.js';
import { COLS, ROWS, TILE, groundAt, roads, type Ground } from './layout';

// Deterministic per-tile noise, so variants and mowing stripes don't move between reloads.
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

function tileFor(g: Ground, x: number, y: number): string {
  switch (g) {
    case 'grass': { const h = hash(x, y) % 10; return h < 5 ? 'grass0' : h < 8 ? 'grass1' : h < 9 ? 'grass2' : 'grass3'; }
    case 'lawn': return x % 4 < 2 ? 'lawnLight' : 'lawnDark';   // mowed stripes
    default: return g;
  }
}

// Yellow centre dashes along every road, and zebra crossings where roads meet.
function markings(g: Graphics) {
  const crosses = (h: typeof roads[number], v: typeof roads[number]) => v.x >= h.x && v.x < h.x + h.w && h.y >= v.y && h.y < v.y + v.h;
  for (const r of roads) {
    const others = roads.filter((o) => o.horizontal !== r.horizontal);
    const len = r.horizontal ? r.w : r.h;
    for (let i = 0; i < len; i += 1) {
      const tx = r.horizontal ? r.x + i : r.x, ty = r.horizontal ? r.y : r.y + i;
      const nearCrossing = others.some((o) => r.horizontal
        ? crosses(r, o) && tx >= o.x - 1 && tx <= o.x + o.w
        : crosses(o, r) && ty >= o.y - 1 && ty <= o.y + o.h);
      if (groundAt(tx, ty) !== 'road') continue;
      if (nearCrossing) continue;
      if (r.horizontal) g.rect(tx * TILE + 3, (r.y + 1) * TILE - 1, 9, 2).fill(0xf5d76e);
      else g.rect((r.x + 1) * TILE - 1, ty * TILE + 3, 2, 9).fill(0xf5d76e);
    }
    for (const o of others) {
      const [h, v] = r.horizontal ? [r, o] : [o, r];
      if (!crosses(h, v) || !r.horizontal || groundAt(v.x, h.y) !== 'road') continue;
      for (const cx of [v.x - 1, v.x + v.w]) for (let j = 1; j < h.h * TILE; j += 4) g.rect(cx * TILE + 2, h.y * TILE + j, 12, 2).fill(0xf4f4f4);
    }
  }
}

export function buildGround(renderer: Renderer, sheet: Spritesheet): Container {
  const layer = new Container();
  const still = new Container();
  const shore = new Graphics();

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const g = groundAt(x, y);
    if (g === 'water' || g === 'pool') {
      const s = new AnimatedSprite(sheet.animations[g]);
      s.position.set(x * TILE, y * TILE);
      s.animationSpeed = 0.03;
      s.gotoAndPlay(hash(x, y) % 3);
      layer.addChild(s);
      // Foam or a stone rim where water meets land.
      const rim = g === 'pool' ? 0xdcd2bf : 0xc8f2ff;
      for (const [dx, dy, rx, ry, rw, rh] of [[0, -1, 0, 0, TILE, 2], [0, 1, 0, TILE - 2, TILE, 2], [-1, 0, 0, 0, 2, TILE], [1, 0, TILE - 2, 0, 2, TILE]]) {
        const n = groundAt(x + dx, y + dy);
        if (n !== 'water' && n !== 'pool' && x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS)
          shore.rect(x * TILE + rx, y * TILE + ry, rw, rh).fill(rim);
      }
      continue;
    }
    const s = new Sprite(sheet.textures[tileFor(g, x, y)]);
    s.position.set(x * TILE, y * TILE);
    still.addChild(s);
  }

  // Bake the still ground into one texture: thousands of tiles become a single draw call.
  const baked = RenderTexture.create({ width: COLS * TILE, height: ROWS * TILE, scaleMode: 'nearest' });
  renderer.render({ container: still, target: baked });
  still.destroy({ children: true });

  layer.addChildAt(new Sprite(baked), 0);
  layer.addChild(shore);
  const lines = new Graphics();
  markings(lines);
  layer.addChild(lines);
  return layer;
}
