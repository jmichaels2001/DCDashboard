// Pan (drag) and zoom (wheel or pinch) for the world container, kept inside the map's edges.

import type { Container } from 'pixi.js';

// home: the world point (px) to centre on at start.
export function camera(world: Container, el: HTMLElement, mapW: number, mapH: number, home: [number, number]) {
  let zoom = 1;
  const minZoom = () => Math.max(el.clientWidth / mapW, el.clientHeight / mapH);

  const clamp = () => {
    world.scale.set(zoom);
    world.x = Math.min(0, Math.max(el.clientWidth - mapW * zoom, world.x));
    world.y = Math.min(0, Math.max(el.clientHeight - mapH * zoom, world.y));
    world.x = Math.round(world.x); world.y = Math.round(world.y);
  };

  const zoomAt = (next: number, sx: number, sy: number) => {
    next = Math.max(minZoom(), Math.min(5, next));
    const wx = (sx - world.x) / zoom, wy = (sy - world.y) / zoom;
    zoom = next;
    world.x = sx - wx * zoom; world.y = sy - wy * zoom;
    clamp();
  };

  // Start close enough to see the pixels, with the Mall and the Capitol in view.
  const fit = () => {
    zoom = Math.max(minZoom(), Math.round(Math.min(el.clientWidth / 1000, el.clientHeight / 560) * 4) / 4 || 1);
    world.x = el.clientWidth / 2 - home[0] * zoom;
    world.y = el.clientHeight / 2 - home[1] * zoom;
    clamp();
  };

  // Pointer drag + two-finger pinch.
  const pointers = new Map<number, { x: number; y: number }>();
  let pinch = 0, moved = 0;
  el.addEventListener('pointerdown', (e) => { pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); moved = 0; });
  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 1) {
      world.x += e.offsetX - p.x; world.y += e.offsetY - p.y;
      moved += Math.abs(e.offsetX - p.x) + Math.abs(e.offsetY - p.y);
      clamp();
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoomAt(zoom * (d / pinch), (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = d;
      moved = 99;
    }
    p.x = e.offsetX; p.y = e.offsetY;
  });
  const up = (e: PointerEvent) => { pointers.delete(e.pointerId); pinch = 0; };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.offsetX, e.offsetY); }, { passive: false });

  fit();
  return {
    fit, clamp,
    zoomBy: (f: number) => zoomAt(zoom * f, el.clientWidth / 2, el.clientHeight / 2),
    wasDrag: () => moved > 6,                   // a drag should not count as a click on a building
  };
}
