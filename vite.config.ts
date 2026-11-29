import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { withPwa } from '@vite-pwa/sveltekit';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { SHARED } from './src/lib/content/shared.ts';

/** GitHub Pages serves the site under /<repository>: the deploy workflow sets BASE_PATH ("/repo", or "" for a user site
 *  or a custom domain; empty locally). A trailing slash is dropped, as SvelteKit wants it. */
const base = (process.env.BASE_PATH ?? '').replace(/\/+$/, '') as '' | `/${string}`;
const paper = '#fff6e4';

/** Development only: serves the storyboard page at /storyboard. It is not a route, so a production build has no
 *  trace of it (docs/PROMPT.md: "not built for production"). */
function storyboard(): Plugin {
  const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Storyboard</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><main class="sb"><h1>Storyboard</h1><p data-status></p><div class="host"></div></main>
<script type="module" src="/src/lib/dev/storyboard-main.ts"></script></body></html>`;
  return {
    name: 'storyboard-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !/^\/storyboard\/?(\?|$)/.test(req.url)) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(await server.transformIndexHtml(req.url, page));
      });
    },
  };
}

export default defineConfig({
  plugins: [
    storyboard(),
    // The SvelteKit config lives here (no svelte.config.js): @vite-pwa/sveltekit 2 wraps the sveltekit() plugin and its
    // adapter, so the service worker is written after prerendering, and kit ignores svelte.config.js when options are
    // passed this way. svelte-kit sync and svelte-check read it from this file too.
    withPwa(
      {
        // kit's options sit at the top level here (not under `kit`)
        preprocess: vitePreprocess(),
        adapter: adapter({ pages: 'build', assets: 'build', fallback: '404.html', precompress: false, strict: true }),
        paths: { base, relative: false },
        prerender: { handleHttpError: 'warn' },
      },
      {
        strategies: 'generateSW',
        // the update card asks first (src/lib/core/pwa.svelte.ts); never a reload by itself in the middle of an experiment
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          name: SHARED.siteTitle,
          short_name: 'Sân vườn',
          description: `${SHARED.home.subtitle} ${SHARED.home.note}`,
          lang: 'vi',
          dir: 'ltr',
          display: 'standalone',
          orientation: 'any',
          theme_color: paper,
          background_color: paper,
          categories: ['education'],
          // drawn in code by tools/icons.mjs
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          ],
        },
        generateSW: {
          // the whole built site, so after the first visit everything works offline: the app shell, every experiment
          // chunk, three.js, the kits, the fonts, the icons and the garden posters
          globPatterns: ['client/**/*.{js,css,ico,png,svg,webp,avif,woff2,webmanifest}', 'prerendered/**/*.{html,json}'],
          cleanupOutdatedCaches: true,
          // the first service worker takes the open page at once, so a student who goes offline right after the first
          // visit can still open an experiment; later versions wait for the update card
          clientsClaim: true,
          // ?tier= and other switches never change the page shell
          ignoreURLParametersMatching: [/.*/],
          // every real page is prerendered and precached (the home page and the 8 experiment shells), so other
          // addresses go to the network as usual. adapter-static's 404.html is left out: kit's `vite preview` cannot
          // serve it, and the service worker would fail to install there.
          navigateFallback: null,
        },
        kit: { includeVersionFile: true },
      },
    ),
  ],
  test: { include: ['tests/unit/**/*.test.ts'] },
  build: { target: 'es2022' },
  // NO_HMR=1 for the shared dev server of a parallel batch: a file saved by one subagent must not reload the pages of
  // another subagent's Playwright run (every new page load still gets the newest code)
  server: process.env.NO_HMR ? { hmr: false, ws: false } : undefined,
});
