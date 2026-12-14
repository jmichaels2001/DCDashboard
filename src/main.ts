// Entry point: loads the art, builds the world, and wires hover, click, camera and the panel.

import { Application, Assets, Spritesheet, TextureStyle } from 'pixi.js';
import { buildScene } from './world/scene';
import { startLife } from './world/life';
import { camera } from './world/camera';
import { isWinter, snow } from './world/weather';
import { COLS, ROWS, TILE } from './world/layout';
import { createPanel } from './ui/panel';
import { freshCount } from './data';
import './style.css';

TextureStyle.defaultOptions.scaleMode = 'nearest';     // crisp pixels at every zoom

const stage = document.querySelector<HTMLElement>('.stage')!;
const label = document.querySelector<HTMLElement>('.label')!;
const panel = createPanel(document.querySelector('aside')!);

const app = new Application();
await app.init({ resizeTo: stage, background: '#8fd05a', antialias: false, roundPixels: true, autoDensity: true, resolution: devicePixelRatio });
stage.prepend(app.canvas);

const sheet: Spritesheet = await Assets.load(`${import.meta.env.BASE_URL}sprites/atlas.json`);
const { world, things, landmarks, wave } = buildScene(app.renderer, sheet);
app.stage.addChild(world);
const cam = camera(world, app.canvas, COLS * TILE, ROWS * TILE);
new ResizeObserver(() => cam.clamp()).observe(stage);
document.querySelector('.zoom-in')!.addEventListener('click', () => cam.zoomBy(1.4));
document.querySelector('.zoom-out')!.addEventListener('click', () => cam.zoomBy(1 / 1.4));

const lifeTick = startLife(sheet, things);
const weather = isWinter() ? snow(() => app.screen.width, () => app.screen.height) : null;
if (weather) app.stage.addChild(weather.view);

const fresh = new Map<string, number>();

// Hover: outline the building and show its name beside the cursor. Click: open its panel.
for (const l of landmarks) {
  const { sprite, outline, building } = l;
  sprite.on('pointerover', () => { outline.visible = true; label.hidden = false; label.querySelector('strong')!.textContent = building.name;
    const n = fresh.get(building.id);
    label.querySelector('span')!.textContent = n ? `${n} new in the last two days` : 'Click to see the latest';
  });
  sprite.on('pointerout', () => { outline.visible = false; label.hidden = true; });
  sprite.on('pointertap', () => { if (!cam.wasDrag()) panel.open(building); });
  freshCount(building).then((n) => {
    if (!n) return;
    l.bubble.visible = true;
    fresh.set(building.id, n);
  });
}
// Clicking empty map (not a building, not a drag) closes the panel.
app.stage.eventMode = 'static';
app.stage.hitArea = app.screen;
app.stage.on('pointertap', (e) => { if (e.target === app.stage && !cam.wasDrag()) panel.close(); });

app.canvas.addEventListener('pointermove', (e) => {
  const flip = e.offsetX > stage.clientWidth * 0.6;
  label.style.translate = `${flip ? e.offsetX - label.offsetWidth - 14 : e.offsetX + 16}px ${e.offsetY + 16}px`;
});

let t = 0;
app.ticker.add(({ deltaTime: dt }) => {
  t += dt;
  lifeTick(dt);
  wave(t);
  weather?.tick(dt, t);
  for (const l of landmarks) if (l.bubble.visible) l.bubble.y = -14 + Math.round(Math.sin(t / 12) * 2);
});
