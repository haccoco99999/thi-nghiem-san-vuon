import { defineConfig } from '@playwright/test';
// PW_BASE_URL=http://localhost:5173: test against a server that is already running (the dev server of a parallel
// batch, docs/FRAME.md) instead of building and starting the preview
const external = process.env.PW_BASE_URL;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  // PW_WORKERS=3: fewer browsers at once on a machine shared with other work (each one's software GPU takes cores)
  workers: process.env.PW_WORKERS ? Number(process.env.PW_WORKERS) : undefined,
  // no service worker except in offline.spec.ts, which allows it: elsewhere it would cache the site and show its
  // offline-ready card in the middle of other checks
  use: { baseURL: external || 'http://localhost:4173', serviceWorkers: 'block', launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  // always the root build (playwright.deploy.config.ts checks the base path)
  webServer: external ? undefined : { command: 'npm run build && npm run preview -- --port 4173', env: { BASE_PATH: '' }, port: 4173, reuseExistingServer: true, timeout: 180_000 },
});
