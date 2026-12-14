// Loads a building's feed items from public/data/<id>.json (written daily by scripts/fetch-data.ts).

import type { Building, BuildingData, Sources } from './config/buildings';

const cache = new Map<string, Promise<BuildingData | null>>();

export function load(id: string) {
  if (!cache.has(id)) cache.set(id, fetch(`${import.meta.env.BASE_URL}data/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return cache.get(id)!;
}

// Items from the last 48 hours, across all of a building's feeds. Drives the news bubbles.
export async function freshCount(b: Building) {
  const data = await load(b.id);
  if (!data) return 0;
  const since = Date.now() - 48 * 3600e3;
  return (Object.keys(b.sources) as (keyof Sources)[]).reduce((n, f) => n + (data[f]?.filter((i) => Date.parse(i.date) > since).length ?? 0), 0);
}
