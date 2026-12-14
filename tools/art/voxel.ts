// Voxel models rendered as isometric pixel art.
//
// Build a model out of coloured cubes (boxes, cylinders, domes), then render() turns it into a
// 2:1 isometric sprite: each cube shows a light top, a mid left face and a dark right face, roof
// edges catch a highlight, the silhouette gets a dark outline, and the model casts a soft shadow
// toward the bottom-right. Light comes from the top-left.
//
// Units: one voxel is 4 px wide on screen; a map tile (32 x 16 px) is 8 x 8 voxels.
// Axes: x runs to the screen's lower-right, y to the lower-left, z up.

import { Sprite, hex, type RGBA } from './paint.ts';

export const VOX_PER_TILE = 8;

type Color = string | ((x: number, y: number, z: number) => string | null);

export class Vox {
  private cells = new Map<number, { c: string; glow: boolean }>();
  w = 0; d = 0; h = 0;

  private key = (x: number, y: number, z: number) => (z * 4096 + y) * 4096 + x;

  set(x: number, y: number, z: number, c: string | null, glow = false) {
    if (x < 0 || y < 0 || z < 0) return;
    if (c === null) { this.cells.delete(this.key(x, y, z)); return; }
    this.cells.set(this.key(x, y, z), { c, glow });
    this.w = Math.max(this.w, x + 1); this.d = Math.max(this.d, y + 1); this.h = Math.max(this.h, z + 1);
  }
  get(x: number, y: number, z: number) { return this.cells.get(this.key(x, y, z)); }
  has(x: number, y: number, z: number) { return this.cells.has(this.key(x, y, z)); }

  private paint(c: Color, x: number, y: number, z: number) { return typeof c === 'string' ? c : c(x, y, z); }

  box(x0: number, y0: number, z0: number, w: number, d: number, h: number, c: Color, glow = false) {
    for (let z = z0; z < z0 + h; z++) for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++) {
      const col = this.paint(c, x, y, z);
      if (col !== undefined) this.set(x, y, z, col, glow);
    }
    return this;
  }

  // Vertical cylinder centred at (cx, cy).
  cyl(cx: number, cy: number, z0: number, r: number, h: number, c: Color) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) for (let z = z0; z < z0 + h; z++) { const col = this.paint(c, x, y, z); if (col !== undefined) this.set(x, y, z, col); }
    return this;
  }

  // Upper half of an ellipsoid: domes, tree crowns.
  dome(cx: number, cy: number, z0: number, r: number, hz: number, c: Color) {
    for (let z = z0; z < z0 + hz; z++) {
      const rr = r * Math.sqrt(Math.max(0, 1 - ((z - z0) / hz) ** 2));
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++)
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rr * rr) { const col = this.paint(c, x, y, z); if (col !== undefined) this.set(x, y, z, col); }
    }
    return this;
  }

  // Fill every cell inside a predicate over the given bounds (for pentagons, pediments, etc).
  fill(x0: number, y0: number, z0: number, w: number, d: number, h: number, inside: (x: number, y: number, z: number) => boolean, c: Color) {
    for (let z = z0; z < z0 + h; z++) for (let y = y0; y < y0 + d; y++) for (let x = x0; x < x0 + w; x++)
      if (inside(x, y, z)) { const col = this.paint(c, x, y, z); if (col !== undefined) this.set(x, y, z, col); }
    return this;
  }

  // Windows along the two visible faces of a box: the +y face (left on screen) and +x face (right).
  windows(x0: number, y0: number, z0: number, w: number, d: number, floors: number, opts: { glass?: string; every?: number; height?: number; floorH?: number; glowChance?: number; seed?: number } = {}) {
    const { glass = '#3f679e', every = 3, height = 2, floorH = 4, glowChance = 0.45 } = opts;
    let seed = opts.seed ?? 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let f = 0; f < floors; f++) {
      const z = z0 + 1 + f * floorH;
      for (let x = x0 + 1; x < x0 + w - 1; x += every) { const g = rand() < glowChance; for (let k = 0; k < height; k++) this.set(x, y0 + d - 1, z + k, g ? glass : glass, g); }
      for (let y = y0 + 1; y < y0 + d - 1; y += every) { const g = rand() < glowChance; for (let k = 0; k < height; k++) this.set(x0 + w - 1, y, z + k, glass, g); }
    }
    return this;
  }
}

const shade = ([r, g, b]: RGBA, k: number): RGBA => [Math.min(255, r * k), Math.min(255, g * k), Math.min(255, b * k), 255];

export type Rendered = {
  sprite: Sprite;            // the coloured art
  lights: Sprite;            // only the glowing pixels (lit windows), for the night layer
  anchor: [number, number];  // sprite pixel where the model's (0,0,0) corner sits
  size: [number, number, number];
};

export function render(m: Vox, opts: { shadow?: boolean; outline?: string } = {}): Rendered {
  const { shadow = true, outline = '#2a1f2b' } = opts;
  const W = m.w, D = m.d, H = m.h;
  const pad = 4, shadowLen = shadow ? Math.ceil(H * 1.0) : 0;
  const ox = (D + 1) * 2 + pad, oy = H * 2 + pad;
  const s = new Sprite(ox + (W + shadowLen + 1) * 2 + pad, oy + W + D + shadowLen + pad + 4);
  const lights = new Sprite(s.w, s.h);
  const at = (x: number, y: number, z: number): [number, number] => [(x - y) * 2 + ox, x + y - z * 2 + oy];

  // Cast shadow: every column throws a dark patch along +x (and a little +y) on the ground.
  if (shadow) {
    const mask = new Set<string>();
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
      let top = -1;
      for (let z = H - 1; z >= 0; z--) if (m.has(x, y, z)) { top = z; break; }
      for (let z = 0; z <= top; z++) if (m.has(x, y, z)) {
        const dx = Math.round(z * 0.9), dy = Math.round(z * 0.25);
        mask.add(`${x + dx},${y + dy}`);
        mask.add(`${x + dx + 1},${y + dy}`);
      }
    }
    for (const k of mask) {
      const [x, y] = k.split(',').map(Number);
      if (m.has(x, y, 0)) continue;
      const [sx, sy] = at(x, y, 0);
      for (const [px, py] of [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1]]) {
        const cur = s.get(sx + px, sy + py);
        if (cur && cur[3] === 0) s.px(sx + px, sy + py, [30, 20, 50, 70]);
      }
    }
  }

  // Painter's order: far to near (x + y), bottom to top.
  for (let sum = 0; sum <= W + D; sum++) for (let z = 0; z < H; z++) for (let x = Math.max(0, sum - D + 1); x <= Math.min(W - 1, sum); x++) {
    const y = sum - x;
    const cell = m.get(x, y, z);
    if (!cell) continue;
    const topOpen = !m.has(x, y, z + 1), leftOpen = !m.has(x, y + 1, z), rightOpen = !m.has(x + 1, y, z);
    if (!topOpen && !leftOpen && !rightOpen) continue;
    const base = hex(cell.c);
    const ground = z === 0 ? 0.92 : 1;
    const top = shade(base, 1.06), left = shade(base, 0.86 * ground), right = shade(base, 0.68 * ground);
    const hi = shade(base, 1.22);
    const [sx, sy] = at(x, y, z);
    const put = (px: number, py: number, c: RGBA) => { s.px(sx + px, sy + py, c); lights.put(sx + px, sy + py, cell.glow ? [255, 214, 120, 255] : [0, 0, 0, 0]); };
    // Top diamond, with highlights along open back edges.
    const backL = !m.has(x - 1, y, z), backR = !m.has(x, y - 1, z);
    put(1, 0, backL ? hi : top); put(2, 0, backR ? hi : top);
    put(0, 1, backL ? hi : top); put(1, 1, top); put(2, 1, top); put(3, 1, backR ? hi : top);
    // Sides.
    const corner = leftOpen && rightOpen;
    put(0, 2, left); put(1, 2, corner ? shade(base, 0.96) : left); put(2, 2, right); put(3, 2, right);
    put(0, 3, left); put(1, 3, corner ? shade(base, 0.96) : left); put(2, 3, right); put(3, 3, right);
  }

  s.outline(outline);
  return { sprite: s, lights, anchor: [ox, oy], size: [W, D, H] };
}
