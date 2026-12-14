// Landmark buildings in a 3/4 top-down view: you see each roof from above and the south facade
// below it. Every function returns the sprite plus where its flagpole tip is (for the animated flag).

import { Sprite, P, INK, SHADOW } from './paint.ts';

export type Landmark = { sprite: Sprite; flag?: [number, number] };

const [M0, M1, M2, M3] = P.marble;
const [R0, R1, R2, R3] = P.roof;

// --- Shared details ----------------------------------------------------------------------------

function window(s: Sprite, x: number, y: number, top: 'flat' | 'pediment' | 'arch' = 'flat', wall = P.marble) {
  s.rect(x - 1, y - 1, 7, 10, wall[3]);
  s.rect(x, y, 5, 8, P.glass[2]);
  s.px(x, y, P.glass[0]); s.px(x + 1, y, P.glass[1]); s.px(x, y + 1, P.glass[1]);
  s.vline(x + 4, y, 8, P.glass[3]);
  s.hline(x, y + 4, 5, wall[1]);
  s.hline(x - 1, y + 9, 7, wall[0]);                          // sill catches light
  if (top === 'pediment') { s.hline(x - 1, y - 2, 7, wall[0]); s.hline(x, y - 3, 5, wall[0]); s.hline(x + 1, y - 4, 3, wall[0]); s.hline(x - 1, y - 1, 7, wall[3]); }
  if (top === 'flat') s.hline(x - 1, y - 2, 7, wall[0]);
  if (top === 'arch') { s.hline(x, y - 1, 5, P.glass[2]); s.hline(x + 1, y - 2, 3, P.glass[2]); s.px(x + 1, y - 1, P.glass[0]); }
}

// A round column, lit from the left.
function column(s: Sprite, x: number, y: number, h: number, w = 4) {
  s.vline(x, y, h, M0);
  s.rect(x + 1, y, w - 2, h, M1);
  s.vline(x + w - 1, y, h, M2);
  s.hline(x - 1, y, w + 2, M0); s.hline(x - 1, y + h - 1, w + 2, M2);   // capital and base
}

function balustrade(s: Sprite, x: number, y: number, w: number) {
  s.hline(x, y, w, M0);
  for (let i = 1; i < w - 1; i += 3) { s.px(x + i, y + 1, M1); s.px(x + i, y + 2, M2); }
  s.hline(x, y + 3, w, M2);
}

function steps(s: Sprite, x: number, y: number, w: number, n: number) {
  for (let i = 0; i < n; i++) { s.hline(x - i * 2, y + i * 2, w + i * 4, M0); s.hline(x - i * 2, y + i * 2 + 1, w + i * 4, M2); }
}

// A box seen from above-front: roof (top face) of the given depth, wall of the given height.
function block(s: Sprite, x: number, y: number, w: number, depth: number, wall: number, roof = P.roof, walls = P.marble) {
  s.rect(x, y, w, depth, roof[1]);
  s.hline(x, y, w, roof[0]); s.vline(x, y, depth, roof[0]);
  s.hline(x, y + depth - 1, w, roof[2]);
  s.rect(x, y + depth, w, wall, walls[1]);
  s.vline(x, y + depth, wall, walls[0]);
  s.vline(x + w - 1, y + depth, wall, walls[2]);
  s.hline(x, y + depth, w, walls[0]);                          // cornice
  s.hline(x, y + depth + 1, w, walls[3]);
  s.hline(x, y + depth + wall - 2, w, walls[2]);               // plinth
  s.hline(x, y + depth + wall - 1, w, walls[3]);
}

const groundShadow = (s: Sprite, x: number, y: number, w: number, h: number) => s.ellipse(x + w / 2, y, w / 2, h, SHADOW);

// --- The White House ---------------------------------------------------------------------------

export function whiteHouse(): Landmark {
  const s = new Sprite(184, 116);
  groundShadow(s, 6, 100, 176, 8);

  // Low east and west wings, each with a little colonnade.
  for (const x of [4, 136]) {
    block(s, x, 56, 44, 10, 26);
    for (let i = 0; i < 7; i++) column(s, x + 3 + i * 6, 70, 18, 3);
  }

  // Main residence.
  block(s, 36, 20, 112, 30, 44);
  s.rect(60, 24, 64, 14, R0); s.hline(60, 37, 64, R2);        // raised centre roof
  for (const x of [48, 132]) { s.rect(x, 26, 5, 8, M1); s.hline(x, 26, 5, M0); s.hline(x, 33, 5, M3); }   // chimneys
  balustrade(s, 36, 46, 112);
  for (const row of [60, 78]) for (let x = 42; x < 146; x += 10) if (x < 68 || x > 112) window(s, x, row, row === 60 ? 'pediment' : 'flat');

  // South portico: a curved bay of columns under a round balcony.
  s.rect(66, 52, 52, 40, M3);                                  // shaded recess behind columns
  for (const x of [78, 88, 98]) window(s, x, 60, 'arch');
  s.rect(88, 80, 8, 12, P.glass[3]);                           // door
  s.ellipse(92, 52, 28, 8, R0);                                // balcony roof seen from above
  s.ellipse(92, 52, 24, 5, R1);
  balustrade(s, 64, 58, 56);
  for (let i = 0; i <= 6; i++) column(s, Math.round(92 + 24 * Math.cos(Math.PI - (i * Math.PI) / 6)) - 2, 62, 32);
  steps(s, 74, 94, 36, 3);

  s.vline(92, 2, 22, INK);                                     // flagpole
  s.outline();
  return { sprite: s, flag: [93, 2] };
}

// --- The Capitol -------------------------------------------------------------------------------

export function capitol(): Landmark {
  const s = new Sprite(256, 168);
  groundShadow(s, 8, 150, 240, 10);

  // Senate and House wings, each with its own small pediment.
  for (const x of [4, 168]) {
    block(s, x, 86, 84, 16, 42);
    for (let i = 0; i < 8; i++) window(s, x + 6 + i * 10, 110, i === 3 || i === 4 ? 'arch' : 'pediment');
    pediment(s, x + 26, 92, 32);
    for (let i = 0; i < 5; i++) column(s, x + 28 + i * 7, 104, 32, 4);
  }

  // Centre block and great portico.
  block(s, 80, 78, 96, 16, 54);
  for (let i = 0; i < 9; i++) if (i < 2 || i > 6) window(s, 86 + i * 10, 104, 'pediment');
  s.rect(102, 100, 52, 32, M3);
  pediment(s, 98, 88, 60);
  for (let i = 0; i < 8; i++) column(s, 102 + i * 7, 100, 32, 4);
  steps(s, 100, 132, 56, 6);

  // Dome: drum with a ring of columns, the bulb, the lantern and the statue on top.
  s.ellipse(128, 74, 46, 9, R1);
  s.rect(90, 52, 76, 22, M1);
  s.vline(90, 52, 22, M0); s.vline(165, 52, 22, M2);
  for (let i = 0; i < 12; i++) column(s, 92 + i * 6.2, 54, 18, 3);
  s.ellipse(128, 52, 38, 6, M0);
  s.shape(98, 12, 60, 42, (x, y) => ((x - 128) / 30) ** 2 + ((y - 50) / 38) ** 2 <= 1 && y <= 50, M1);
  s.shape(98, 12, 60, 42, (x, y) => ((x - 128) / 30) ** 2 + ((y - 50) / 38) ** 2 <= 1 && y <= 50 && x > 136, M2);
  s.shape(98, 12, 60, 42, (x, y) => ((x - 128) / 30) ** 2 + ((y - 50) / 38) ** 2 <= 1 && y <= 50 && x < 112, M0);
  for (const dx of [-18, -9, 0, 9, 18]) for (let y = 20; y < 50; y += 1)                    // ribs
    if (((dx) / 30) ** 2 + ((y - 50) / 38) ** 2 <= 0.95) s.px(128 + dx * Math.sqrt(1 - ((y - 50) / 38) ** 2), y, M2);
  for (let i = 0; i < 9; i++) window(s, 105 + i * 6, 38, 'arch'), i;
  s.hline(98, 46, 60, M0);
  s.rect(120, 4, 16, 12, M1); s.vline(120, 4, 12, M0); s.vline(135, 4, 12, M2);              // lantern
  for (let i = 0; i < 3; i++) s.vline(123 + i * 4, 7, 7, M3);
  s.rect(126, -2 + 2, 4, 4, '#6d5a4a');                         // statue
  s.vline(128, 0, 4, '#4d3b32');
  s.outline();
  return { sprite: s, flag: [214, 70] };
}

function pediment(s: Sprite, x: number, y: number, w: number) {
  const h = Math.round(w / 5);
  s.shape(x, y, w, h, (px, py) => py - y >= h - ((px - x < w / 2 ? px - x : x + w - px) * 2 * h) / w, M1);
  s.hline(x, y + h, w, M0);
  s.hline(x, y + h + 1, w, M3);
  s.rect(x + w / 2 - 6, y + h - 4, 12, 2, M2);                // carved figures
}

// --- The Supreme Court -------------------------------------------------------------------------

export function supremeCourt(): Landmark {
  const s = new Sprite(148, 124);
  groundShadow(s, 6, 112, 136, 8);
  block(s, 10, 14, 128, 30, 52);
  for (let x = 16; x < 136; x += 10) if (x < 34 || x > 112) { window(s, x, 52, 'flat'); window(s, x, 70, 'flat'); }
  s.rect(34, 50, 80, 44, M3);
  pediment(s, 30, 30, 88);
  s.rect(66, 38, 16, 4, M2); s.rect(50, 42, 48, 2, M2);
  for (let i = 0; i < 8; i++) column(s, 37 + i * 10, 52, 42, 5);
  s.rect(68, 80, 12, 14, P.glass[3]);
  steps(s, 30, 96, 88, 6);
  for (const x of [16, 126]) { s.rect(x, 98, 8, 10, M1); s.rect(x + 1, 94, 6, 5, M2); }       // seated statues
  s.vline(74, 0, 18, INK);
  s.outline();
  return { sprite: s, flag: [75, 0] };
}

// --- Federal office buildings (departments) ----------------------------------------------------

type OfficeStyle = { walls: string[]; roof: string[]; colonnade?: boolean; hip?: boolean; floors?: number };

export function office({ walls, roof, colonnade, hip, floors = 3 }: OfficeStyle): Landmark {
  const top = 22, depth = 26, wall = 18 + floors * 16;
  const s = new Sprite(152, top + depth + wall + 12);
  groundShadow(s, 6, s.h - 6, 140, 6);
  if (hip) {
    // Hipped terracotta roof: sloped faces with tile rows.
    s.shape(6, top - 12, 140, depth + 12, (x, y) => y - (top - 12) >= Math.max(0, Math.max(18 - (x - 6), (x - 146) + 18)) * 0.6, roof[1]);
    for (let y = top - 10; y < top + depth; y += 3) s.hline(10, y, 132, roof[2]);
    s.hline(12, top - 12, 128, roof[0]);
  }
  block(s, 6, top + (hip ? 4 : 0), 140, hip ? depth - 4 : depth, wall, hip ? roof : roof, walls);
  if (hip) { s.rect(6, top + 4, 140, depth - 4, roof[1]); for (let y = top + 5; y < top + depth; y += 3) s.hline(6, y, 140, roof[2]); }
  if (!hip) rooftop(s, 6, top, 140, depth);
  const base = top + depth;
  for (let f = 0; f < floors; f++) for (let x = 14; x < 140; x += 10) window(s, x, base + 8 + f * 16, f === 0 ? 'arch' : 'flat', walls);
  if (colonnade) {
    s.rect(42, base + 4, 68, wall - 8, walls[3]);
    for (let i = 0; i < 8; i++) column(s, 44 + i * 9, base + 4, wall - 8, 4);
  }
  s.rect(68, base + wall - 18, 16, 16, walls[3]);
  s.rect(70, base + wall - 16, 12, 14, P.glass[3]);
  s.px(71, base + wall - 15, P.glass[1]);
  steps(s, 64, base + wall, 24, 2);
  s.vline(76, 2, top - 4, INK);
  s.outline();
  return { sprite: s, flag: [77, 2] };
}

// Rooftop clutter so flat roofs don't read as empty slabs: AC units, vents and a skylight.
function rooftop(s: Sprite, x: number, y: number, w: number, d: number) {
  for (let i = 0; i < w; i += 2) s.px(x + i, y + 2 + (i % 4), R0);
  const box = (bx: number, by: number, bw: number, bh: number) => {
    s.rect(bx, by, bw, bh, R0); s.hline(bx, by + bh, bw, R3); s.hline(bx, by + bh + 1, bw, R2);
    for (let i = 1; i < bw - 1; i += 2) s.px(bx + i, by + 1, R2);
  };
  box(x + 12, y + 6, 14, 7); box(x + w - 30, y + 8, 10, 6); box(x + w - 50, y + 5, 8, 5);
  s.rect(x + 40, y + 6, 30, 10, P.glass[1]); s.hline(x + 40, y + 6, 30, P.glass[0]);       // skylight
  for (let i = 0; i < 30; i += 6) s.vline(x + 40 + i, y + 6, 10, P.glass[2]);
  s.hline(x + 40, y + 16, 30, R3);
}

// --- The Pentagon ------------------------------------------------------------------------------

export function pentagon(): Landmark {
  const s = new Sprite(200, 150);
  const cx = 100, cy = 66, rx = 92, ry = 56, wall = 18;
  const pent = (r: number) => Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [cx + r * rx * Math.cos(a), cy + r * ry * Math.sin(a)] as [number, number];
  });
  const inside = (poly: [number, number][], x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const outer = pent(1), inner = pent(0.42);
  groundShadow(s, 8, cy + ry + wall, 184, 10);

  // Outer walls: extrude the front edges downward.
  for (let x = 0; x < s.w; x++) {
    let bottom = -1;
    for (let y = 0; y < s.h; y++) if (inside(outer, x, y)) bottom = y;
    if (bottom < 0) continue;
    const lit = x < cx;
    for (let y = bottom + 1; y <= bottom + wall; y++) {
      const band = (y - bottom) % 5;
      s.px(x, y, band === 3 && x % 3 ? P.glass[2] : lit ? P.lime[1] : P.lime[2]);
    }
    s.px(x, bottom + wall, P.lime[3]);
  }
  // Roof rings.
  for (let r = 1; r >= 0.42; r -= 0.0025) {
    const ring = Math.floor((1 - r) / 0.116);
    const poly = pent(r);
    for (let i = 0; i < 5; i++) {
      const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % 5];
      for (let t = 0; t <= 1; t += 0.004) s.px(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, ring % 2 ? R1 : (r > 0.99 ? R0 : R2));
    }
  }
  s.shape(0, 0, s.w, s.h, (x, y) => inside(inner, x, y), P.grass[1]);
  s.ellipse(cx, cy + 2, 8, 5, P.grass[3]);
  s.rect(cx - 4, cy - 2, 8, 5, P.lime[1]); s.hline(cx - 4, cy - 2, 8, P.tile[1]);
  s.vline(cx, 4, 8, INK);
  s.outline();
  return { sprite: s, flag: [cx + 1, 4] };
}

// --- Scenery landmarks (not clickable) ---------------------------------------------------------

export function monument(): Landmark {
  const s = new Sprite(28, 168);
  s.ellipse(14, 160, 13, 5, SHADOW);
  s.shape(0, 8, 28, 152, (x, y) => Math.abs(x - 13.5) <= 4 + (y - 8) * 0.03, M1);
  s.shape(0, 8, 28, 152, (x, y) => x > 13 && Math.abs(x - 13.5) <= 4 + (y - 8) * 0.03, M2);
  s.shape(0, 0, 28, 10, (x, y) => Math.abs(x - 13.5) <= (y - 0) * 0.45, M0);
  s.hline(9, 60, 10, M2);
  s.vline(10, 12, 146, M0);
  s.outline();
  return { sprite: s };
}

export function lincoln(): Landmark {
  const s = new Sprite(120, 84);
  groundShadow(s, 4, 74, 112, 6);
  block(s, 6, 6, 108, 18, 44);
  s.rect(12, 30, 96, 34, M3);
  for (let i = 0; i < 12; i++) column(s, 13 + i * 8, 30, 34, 4);
  s.rect(54, 40, 12, 22, '#8a8072'); s.rect(57, 42, 6, 8, M1);                                     // the statue inside
  steps(s, 30, 70, 60, 3);
  s.outline();
  return { sprite: s };
}

export const landmarks = {
  capitol, 'white-house': whiteHouse, 'supreme-court': supremeCourt, pentagon, monument, lincoln,
  treasury: () => office({ walls: P.marble, roof: P.roof, colonnade: true, floors: 3 }),
  justice: () => office({ walls: P.lime, roof: P.tile, hip: true, floors: 3 }),
  state: () => office({ walls: P.lime, roof: P.roof, floors: 4 }),
  hhs: () => office({ walls: ['#e6e4de', '#cfccc4', '#aaa69c', '#86827a'], roof: P.roof, floors: 4 }),
};
