import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages under /DCDashboard/.
export default defineConfig({ base: './', build: { target: 'es2022' } });
