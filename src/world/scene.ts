// Assembles the world: ground, scenery, city blocks, the clickable landmarks with their flags,
// and the news bubbles. Everything that stands up is depth-sorted by where it touches the ground.

import { AnimatedSprite, Container, Graphics, Sprite, type Renderer, type Spritesheet, type Texture } from 'pixi.js';
import { buildings, type Building } from '../config/buildings';
import { buildGround } from './ground';
import { COLS, ROWS, TILE, groundAt, scenery } from './layout';

export const branchColor = { legislative: 0x2f6fe0, executive: 0xe0433a, judicial: 0x8a4fd6 };

export type Landmark = { building: Building; sprite: Sprite; outline: Container; bubble: Container; flag: Graphics };

// Put a sprite so its bottom-centre sits at a pixel point, and sort it by that point.
function stand(s: Sprite, x: number, y: number) {
  s.anchor.set(0.5, 1);
  s.position.set(Math.round(x), Math.round(y));
  s.zIndex = y;
  return s;
}

// A highlight ring made from four yellow copies of the sprite nudged by one pixel.
function outlineOf(tex: Texture) {
  const c = new Container();
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
    const s = new Sprite(tex);
    s.position.set(dx, dy);
    s.tint = 0xffe066;
    c.addChild(s);
  }
  c.visible = false;
  return c;
}

export function buildScene(renderer: Renderer, sheet: Spritesheet) {
  const world = new Container();
  const things = new Container({ sortableChildren: true });
  world.addChild(buildGround(renderer, sheet), things);

  const taken = new Set<string>();
  const claim = (x: number, y: number, w: number, h: number) => {
    for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) taken.add(`${i},${j}`);
  };

  // Landmarks.
  const flags = sheet.data.meta as unknown as { flags: Record<string, [number, number]> };
  const landmarks: Landmark[] = buildings.map((b) => {
    const tex = sheet.textures[b.id];
    const [tx, ty] = b.at, px = tx * TILE, py = ty * TILE;
    claim(tx - 1, ty - 1, tex.width / TILE + 2, tex.height / TILE + 2);

    const holder = new Container({ zIndex: py + tex.height });
    holder.position.set(px, py);
    const outline = outlineOf(tex);
    const sprite = new Sprite(tex);
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    const flag = new Graphics();
    const [fx, fy] = flags.flags[b.id] ?? [0, 0];
    flag.position.set(fx, fy);
    flag.tint = branchColor[b.branch];
    const bubble = new Container();
    bubble.addChild(new Sprite(sheet.textures.bubble));
    bubble.position.set(tex.width / 2 - 10, -14);
    bubble.visible = false;
    holder.addChild(outline, sprite, flag, bubble);
    things.addChild(holder);
    return { building: b, sprite, outline, bubble, flag };
  });

  // Hand-placed scenery.
  for (const p of scenery) {
    const s = p.anim ? new AnimatedSprite(sheet.animations[p.sprite]) : new Sprite(sheet.textures[p.sprite]);
    if (s instanceof AnimatedSprite) { s.animationSpeed = 0.15; s.play(); }
    things.addChild(stand(s, p.x * TILE, p.y * TILE));
    claim(p.x - 1, p.y - 2, 2, 2);
  }
  claim(22, 26, 9, 10);   // Lincoln Memorial
  claim(44, 22, 8, 14);   // Monument

  // Fill the remaining open grass with city: office blocks downtown, row houses elsewhere, trees between.
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const open = (x: number, y: number, w: number, h: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
      if (i < 0 || j < 0 || i >= COLS || j >= ROWS || groundAt(i, j) !== 'grass' || taken.has(`${i},${j}`)) return false;
    return true;
  };
  for (let y = 0; y < ROWS; y += 1) for (let x = 0; x < COLS; x += 1) {
    if (!open(x, y, 1, 1)) continue;
    const downtown = y < 24 && x > 20;
    if (downtown && open(x, y, 3, 4) && rand() < 0.7) {
      things.addChild(stand(new Sprite(sheet.textures[`office${Math.floor(rand() * 4)}`]), (x + 1.5) * TILE, (y + 3.5) * TILE));
      claim(x, y, 3, 4);
    } else if (!downtown && x > 8 && open(x, y, 5, 2) && rand() < 0.35) {
      for (let i = 0; i < 4; i++) things.addChild(stand(new Sprite(sheet.textures[`rowhouse${Math.floor(rand() * 6)}`]), x * TILE + 10 + i * 19, (y + 2) * TILE + 2));
      claim(x, y, 5, 2);
    } else if (rand() < 0.45) {
      const kind = x < 3 || y > 50 ? 'pine' : rand() < 0.5 ? 'tree' : rand() < 0.5 ? 'treeDeep' : rand() < 0.6 ? 'shrubFlowers' : 'shrub';
      things.addChild(stand(new Sprite(sheet.textures[kind]), (x + 0.5) * TILE + (rand() - 0.5) * 6, (y + 1) * TILE));
      claim(x, y, 1, 1);
    }
  }

  // Flags ripple: redraw each frame as columns offset by a sine wave.
  const wave = (t: number) => {
    for (const l of landmarks) {
      const f = l.flag;
      f.clear();
      for (let i = 0; i < 9; i++) f.rect(i, Math.round(Math.sin(t / 8 + i / 2) * 1.2), 1, 5).fill(0xffffff);
    }
  };

  return { world, things, landmarks, wave };
}
