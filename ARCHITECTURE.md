# Architecture

An isometric pixel-art map of Washington DC. Each landmark is a branch of government or a
department: hover to see its name, click for an AI summary of its latest news, statements, filings
and bills. People walk the sidewalks, traffic drives the avenues, fountains run, the light follows
the clock in Washington (windows and lamps glow at night), and it snows in winter. A speech bubble
over a roof means that building has items from the last two days. There is no player.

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
| `src/world/layout.ts` | The map as data on the iso grid: `iso()`, roads, lawns, river, ponds as rectangles; districts; placed scenery; `eachTile()` (map plus the city grid around it). |
| `src/world/ground.ts` | Bakes the ground tiles into one texture; animated water set lower than the land; lane markings. |
| `src/world/scene.ts` | Places landmarks (hit area, hover ring, news bubble), scenery, and packs open land with city. Builds the `night` mirror for the glow. |
| `src/world/life.ts` | Traffic (cars, buses, food trucks, keeping right) and pedestrians. |
| `src/world/lighting.ts` | Time of day: GLSL grade filter (colour, cloud shadows, vignette) and glow filter (lit windows and lamps, with bloom). |
| `src/world/camera.ts` | Drag to pan, wheel/pinch/buttons to zoom, clamped to the world. |
| `src/world/weather.ts` | Snow from December to February. |
| `src/ui/panel.ts` | Side panel: AI Summary tab (points with source chips) and Sources tab. |
| `src/data.ts` | Loads and caches `public/data/<id>.json`; counts fresh items. |
| `src/main.ts` | Boots Pixi and wires everything together. |
| `tools/art/paint.ts` | Tiny pixel painter (rects, ellipses, auto-outline) and the palette. |
| `tools/art/voxel.ts` | Voxel models (`Vox`: boxes, cylinders, domes, window grids) and the iso renderer: shaded faces, cast shadow, outline, lit-window layer. |
| `tools/art/iso/landmarks.ts` | The landmark models. Model name = building id. |
| `tools/art/iso/city.ts` | City building kit: row houses, shops, offices, towers, brick blocks, in several footprints. |
| `tools/art/iso/props.ts`, `ground.ts` | Trees, lamps, vehicles, stalls, fountains; ground tiles and people. |
| `tools/art/build.ts` | Renders every model and packs the atlas, with each model's anchor and size in `meta.models`. |
| `tools/art/dev/look.ts` | Dev helper: writes a contact sheet of sprites to a PNG for a quick look. |
| `scripts/fetch-data.ts` | Daily data pull. |

## Common changes

- **Add a building:** add an entry in `src/config/buildings.ts` (its `at` tile must be clear land),
  add a model with the same id in `tools/art/iso/landmarks.ts` (or reuse `office(...)`), run `npm run art`.
- **Move a road or park:** edit its rectangle in `src/world/layout.ts`.
- **Tweak the art:** edit `tools/art/*`, run `npm run art`, check with `npm run dev`.
- **Change the light:** edit `LOOKS` (each phase's colour) or `DAY` (hour to phase) in `lighting.ts`.
- **Add a feed:** add a key to `Sources` and `feedLabels` in `buildings.ts`, and a fetcher in the
  `feeds` map in `scripts/fetch-data.ts`. It appears under Sources and feeds the summary automatically.

## Art conventions

- 2:1 isometric. A tile is 32 x 16 px and 8 x 8 voxels; a voxel is 4 px wide. `x` runs east
  (screen lower-right), `y` south (screen lower-left), `z` up.
- Buildings are voxel models; the renderer shades top/left/right faces (light from the back-left),
  casts the shadow toward +x, and outlines the silhouette. Windows marked `glow` also go into
  `<name>@lights`, which the night layer shows.
- A model sprite's pivot is its (0,0,0) corner, so `sprite.position = iso(tx, ty)` puts it on the
  grid. Depth (`zIndex`) is `x + y` of the footprint's centre, for everything including movers.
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
