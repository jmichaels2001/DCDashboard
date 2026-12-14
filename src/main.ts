// Entry point: loads the art, builds the world, and wires hover, click, camera, lighting and the panel.

import { Application, Assets, Container, Spritesheet, TextureStyle, type Texture } from 'pixi.js';
import { buildScene } from './world/scene';
import { startLife } from './world/life';
import { camera } from './world/camera';
import { lighting, type Phase } from './world/lighting';
import { isWinter, snow } from './world/weather';
import { WORLD_W, WORLD_H, iso } from './world/layout';
import { createPanel } from './ui/panel';
import { freshCount } from './data';
import './style.css';

TextureStyle.defaultOptions.scaleMode = 'nearest';     // crisp pixels at every zoom

const stage = document.querySelector<HTMLElement>('.stage')!;
// If anything fails to start, say so on the map instead of leaving it blank.
const fail = (e: unknown) => { stage.dataset.error = `The map could not start (${e instanceof Error ? e.message : String(e)}). Try a hard refresh.`; };
addEventListener('error', (e) => fail(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => fail(e.reason));
const label = document.querySelector<HTMLElement>('.label')!;
const panel = createPanel(document.querySelector('aside')!);

const app = new Application();
// WebGL: the lighting filters are written in GLSL.
await app.init({ preference: 'webgl', resizeTo: stage, background: '#2f86c8', antialias: false, roundPixels: true, autoDensity: true, resolution: devicePixelRatio });
stage.prepend(app.canvas);

// Load the atlas by versioned URL so a cached copy from an older deploy is never used.
const atlas = (file: string) => `${import.meta.env.BASE_URL}sprites/${file}?v=${__ATLAS_VERSION__}`;
const [atlasData, atlasTexture] = await Promise.all([fetch(atlas('atlas.json')).then((r) => r.json()), Assets.load<Texture>(atlas('atlas.png'))]);
const sheet = new Spritesheet(atlasTexture, atlasData);
await sheet.parse();
const { world, things, night, landmarks, glow, blocked } = buildScene(app.renderer, sheet);

// Layers: the graded world, then the night glow added on top, then weather in screen space.
const light = lighting();
const scene = new Container({ children: [world] });
scene.filters = [light.grade];
scene.filterArea = app.screen;
const nightView = new Container({ children: [night] });
nightView.filters = [light.glow];
nightView.filterArea = app.screen;
nightView.eventMode = 'none';
app.stage.addChild(scene, nightView);

const cam = camera(world, app.canvas, WORLD_W, WORLD_H, iso(44, 20));
new ResizeObserver(() => cam.clamp()).observe(stage);
document.querySelector('.zoom-in')!.addEventListener('click', () => cam.zoomBy(1.4));
document.querySelector('.zoom-out')!.addEventListener('click', () => cam.zoomBy(1 / 1.4));

// Day / Sunset / Night / Live buttons.
for (const b of document.querySelectorAll<HTMLButtonElement>('.time button')) {
  b.addEventListener('click', () => {
    light.phase = b.value as Phase;
    for (const o of document.querySelectorAll('.time button')) o.setAttribute('aria-pressed', String(o === b));
  });
}

const lifeTick = startLife(sheet, things, blocked);
const weather = isWinter() ? snow(() => app.screen.width, () => app.screen.height) : null;
if (weather) app.stage.addChild(weather.view);

const fresh = new Map<string, number>();

// Hover: ring the building and show its name beside the cursor. Click: open its panel.
for (const l of landmarks) {
  const { sprite, ring, building } = l;
  sprite.on('pointerover', () => {
    ring.visible = true; sprite.filters = [glow];
    label.hidden = false; label.querySelector('strong')!.textContent = building.name;
    const n = fresh.get(building.id);
    label.querySelector('span')!.textContent = n ? `${n} new in the last two days` : 'Click for the latest';
  });
  sprite.on('pointerout', () => { ring.visible = false; sprite.filters = []; label.hidden = true; });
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
app.stage.on('pointertap', (e) => { if (!landmarks.some((l) => l.sprite === e.target) && !cam.wasDrag()) panel.close(); });

app.canvas.addEventListener('pointermove', (e) => {
  const flip = e.offsetX > stage.clientWidth * 0.6;
  label.style.translate = `${flip ? e.offsetX - label.offsetWidth - 14 : e.offsetX + 16}px ${e.offsetY + 16}px`;
});

let t = 0;
app.ticker.add(({ deltaTime: dt }) => {
  t += dt;
  lifeTick(dt);
  light.tick(dt, t, world, night);
  weather?.tick(dt, t);
  for (const [i, l] of landmarks.entries()) if (l.bubble.visible) l.bubble.pivot.y = Math.round(Math.sin(t / 14 + i) * 2);
});
