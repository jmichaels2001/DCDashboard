// City life: cars driving the avenues and people strolling the paths. Purely decorative.

import { AnimatedSprite, Sprite, type Container, type Spritesheet } from 'pixi.js';
import { COLS, ROWS, TILE, groundAt, roads } from './layout';

type Mover = { tick: (dt: number) => void };

const walkable = (x: number, y: number) => ['sidewalk', 'gravel', 'plaza'].includes(groundAt(x, y));
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const rand = (n: number) => Math.floor(Math.random() * n);

function car(sheet: Spritesheet, things: Container): Mover {
  const r = roads[rand(roads.length)];
  const forward = Math.random() < 0.5;                    // right/down vs left/up
  const color = rand(6);
  const s = new Sprite(sheet.textures[`${r.horizontal ? 'carH' : 'carV'}${color}`]);
  s.anchor.set(0.5, 1);
  // Drive on the right: eastbound/southbound use the lower/right lane.
  const lane = forward ? 1 : 0;
  if (r.horizontal) { s.scale.x = forward ? 1 : -1; s.y = (r.y + lane) * TILE + 13; }
  else { s.scale.y = 1; s.x = (r.x + (forward ? 0 : 1)) * TILE + 8; }
  const [from, to] = r.horizontal ? [r.x * TILE, (r.x + r.w) * TILE] : [r.y * TILE, (r.y + r.h) * TILE];
  let p = from + Math.random() * (to - from);
  const speed = 0.6 + Math.random() * 0.6;
  things.addChild(s);
  return {
    tick(dt) {
      p += (forward ? 1 : -1) * speed * dt;
      if (p > to) p = from; if (p < from) p = to;
      if (r.horizontal) s.x = p; else s.y = p + 12;
      s.zIndex = s.y;
    },
  };
}

function walker(sheet: Spritesheet, things: Container): Mover | null {
  let x = 0, y = 0;
  for (let tries = 0; tries < 200 && !walkable(x, y); tries++) { x = rand(COLS); y = rand(ROWS); }
  if (!walkable(x, y)) return null;
  const look = rand(7);
  const s = new AnimatedSprite(sheet.animations[`walkDown${look}`]);
  s.anchor.set(0.5, 1);
  s.animationSpeed = 0.1;
  s.play();
  things.addChild(s);
  let [dx, dy] = DIRS[rand(4)];
  let px = x * TILE + 8, py = y * TILE + 12, left = 0;
  const speed = 0.25 + Math.random() * 0.2;
  let pause = 0;

  const turn = () => {
    const options = DIRS.filter(([ax, ay]) => walkable(x + ax, y + ay));
    const ahead = options.find(([ax, ay]) => ax === dx && ay === dy);
    [dx, dy] = ahead && Math.random() < 0.8 ? ahead : options[rand(options.length)] ?? [0, 0];
    s.textures = sheet.animations[dx ? `walkSide${look}` : `walkDown${look}`];
    s.scale.x = dx < 0 ? -1 : 1;
    s.play();
    left = TILE;
    if (Math.random() < 0.05) pause = 60 + rand(120);   // stop to look around
  };
  turn();

  return {
    tick(dt) {
      if (pause > 0) { pause -= dt; s.gotoAndStop(0); if (pause <= 0) s.play(); return; }
      const step = speed * dt;
      px += dx * step; py += dy * step; left -= step;
      if (left <= 0) { x += dx; y += dy; px = x * TILE + 8; py = y * TILE + 12; turn(); }
      s.position.set(Math.round(px), Math.round(py));
      s.zIndex = py;
    },
  };
}

export function startLife(sheet: Spritesheet, things: Container) {
  const movers: Mover[] = [
    ...Array.from({ length: 34 }, () => car(sheet, things)),
    ...Array.from({ length: 90 }, () => walker(sheet, things)).filter((m): m is Mover => !!m),
  ];
  return (dt: number) => { for (const m of movers) m.tick(dt); };
}
