// Assembles the world: ground, landmarks, hand-placed scenery, and a dense city that fills every
// open block. Everything that stands up is depth-sorted by the centre of its footprint.
//
// It also builds `night`, a mirror of every standing sprite in black with its lit windows (and
// lamp glows) on top. The lighting renders that mirror additively after dark, so windows glow
// and anything in front of them still hides them.

import { AnimatedSprite, ColorMatrixFilter, Container, Graphics, Polygon, Sprite, type Renderer, type Spritesheet } from 'pixi.js';
import { buildings, type Building } from '../config/buildings';
import { buildGround } from './ground';
import { district, eachTile, groundAt, iso, scenery, type District } from './layout';

const VOX = 8;                                       // voxels per tile, matches tools/art/voxel.ts

type ModelMeta = { anchor: [number, number]; size: [number, number, number] };
type Meta = { models: Record<string, ModelMeta>; cityVariants: [string, number, number][]; seeds: number };

export type Landmark = { building: Building; sprite: Sprite; ring: Graphics; bubble: Graphics };

export const modelMeta = (sheet: Spritesheet, name: string) => (sheet.data.meta as unknown as Meta).models[name];

// A sprite whose position is its model's (0,0,0) corner: set it with iso(tx, ty).
export function modelSprite(sheet: Spritesheet, name: string, anim = false) {
  const m = modelMeta(sheet, anim ? `${name}_0` : name);
  const s = anim ? new AnimatedSprite(sheet.animations[name]) : new Sprite(sheet.textures[name]);
  s.pivot.set(m.anchor[0] + 2, m.anchor[1]);
  return { s, m };
}

// Footprint in whole tiles (at least one).
const tiles = (m: ModelMeta) => [Math.max(1, Math.round(m.size[0] / VOX)), Math.max(1, Math.round(m.size[1] / VOX))];

// A little newspaper speech bubble, drawn once and floated above a roof.
function newsBubble() {
  const g = new Graphics();
  g.roundRect(-9, -15, 18, 13, 3).fill(0xfffdf7).stroke({ color: 0x2a1f2b, width: 2 });
  g.poly([-3, -3, 3, -3, 0, 2]).fill(0xfffdf7).stroke({ color: 0x2a1f2b, width: 2 });
  g.rect(-2, -4, 4, 2).fill(0xfffdf7);
  g.rect(-5, -12, 10, 2).fill(0xe0433a);
  g.rect(-5, -9, 10, 1).fill(0x8a8fa8).rect(-5, -7, 7, 1).fill(0x8a8fa8);
  g.visible = false;
  return g;
}

export function buildScene(renderer: Renderer, sheet: Spritesheet) {
  const meta = sheet.data.meta as unknown as Meta;
  const things = new Container({ sortableChildren: true });
  const night = new Container({ sortableChildren: true });
  const taken = new Set<string>(), plates = new Set<string>();
  const key = (x: number, y: number) => `${x},${y}`;

  // Put a voxel sprite with its model origin on tile (tx, ty), and its mirror in the night layer.
  function place(name: string, tx: number, ty: number, anim = false) {
    const { s, m } = modelSprite(sheet, name, anim);
    if (s instanceof AnimatedSprite) { s.animationSpeed = 0.12; s.play(); }
    s.position.set(...iso(tx, ty));
    s.zIndex = tx + ty + (m.size[0] + m.size[1]) / VOX / 2;
    things.addChild(s);

    const dark = new Sprite(s.texture);
    dark.pivot.copyFrom(s.pivot); dark.position.copyFrom(s.position); dark.zIndex = s.zIndex;
    dark.tint = 0x000000;
    night.addChild(dark);
    const lit = sheet.textures[`${name}@lights`];
    if (lit) {
      const l = new Sprite(lit);
      l.pivot.copyFrom(s.pivot); l.position.copyFrom(s.position); l.zIndex = s.zIndex + 1e-4;
      night.addChild(l);
    }
    if (name === 'lamp') {
      const [x, y] = iso(tx + 0.06, ty + 0.06);
      const glow = new Graphics().circle(0, 0, 9).fill({ color: 0xffb347, alpha: 0.35 }).circle(0, 0, 4).fill({ color: 0xffe2a0, alpha: 0.9 });
      glow.position.set(x, y - 17);
      glow.zIndex = s.zIndex + 1e-4;
      night.addChild(glow);
    }
    return { s, m };
  }

  // Landmarks.
  const landmarks: Landmark[] = buildings.map((b) => {
    const [tx, ty] = b.at;
    const { s: sprite, m } = place(b.id, tx, ty);
    const [fw, fd] = tiles(m);
    for (let y = ty - 1; y < ty + fd + 1; y++) for (let x = tx - 1; x < tx + fw + 1; x++) taken.add(key(x, y));
    const [W, D, H] = m.size;
    // Hit area: the outline of the model's bounding box, in sprite pixels.
    const p = (x: number, y: number, z: number) => [m.anchor[0] + 2 + (x - y) * 2, m.anchor[1] + (x + y) - z * 2];
    sprite.hitArea = new Polygon([...p(0, 0, H), ...p(W, 0, H), ...p(W, 0, 0), ...p(W, D, 0), ...p(0, D, 0), ...p(0, D, H)]);
    sprite.eventMode = 'static';
    sprite.cursor = 'pointer';
    // Glowing footprint ring, shown on hover.
    const ring = new Graphics();
    const c = [iso(tx, ty), iso(tx + fw, ty), iso(tx + fw, ty + fd), iso(tx, ty + fd)].flat();
    ring.poly(c).fill({ color: 0xffe066, alpha: 0.25 }).poly(c).stroke({ color: 0xffe066, width: 3 });
    ring.visible = false;
    ring.zIndex = -1;
    // News bubble above the roof.
    const bubble = newsBubble();
    bubble.position.set(iso(tx + fw / 2, ty + fd / 2)[0], sprite.y - sprite.pivot.y + 2);
    return { building: b, sprite, ring, bubble };
  });

  // Hand-placed scenery.
  for (const p of scenery) {
    const { m } = place(p.sprite, p.x, p.y, p.anim);
    const [fw, fd] = tiles(m);
    for (let y = Math.floor(p.y); y < p.y + fd; y++) for (let x = Math.floor(p.x); x < p.x + fw; x++) taken.add(key(x, y));
  }

  // Fill open land. City districts get buildings packed tight; parks and Arlington get trees.
  let seed = 1234;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const free = (x: number, y: number, w: number, d: number) => {
    for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++)
      if (groundAt(i, j) !== 'grass' || taken.has(key(i, j)) || district(i, j) !== district(x, y)) return false;
    return true;
  };
  const mix: Record<District, string[]> = {
    downtown: ['office', 'office', 'tower', 'shop', 'brick'],
    foggy: ['brick', 'office', 'shop', 'rowhouses'],
    hill: ['rowhouses', 'rowhouses', 'shop', 'brick'],
    southwest: ['brick', 'shop', 'rowhouses', 'office', 'tower'],
    arlington: [], park: [],
  };
  eachTile((x, y) => {
    if (!free(x, y, 1, 1)) return;
    const d = district(x, y);
    const kinds = mix[d];
    if (kinds.length) {
      const options = meta.cityVariants.filter(([k]) => kinds.includes(k)).sort(() => rand() - 0.5).sort((a, b) => b[1] * b[2] - a[1] * a[2]);
      const fit = options.find(([, w, h]) => free(x, y, w, h) && rand() < 0.85);
      if (fit) {
        const [k, w, h] = fit;
        place(`city-${k}-${w}x${h}-${Math.floor(rand() * meta.seeds)}`, x, y);
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { taken.add(key(i, j)); plates.add(key(i, j)); }
        return;
      }
    }
    // Leftover single tiles: greenery.
    const r = rand();
    if (d === 'arlington') { if (r < 0.7) place(r < 0.35 ? 'tree-pine-0' : `tree-oak-${Math.floor(r * 9) % 3}`, x + 0.1, y + 0.1); }
    else if (r < 0.55) place(`tree-${r < 0.3 ? 'oak' : 'elm'}-${Math.floor(r * 30) % 3}`, x + rand() * 0.3, y + rand() * 0.3);
    else if (r < 0.75) place(r < 0.65 ? 'shrub-flowers' : 'shrub', x + 0.3, y + 0.3);
    else if (r < 0.8) place('flowerbed', x + 0.1, y + 0.3);
    taken.add(key(x, y));
  });

  const world = new Container();
  const ground = buildGround(renderer, sheet, plates);
  const bubbles = new Container();
  for (const l of landmarks) { things.addChild(l.ring); bubbles.addChild(l.bubble); }
  world.addChild(ground, things, bubbles);

  // Brighten the hovered landmark a touch.
  const glow = new ColorMatrixFilter();
  glow.brightness(1.12, false);

  return { world, things, night, landmarks, glow, blocked: taken };
}
