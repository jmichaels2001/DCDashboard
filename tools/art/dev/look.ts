// Dev helper: render chosen sprites from a module onto a grass sheet, scaled, for eyeballing.
//   npx tsx tools/art/dev/look.ts out.png scale
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';
import type { Sprite } from '../paint.ts';

export function sheet(sprites: Sprite[], out: string, scale = 2, bg: [number, number, number] = [120, 190, 90]) {
  const W = sprites.reduce((w, s) => w + s.w + 6, 6), H = Math.max(...sprites.map((s) => s.h)) + 12;
  const png = new PNG({ width: W * scale, height: H * scale });
  for (let i = 0; i < png.data.length; i += 4) png.data.set([...bg, 255], i);
  let ox = 6;
  for (const s of sprites) {
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const p = s.get(x, y)!; if (!p[3]) continue;
      for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) {
        const i = (((H - s.h - 6 + y) * scale + dy) * png.width + (ox + x) * scale + dx) * 4, t = p[3] / 255;
        for (let k = 0; k < 3; k++) png.data[i + k] = png.data[i + k] * (1 - t) + p[k] * t;
      }
    }
    ox += s.w + 6;
  }
  writeFileSync(out, PNG.sync.write(png));
}
