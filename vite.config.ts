import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

// The policy pages (and /admin) are handled by the app itself. Writing a copy of index.html at
// each address means a direct visit (e.g. a link in an email) loads the page on any static
// host, even one without a "send every address to index.html" rewrite rule.
function staticRoutes(routes: string[]): Plugin {
  let outDir = 'dist';
  return {
    name: 'agentshq-static-routes',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = path.join(outDir, 'index.html');
      if (!fs.existsSync(index)) return;
      for (const route of routes) {
        const dir = path.join(outDir, route);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(index, path.join(dir, 'index.html'));
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  return {
    plugins: [react(), tailwindcss(), staticRoutes(['terms', 'privacy-policy', 'refund-policy', 'admin'])],
    // Production builds ship no source maps and no console/debugger statements (including
    // from libraries), so the browser's dev tools don't expose source code or internal logs.
    build: { sourcemap: false },
    esbuild: mode === 'production' ? { drop: ['console', 'debugger'], legalComments: 'none' } : undefined,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
