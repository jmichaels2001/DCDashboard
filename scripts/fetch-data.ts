// Pulls fresh items for every building in src/config/buildings.ts and writes public/data/<id>.json.
// Runs daily in GitHub Actions (.github/workflows/deploy.yml) before the site is built.
//
//   npm run data            CONGRESS_API_KEY=... enables bills
//
// Every item, whatever its source, has the same shape: { title, url, date, source }.
// A feed that fails is logged and skipped, so one broken source never blanks the map.

import { writeFile, mkdir } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { buildings, feedLabels, type Building, type Item, type Sources, type Summary } from '../src/config/buildings.ts';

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

// --- AI brief --------------------------------------------------------------------------------
// One short, neutral brief per building, written from the items above. Needs ANTHROPIC_API_KEY;
// without it the page falls back to showing the newest headlines.

const MODEL = 'claude-opus-5-5';
const claude = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

async function summarize(b: Building, feedsOut: Partial<Record<keyof Sources, Item[]>>): Promise<Summary | undefined> {
  if (!claude) return undefined;
  const items = (Object.entries(feedsOut) as [keyof Sources, Item[]][]).filter(([feed]) => feed in feedLabels).flatMap(([feed, list]) => list.map((it) => ({ ...it, feed })));
  if (!items.length) return undefined;
  const listing = items.map((it, i) => `[${i + 1}] (${feedLabels[it.feed]}, ${it.date.slice(0, 10)}) ${it.title}${it.source ? ` (${it.source})` : ''}`).join('\n');

  const res = await claude.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: 'You write short, neutral news briefs about the U.S. federal government for a general reader. Report what happened, attributed to its source. No opinions, predictions, or loaded language, and nothing that is not in the items given.',
    messages: [{
      role: 'user',
      content: `Here are this week's items about ${b.name}:\n\n${listing}\n\nWrite 3 to 5 bullet points on what happened, most important first. Each bullet is one plain sentence under 30 words, starting with "- " and ending with the numbers of the items it draws on, like [2, 5]. Merge items that cover the same story. If nothing notable happened, write one bullet saying so. Output only the bullets.`,
    }],
  });
  if (res.stop_reason === 'refusal') return undefined;
  const text = res.content.flatMap((c) => (c.type === 'text' ? [c.text] : [])).join('\n');
  const points = text.split('\n').filter((l) => l.trim().startsWith('- ')).map((line) => {
    const refs = [...(line.match(/\[([\d,\s]+)\]\s*$/)?.[1] ?? '').matchAll(/\d+/g)].map((m) => Number(m[0]) - 1);
    return {
      text: line.replace(/^\s*-\s*/, '').replace(/\s*\[[\d,\s]+\]\s*$/, ''),
      sources: refs.filter((i) => items[i]).map((i) => { const { feed: _, ...it } = items[i]; return it; }),
    };
  });
  return points.length ? { points, model: res.model } : undefined;
}

async function collect(b: Building) {
  const { id, sources } = b;
  const out: Record<string, unknown> = { updated: new Date().toISOString() };
  for (const [feed, arg] of Object.entries(sources) as [keyof Sources, never][]) {
    try { out[feed] = await feeds[feed](arg); }
    catch (err: any) { console.warn(`[${id}] ${feed}: ${err.message}`); out[feed] = []; }
  }
  try { out.summary = await summarize(b, out as Partial<Record<keyof Sources, Item[]>>); }
  catch (err: any) { console.warn(`[${id}] summary: ${err.message}`); }
  return out;
}

await mkdir('public/data', { recursive: true });
for (const b of buildings) {
  await writeFile(`public/data/${b.id}.json`, JSON.stringify(await collect(b), null, 2) + '\n');
  console.log(`wrote public/data/${b.id}.json`);
}
