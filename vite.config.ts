import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// The atlas lives in public/ (not hashed by Vite), so its URL carries a hash of its contents.
// Otherwise a browser can keep last version's atlas after a deploy and the new code breaks on it.
const atlasVersion = createHash('sha256')
  .update(readFileSync('public/sprites/atlas.json')).update(readFileSync('public/sprites/atlas.png'))
  .digest('hex').slice(0, 10);

// Relative base so the build works on GitHub Pages under /DCDashboard/.
export default defineConfig({ base: './', build: { target: 'es2022' }, define: { __ATLAS_VERSION__: JSON.stringify(atlasVersion) } });
