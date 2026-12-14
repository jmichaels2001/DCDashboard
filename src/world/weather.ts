// Gentle snowfall in winter months (December to February), drawn over the world in screen space.

import { Graphics } from 'pixi.js';

export const isWinter = (d = new Date()) => [11, 0, 1].includes(d.getMonth());

export function snow(width: () => number, height: () => number) {
  const g = new Graphics();
  const flakes = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2, v: 0.0006 + Math.random() * 0.001 }));
  const tick = (dt: number, t: number) => {
    g.clear();
    const w = width(), h = height();
    for (const f of flakes) {
      f.y += f.v * dt; f.x += Math.sin(t / 60 + f.s * 10) * 0.0003 * dt;
      if (f.y > 1) { f.y = 0; f.x = Math.random(); }
      g.rect(Math.round(f.x * w), Math.round(f.y * h), Math.round(f.s * 2), Math.round(f.s * 2)).fill({ color: 0xffffff, alpha: 0.85 });
    }
  };
  return { view: g, tick };
}
