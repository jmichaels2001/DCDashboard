// The side panel: one tab per feed a building has, listing its latest items.
// Outside text always goes in through textContent, never as HTML.

import { feedLabels, type Building, type BuildingData, type Sources } from '../config/buildings';
import { load } from '../data';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function createPanel(root: HTMLElement) {
  const title = root.querySelector('h2')!;
  const tabs = root.querySelector<HTMLElement>('[role=tablist]')!;
  const list = root.querySelector('ol')!;
  const note = root.querySelector<HTMLElement>('.note')!;
  let current: string | null = null;

  function show(data: BuildingData | null, feed: keyof Sources) {
    for (const t of tabs.children) t.setAttribute('aria-selected', String((t as HTMLElement).dataset.feed === feed));
    const items = data?.[feed] ?? [];
    list.replaceChildren(...items.map((it) => el('li', {},
      el('a', { href: it.url, textContent: it.title, target: '_blank', rel: 'noopener' }),
      el('small', { textContent: [when(it.date), it.source].filter(Boolean).join(' · ') }),
    )));
    note.textContent = items.length ? '' : data ? 'Nothing new here this week.' : 'No data yet. It appears after the first daily refresh.';
  }

  async function open(b: Building) {
    current = b.id;
    title.textContent = b.name;
    root.dataset.branch = b.branch;
    root.hidden = false;
    const feeds = Object.keys(b.sources) as (keyof Sources)[];
    tabs.replaceChildren(...feeds.map((f) => {
      const tab = el('button', { type: 'button', textContent: feedLabels[f] });
      tab.setAttribute('role', 'tab');
      tab.dataset.feed = f;
      return tab;
    }));
    list.replaceChildren();
    note.textContent = 'Loading…';
    const data = await load(b.id);
    if (current !== b.id) return;                    // another building was clicked meanwhile
    tabs.onclick = (e) => { const f = (e.target as HTMLElement).dataset.feed; if (f) show(data, f as keyof Sources); };
    show(data, feeds[0]);
  }

  const close = () => { root.hidden = true; current = null; };
  root.querySelector<HTMLButtonElement>('.close')!.onclick = close;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { open, close };
}
