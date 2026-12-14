// The side panel. Two tabs: Summary (the daily AI brief, each point linking to its sources) and
// Sources (every item, grouped by feed). Outside text always goes in through textContent.

import { feedLabels, type Building, type BuildingData, type Item, type Sources } from '../config/buildings';
import { load } from '../data';

type Tab = 'summary' | 'sources';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const link = (it: Item, text = it.title) => el('a', { href: it.url, textContent: text, target: '_blank', rel: 'noopener' });
const itemRow = (it: Item) => el('li', {}, link(it), el('small', { textContent: [when(it.date), it.source].filter(Boolean).join(' · ') }));

function summaryView(b: Building, data: BuildingData) {
  if (data.summary?.points.length) {
    return [
      el('ul', { className: 'brief' }, ...data.summary.points.map((p) => el('li', {},
        el('p', { textContent: p.text }),
        el('span', { className: 'cites' }, ...p.sources.map((s) => link(s, s.source || new URL(s.url).hostname))),
      ))),
      el('p', { className: 'note', textContent: `AI summary of ${b.name}'s latest items, updated ${when(data.updated)}. Check the sources for detail.` }),
    ];
  }
  // No AI brief yet: show the three newest items instead.
  const newest = (Object.keys(b.sources) as (keyof Sources)[]).flatMap((f) => data[f] ?? []).sort((a, c) => c.date.localeCompare(a.date)).slice(0, 3);
  return [
    el('p', { className: 'note', textContent: newest.length ? 'The AI summary will appear after the next daily refresh. The newest items:' : 'Nothing new here this week.' }),
    el('ol', {}, ...newest.map(itemRow)),
  ];
}

function sourcesView(b: Building, data: BuildingData) {
  return (Object.keys(b.sources) as (keyof Sources)[]).flatMap((f) => {
    const items = data[f] ?? [];
    return items.length ? [el('h3', { textContent: feedLabels[f] }), el('ol', {}, ...items.map(itemRow))] : [];
  });
}

export function createPanel(root: HTMLElement) {
  const title = root.querySelector('h2')!;
  const tabs = root.querySelector<HTMLElement>('[role=tablist]')!;
  const body = root.querySelector<HTMLElement>('.content')!;
  let current: Building | null = null, data: BuildingData | null = null;

  function show(tab: Tab) {
    for (const t of tabs.children) t.setAttribute('aria-selected', String((t as HTMLElement).dataset.tab === tab));
    if (!current) return;
    body.replaceChildren(...(data
      ? tab === 'summary' ? summaryView(current, data) : sourcesView(current, data)
      : [el('p', { className: 'note', textContent: 'No data yet. It appears after the first daily refresh.' })]));
  }

  tabs.replaceChildren(...(['summary', 'sources'] as Tab[]).map((t) => {
    const b = el('button', { type: 'button', textContent: t === 'summary' ? 'Summary' : 'Sources' });
    b.setAttribute('role', 'tab');
    b.dataset.tab = t;
    b.onclick = () => show(t);
    return b;
  }));

  async function open(b: Building) {
    current = b; data = null;
    title.textContent = b.name;
    root.dataset.branch = b.branch;
    root.hidden = false;
    if (innerWidth < 960) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    body.replaceChildren(el('p', { className: 'note', textContent: 'Loading…' }));
    const loaded = await load(b.id);
    if (current !== b) return;                      // another building was clicked meanwhile
    data = loaded;
    show('summary');
  }

  const close = () => { root.hidden = true; current = null; };
  root.querySelector<HTMLButtonElement>('.close')!.onclick = close;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { open, close };
}
