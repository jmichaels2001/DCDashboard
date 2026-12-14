// A tiny pixel painter used by the sprite scripts. Draw flat shapes with colour ramps, then call
// outline() to add the dark contour that gives pixel art its crisp, readable silhouette.

export type RGBA = [number, number, number, number];

export const hex = (h: string): RGBA => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
};

export class Sprite {
  readonly data: Uint8ClampedArray;
  constructor(readonly w: number, readonly h: number) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  get(x: number, y: number): RGBA | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  px(x: number, y: number, c: string | RGBA) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = typeof c === 'string' ? hex(c) : c;
    const i = (y * this.w + x) * 4;
    if (a === 255) { this.data.set([r, g, b, 255], i); return; }
    // Alpha blend, used for shadows.
    const t = a / 255, d = this.data;
    d[i] = d[i] * (1 - t) + r * t; d[i + 1] = d[i + 1] * (1 - t) + g * t; d[i + 2] = d[i + 2] * (1 - t) + b * t;
    d[i + 3] = Math.max(d[i + 3], a);
  }

  // Overwrite a pixel exactly (no blending), including with transparency.
  put(x: number, y: number, c: RGBA) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.data.set(c, (y * this.w + x) * 4);
  }

  rect(x: number, y: number, w: number, h: number, c: string | RGBA) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
  }

  hline(x: number, y: number, w: number, c: string) { this.rect(x, y, w, 1, c); }
  vline(x: number, y: number, h: number, c: string) { this.rect(x, y, 1, h, c); }

  // Checkerboard blend of two colours: the classic pixel-art way to fake a gradient.
  dither(x: number, y: number, w: number, h: number, a: string, b: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, (x + i + y + j) % 2 ? a : b);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: string | RGBA) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, c);
  }

  // Fill pixels for which test(x, y) is true. Handy for odd shapes (domes, pentagons).
  shape(x0: number, y0: number, w: number, h: number, test: (x: number, y: number) => boolean, c: string) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (test(x, y)) this.px(x, y, c);
  }

  // Add a 1px contour around every opaque shape. Pixels already painted are left alone.
  outline(c = INK) {
    const add: [number, number][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (this.get(x, y)![3] > 200) continue;
      const solid = (dx: number, dy: number) => (this.get(x + dx, y + dy)?.[3] ?? 0) > 200;
      if (solid(1, 0) || solid(-1, 0) || solid(0, 1) || solid(0, -1)) add.push([x, y]);
    }
    for (const [x, y] of add) this.px(x, y, c);
  }

  // Paste another sprite at (x, y), skipping its transparent pixels.
  stamp(s: Sprite, x: number, y: number) {
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const p = s.get(i, j)!;
      if (p[3]) this.px(x + i, y + j, p);
    }
  }
}

// Shared palette. Every ramp runs light → dark; light comes from the top-left.
export const INK = '#3b2a35';
export const SHADOW: RGBA = [40, 30, 60, 80];
export const P = {
  marble: ['#fffcf4', '#f1eadb', '#dcd2bf', '#b7ab95'],
  roof: ['#e4e7ee', '#c8cdd8', '#a2a9b9', '#7c8398'],
  lime: ['#f4e2bb', '#e4cb9b', '#c9ab78', '#9f8157'],
  tile: ['#ef8c5f', '#d0643f', '#a6472f', '#742f22'],
  glass: ['#bfe0f7', '#74a5da', '#41689f', '#2b4675'],
  gold: ['#fff09a', '#ffd35c', '#e0a13a', '#a8692a'],
  grass: ['#a6e06a', '#8fd05a', '#74b94a', '#5a9e3c'],
  leaf: ['#a8e070', '#6fbf4a', '#4f9e3a', '#2f6e2c', '#1f4a22'],
  bark: ['#a0704a', '#7a5233', '#563826'],
  path: ['#f6e6bb', '#ead29d', '#d1b47c', '#ad8f5c'],
  road: ['#6e7086', '#5b5d72', '#4a4c60', '#3a3c4e'],
  water: ['#c8f2ff', '#6fd0f4', '#46aee6', '#2f86c8'],
  flower: ['#ff7a9c', '#ffd45e', '#ffffff', '#b98cff'],
  brick: ['#e0896a', '#c0684e', '#94493a'],
};
