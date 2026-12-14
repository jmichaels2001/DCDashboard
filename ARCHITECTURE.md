# Architecture

A pixel-art map of Washington DC in a 3/4 top-down view. Each landmark is a branch of government
or a department: hover to see its name, click to read its latest news, statements, filings and
bills. People walk the paths, cars drive the avenues, flags wave, and it snows in winter. A letter
bubble over a roof means that building has items from the last two days. There is no player.

Stack: Vite + TypeScript, PixiJS 8 for drawing. No other runtime dependencies.

## How it fits together

```
tools/art/*.ts ──npm run art──► public/sprites/atlas.png + atlas.json      (all pixel art)
src/config/buildings.ts ──► scripts/fetch-data.ts ──► public/data/<id>.json (daily, in CI)
src/world/layout.ts ─┐
atlas + data ────────┴──► src/main.ts ──► map, panel, hover label           (in the browser)
```

## Files

| File | Job |
|---|---|
| `src/config/buildings.ts` | The clickable buildings: id, name, branch, map spot, feeds. Shared types. |
| `src/world/layout.ts` | The map as data: roads, lawns, river, ponds as rectangles; placed scenery. |
| `src/world/ground.ts` | Bakes the ground tiles into one texture; animated water; lane markings. |
| `src/world/scene.ts` | Places landmarks (with outline, flag, bubble), scenery, and fills open land with city. |
| `src/world/life.ts` | Cars and pedestrians. |
| `src/world/camera.ts` | Drag to pan, wheel/pinch/buttons to zoom, clamped to the map. |
| `src/world/weather.ts` | Snow from December to February. |
| `src/ui/panel.ts` | Side panel: AI Summary tab (points with source chips) and Sources tab. |
| `src/data.ts` | Loads and caches `public/data/<id>.json`; counts fresh items. |
| `src/main.ts` | Boots Pixi and wires everything together. |
| `tools/art/paint.ts` | Tiny pixel painter (rects, ellipses, dithering, auto-outline) and the palette. |
| `tools/art/landmarks.ts` | The landmark drawings. Sprite name = building id. |
| `tools/art/props.ts`, `tiles.ts` | Trees, lamps, cars, people, row houses, ground tiles. |
| `tools/art/build.ts` | Packs every sprite into the atlas. |
| `scripts/fetch-data.ts` | Daily data pull. |

## Common changes

- **Add a building:** add an entry in `src/config/buildings.ts`, add a drawing with the same id in
  `tools/art/landmarks.ts` (or reuse `office(...)`), run `npm run art`.
- **Move a road or park:** edit its rectangle in `src/world/layout.ts`.
- **Tweak the art:** edit `tools/art/*`, run `npm run art`, check with `npm run dev`.
- **Add a feed:** add a key to `Sources` and `feedLabels` in `buildings.ts`, and a fetcher in the
  `feeds` map in `scripts/fetch-data.ts`. It appears under Sources and feeds the summary automatically.

## Art conventions

- 16 px tiles. Light comes from the top-left. Ramps in `paint.ts` run light to dark.
- Draw flat shapes, then `outline()` for the dark contour. Shadows use the translucent `SHADOW`.
- Everything that stands up is anchored at its bottom-centre and depth-sorted by that y.
- All art is original and generated from code, so there are no binary sources to keep in sync.

## Feeds

| Key | Source | Key needed |
|---|---|---|
| `news` | Google News RSS search, last 7 days | no |
| `statements` | Google News RSS, `site:<agency domain>` | no |
| `register` | Federal Register API, by agency slug | no |
| `bills` | Congress.gov API v3, latest updated | `CONGRESS_API_KEY` |
| summary | Claude API, from the items above | `ANTHROPIC_API_KEY` |

After the feeds, `scripts/fetch-data.ts` asks Claude (`claude-opus-5-5`, low effort, server-side
refusal fallback on) for a 3-5 point neutral brief per building, each point citing the items it
draws on. It is stored as `summary` in the building's JSON. The panel opens on that Summary tab;
the Sources tab lists every item by feed. Without `ANTHROPIC_API_KEY` the summary is skipped and
the panel shows the newest items instead.

Every item has the shape `{ title, url, date, source }`. A failing feed logs a warning and becomes
an empty list, so the site always builds. The page never calls outside APIs itself.

## Running locally

```
npm install
npm run data      # optional: CONGRESS_API_KEY=... for bills, ANTHROPIC_API_KEY=... for summaries
npm run dev
```

## Deploying

`.github/workflows/deploy.yml` runs daily at 6 AM Eastern, on every push to `main`, and by hand:
fetch data, build, publish `dist/` to GitHub Pages. Keys are repo secrets:
`CONGRESS_API_KEY` and `ANTHROPIC_API_KEY`.
