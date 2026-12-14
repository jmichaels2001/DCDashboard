// Pulls fresh items for every building in src/config/buildings.ts and writes public/data/<id>.json.
// Runs daily in GitHub Actions (.github/workflows/deploy.yml) before the site is built.
//
//   npm run data            CONGRESS_API_KEY=... enables bills
//
// Every item, whatever its source, has the same shape: { title, url, date, source }.
// A feed that fails is logged and skipped, so one broken source never blanks the map.

import { writeFile, mkdir } from 'node:fs/promises';
import { buildings, type Building, type Item, type Sources } from '../src/config/buildings.ts';

const LIMIT = 10;
const congressKey = process.env.CONGRESS_API_KEY;

const getJson = async (url: string): Promise<any> => (await ok(await fetch(url))).json();
const getText = async (url: string) => (await ok(await fetch(url))).text();
const ok = (res: Response) => { if (!res.ok) throw new Error(`${res.status} ${res.url}`); return res; };

// Google News RSS search → items. Small regex parser: the feed's shape is fixed and simple.
async function googleNews(query: string): Promise<Item[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=en-US&gl=US&ceid=US:en`;
  const xml = await getText(url);
  const tag = (s: string, t: string) => s.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, LIMIT).map(([, s]) => ({
    title: decode(tag(s, 'title')),
    url: tag(s, 'link') ?? '',
    date: new Date(tag(s, 'pubDate') ?? Date.now()).toISOString(),
    source: decode(tag(s, 'source')),
  }));
}

async function federalRegister(agencies: string[]): Promise<Item[]> {
  const q = new URLSearchParams({ per_page: String(LIMIT), order: 'newest' });
  agencies.forEach((a) => q.append('conditions[agencies][]', a));
  ['title', 'html_url', 'publication_date', 'type'].forEach((f) => q.append('fields[]', f));
  const { results = [] } = await getJson(`https://www.federalregister.gov/api/v1/documents.json?${q}`);
  return results.map((d: any) => ({ title: d.title, url: d.html_url, date: d.publication_date, source: d.type }));
}

async function congressBills(): Promise<Item[]> {
  if (!congressKey) throw new Error('CONGRESS_API_KEY not set');
  const { bills = [] } = await getJson(`https://api.congress.gov/v3/bill?format=json&limit=${LIMIT}&sort=updateDate+desc&api_key=${congressKey}`);
  return bills.map((b: any) => ({
    title: `${b.type} ${b.number}: ${b.title}`,
    url: `https://www.congress.gov/bill/${b.congress}th-congress/${chamberPath[b.type] ?? 'house-bill'}/${b.number}`,
    date: b.latestAction?.actionDate ?? b.updateDate,
    source: b.latestAction?.text ?? '',
  }));
}

const chamberPath: Record<string, string> = {
  HR: 'house-bill', S: 'senate-bill', HJRES: 'house-joint-resolution', SJRES: 'senate-joint-resolution',
  HCONRES: 'house-concurrent-resolution', SCONRES: 'senate-concurrent-resolution',
  HRES: 'house-resolution', SRES: 'senate-resolution',
};

const decode = (s = ''): string => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// Feed name → how to fetch it from a building's `sources` value. The page shows one tab per key.
const feeds: { [K in keyof Sources]-?: (arg: NonNullable<Sources[K]>) => Promise<Item[]> } = {
  news: (q) => googleNews(q),
  statements: (domain) => googleNews(`site:${domain}`),
  register: (agencies) => federalRegister(agencies),
  bills: () => congressBills(),
};

async function collect({ id, sources }: Building) {
  const out: Record<string, unknown> = { updated: new Date().toISOString() };
  for (const [feed, arg] of Object.entries(sources) as [keyof Sources, never][]) {
    try { out[feed] = await feeds[feed](arg); }
    catch (err: any) { console.warn(`[${id}] ${feed}: ${err.message}`); out[feed] = []; }
  }
  return out;
}

await mkdir('public/data', { recursive: true });
for (const b of buildings) {
  await writeFile(`public/data/${b.id}.json`, JSON.stringify(await collect(b), null, 2) + '\n');
  console.log(`wrote public/data/${b.id}.json`);
}
