// City life: cars and buses driving the avenues, people strolling the sidewalks and paths.
// Purely decorative. Positions are in tiles; depth is x + y, like everything else in the scene.

import { AnimatedSprite, type Container, type Spritesheet } from 'pixi.js';
import { COLS, ROWS, groundAt, iso, roads } from './layout';
import { modelSprite } from './scene';

type Mover = (dt: number) => void;

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(xs: T[]) => xs[rand(xs.length)];
const CAR_COLORS = 7;                  // matches tools/art/iso/props.ts
const VOX = 8;

// Stretches of road with no water or gaps, so traffic never drives into the river.
type Lane = { axis: 'x' | 'y'; at: number; from: number; to: number };
function lanes(): Lane[] {
  const out: Lane[] = [];
  for (const r of roads) {
    const axis = r.horizontal ? 'x' : 'y';
    const [start, len, at] = r.horizontal ? [r.x, r.w, r.y] : [r.y, r.h, r.x];
    const ok = (i: number) => [0, 1].every((k) => (r.horizontal ? groundAt(i, at + k) : groundAt(at + k, i)) === 'road');
    for (let i = start; i < start + len; ) {
      let j = i;
      while (j < start + len && ok(j)) j++;
      if (j - i >= 4) out.push({ axis, at, from: i, to: j });
      i = j + 1;
    }
  }
  return out;
}

function vehicle(sheet: Spritesheet, things: Container, lane: Lane): Mover {
  const r = Math.random();
  const kind = r < 0.08 ? 'bus' : r < 0.14 ? `truck-${lane.axis}-${rand(3)}` : `car-${lane.axis}-${rand(CAR_COLORS)}`;
  const name = kind === 'bus' ? `bus-${lane.axis}` : kind;
  const { s, m } = modelSprite(sheet, name);
  things.addChild(s);
  const forward = Math.random() < 0.5;
  // Keep right: heading +x uses the +y lane; heading +y (south) uses the -x lane.
  const side = lane.axis === 'x' ? (forward ? 1.5 : 0.5) : (forward ? 0.5 : 1.5);
  const [len, wide] = lane.axis === 'x' ? [m.size[0] / VOX, m.size[1] / VOX] : [m.size[1] / VOX, m.size[0] / VOX];
  const speed = (0.025 + Math.random() * 0.02) * (forward ? 1 : -1);
  let p = lane.from + Math.random() * (lane.to - lane.from - len);
  return (dt) => {
    p += speed * dt;
    if (p > lane.to - len) p = lane.from; else if (p < lane.from) p = lane.to - len;
    const [tx, ty] = lane.axis === 'x' ? [p, lane.at + side - wide / 2] : [lane.at + side - wide / 2, p];
    s.position.set(...iso(tx, ty));
    s.zIndex = tx + ty + (len + wide) / 2;
  };
}

const walkable = (x: number, y: number) => ['sidewalk', 'gravel', 'plaza', 'cobble'].includes(groundAt(x, y));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

function walker(sheet: Spritesheet, things: Container, blocked: Set<string>): Mover | null {
  const ok = (x: number, y: number) => walkable(x, y) && !blocked.has(`${x},${y}`);
  let x = 0, y = 0;
  for (let tries = 0; tries < 300 && !ok(x, y); tries++) { x = rand(COLS); y = rand(ROWS); }
  if (!ok(x, y)) return null;
  const look = rand(10);
  const s = new AnimatedSprite(sheet.animations[`walk-front-${look}`]);
  s.anchor.set(0.5, 12 / 13);
  s.animationSpeed = 0.1;
  things.addChild(s);
  // Each walker keeps to its own line inside the tile, so crowds do not stack on one pixel.
  const ox = 0.2 + Math.random() * 0.6, oy = 0.2 + Math.random() * 0.6;
  let dx = 0, dy = 0, t = 1, pause = 0;
  const speed = 0.008 + Math.random() * 0.006;

  const turn = () => {
    const options = DIRS.filter(([ax, ay]) => ok(x + ax, y + ay));
    const ahead = options.find(([ax, ay]) => ax === dx && ay === dy);
    [dx, dy] = ahead && Math.random() < 0.85 ? ahead : pick(options) ?? [0, 0];
    // Walking toward the viewer (+x or +y) shows the face; away shows the back.
    s.textures = sheet.animations[`walk-${dx + dy > 0 ? 'front' : 'back'}-${look}`];
    s.scale.x = dx - dy > 0 ? 1 : -1;
    s.play();
    t = 0;
    if (Math.random() < 0.04) pause = 60 + rand(160);     // stop to look around
  };
  turn();

  return (dt) => {
    if (pause > 0) { pause -= dt; s.gotoAndStop(0); if (pause <= 0) s.play(); return; }
    t += speed * dt;
    if (t >= 1) { x += dx; y += dy; turn(); }
    const tx = x + ox + dx * t, ty = y + oy + dy * t;
    s.position.set(...iso(tx, ty));
    s.zIndex = tx + ty;
  };
}

export function startLife(sheet: Spritesheet, things: Container, blocked: Set<string>) {
  const all = lanes();
  const movers: Mover[] = [
    ...all.flatMap((l) => Array.from({ length: Math.max(1, Math.round((l.to - l.from) / 6)) }, () => vehicle(sheet, things, l))),
    ...Array.from({ length: 260 }, () => walker(sheet, things, blocked)).filter((m): m is Mover => !!m),
  ];
  return (dt: number) => { for (const m of movers) m(dt); };
}
