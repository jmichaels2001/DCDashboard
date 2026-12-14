// The single source of truth for the clickable buildings and where their data comes from.
// Adding a building = adding one entry here (and a voxel model in tools/art/iso/landmarks.ts with the same id).
// Both the page and scripts/fetch-data.ts read this file.

export type Branch = 'legislative' | 'executive' | 'judicial';

export type Sources = {
  news?: string;          // Google News search query
  statements?: string;    // official domain, searched as site:<domain> on Google News
  register?: string[];    // Federal Register agency slugs: rules, notices and filings
  bills?: boolean;        // latest bills from Congress.gov
};

export type Building = {
  id: string;             // stable key; sprite name and data file name (public/data/<id>.json)
  name: string;
  branch: Branch;
  at: [number, number];   // map tile under the model's back corner (its x/y origin); see src/world/layout.ts
  sources: Sources;
};

// Every feed item, whatever its source, has this shape. public/data/<id>.json holds one list per feed.
export type Item = { title: string; url: string; date: string; source: string };
// AI brief written daily from the items. Each point cites the source items it draws on.
export type Summary = { points: { text: string; sources: Item[] }[]; model: string };
export type BuildingData = { updated: string; summary?: Summary } & { [K in keyof Sources]?: Item[] };

export const buildings: Building[] = [
  {
    id: 'capitol', name: 'U.S. Capitol', branch: 'legislative', at: [57, 16],
    sources: { news: 'Congress', statements: 'speaker.gov', bills: true },
  },
  {
    id: 'white-house', name: 'The White House', branch: 'executive', at: [20, 6],
    sources: { news: '"White House"', statements: 'whitehouse.gov', register: ['executive-office-of-the-president'] },
  },
  {
    id: 'supreme-court', name: 'Supreme Court', branch: 'judicial', at: [60, 6],
    sources: { news: '"Supreme Court" ruling', statements: 'supremecourt.gov' },
  },
  {
    id: 'treasury', name: 'Department of the Treasury', branch: 'executive', at: [34, 3],
    sources: { news: 'Treasury Department', statements: 'treasury.gov', register: ['treasury-department'] },
  },
  {
    id: 'justice', name: 'Department of Justice', branch: 'executive', at: [40, 13],
    sources: { news: '"Justice Department"', statements: 'justice.gov', register: ['justice-department'] },
  },
  {
    id: 'state', name: 'Department of State', branch: 'executive', at: [10, 8],
    sources: { news: '"State Department"', statements: 'state.gov', register: ['state-department'] },
  },
  {
    id: 'hhs', name: 'Health and Human Services', branch: 'executive', at: [44, 32],
    sources: { news: '"Health and Human Services"', statements: 'hhs.gov', register: ['health-and-human-services-department'] },
  },
  {
    id: 'pentagon', name: 'Department of Defense', branch: 'executive', at: [0, 34],
    sources: { news: 'Pentagon', statements: 'defense.gov', register: ['defense-department'] },
  },
];

export const feedLabels: Record<keyof Sources, string> = {
  news: 'News', statements: 'Statements', register: 'Filings', bills: 'Bills',
};
