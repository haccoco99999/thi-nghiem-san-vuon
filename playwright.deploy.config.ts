// The production build as GitHub Pages gets it: built with a base path (BASE_PATH, as .github/workflows/deploy.yml
// does) and served under it. npm run verify runs this before the main suite, whose server builds the site again at
// the root. A server of its own on its own port, never one left running: build/ holds the base-path build meanwhile.
import { defineConfig } from '@playwright/test';
import main from './playwright.config';
import { BASE } from './tests/deploy/base';

export default defineConfig({
  testDir: 'tests/deploy',
  timeout: 120_000,
  use: { ...main.use, baseURL: `http://localhost:4174${BASE}/` },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4174 --strictPort',
    env: { BASE_PATH: BASE },
    port: 4174,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
