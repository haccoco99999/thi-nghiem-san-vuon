// npm run verify's Lighthouse CI step (or on its own after a build: node tools/lighthouse.mjs [/path ...]).
// Lighthouse's mobile preset on the built site, served by vite preview: the home page 3 times, each experiment page
// once. lighthouserc.json asserts the PERFORMANCE budgets (lhci keeps the best of the home page's 3 runs, so a busy
// machine does not fail a budget by chance); this script adds the one Lighthouse cannot express, the home page's
// first-view JavaScript without three.js in gzip bytes, and prints the numbers. Reports: logs/lighthouse/.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const root = process.cwd();
const rc = resolve(root, 'lighthouserc.json');
const lhci = join(root, 'node_modules', '.bin', 'lhci');
const vite = join(root, 'node_modules', '.bin', 'vite');
const reports = join(root, 'logs', 'lighthouse');
const PORT = 4181;
/** PERFORMANCE: "JavaScript needed for the home page's first view, without three.js: under 60 KB gzip" (kB as Vite
 *  prints them, 1000 bytes; gzip -9 of the files the page fetched, so HTTP headers do not count). */
const JS_BUDGET = 60_000;

const index = join(root, 'build', 'index.html');
if (!existsSync(index)) {
  console.error('lighthouse: no build/index.html, run npm run build first');
  process.exit(1);
}
// the build's base path, as the deploy workflow set it (BASE_PATH): vite preview serves the site under it
const base = /(?:href|src)="([^"]*)\/_app\/immutable\//.exec(readFileSync(index, 'utf8'))?.[1] ?? '';
const origin = `http://localhost:${PORT}`;
const pages = process.argv.slice(2);
if (!pages.length) {
  pages.push('/');
  const dir = join(root, 'build', 'thi-nghiem');
  if (existsSync(dir)) {
    const ns = readdirSync(dir).map((f) => /^(\d+)\.html$/.exec(f)?.[1]).filter(Boolean).map(Number);
    for (const n of ns.sort((a, b) => a - b)) pages.push(`/thi-nghiem/${n}`);
  }
}
const url = (p) => `${origin}${base}${p}`;
const isHome = (p) => p === '/';

const tmp = mkdtempSync(join(tmpdir(), 'lhci-'));
const server = spawn(vite, ['preview', '--port', String(PORT), '--strictPort'], {
  cwd: root,
  env: { ...process.env, BASE_PATH: base },
  stdio: 'ignore',
  detached: true,
});
// with --strictPort vite preview quits when the port is taken: then never measure whatever else answers there
let serverGone = false;
server.on('exit', () => (serverGone = true));
const cleanup = () => {
  try {
    process.kill(-server.pid);
  } catch {
    // already gone
  }
  rmSync(tmp, { recursive: true, force: true });
};
process.on('exit', cleanup);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1));

let failed = false;
try {
  await ready(url('/'));
  // chrome-launcher looks for Chrome itself (on WSL it picks the Windows one); Playwright's Chromium is the browser
  // every other check uses. lhci runs in a temporary folder: it keeps its runs there in .lighthouseci/.
  const chromePath = chromium.executablePath();
  const run = (args) =>
    spawnSync(lhci, [...args, `--config=${rc}`], {
      cwd: tmp,
      stdio: 'inherit',
      env: { ...process.env, CHROME_PATH: chromePath },
    }).status === 0;
  const collect = (list, runs, additive) =>
    !list.length ||
    run(['collect', `--chromePath=${chromePath}`, `--numberOfRuns=${runs}`, ...(additive ? ['--additive'] : []), ...list.map((p) => `--url=${url(p)}`)]);
  if (!collect(pages.filter(isHome), 3, false) || !collect(pages.filter((p) => !isHome(p)), 1, pages.some(isHome))) {
    throw new Error('lighthouse: lhci collect failed');
  }
  rmSync(reports, { recursive: true, force: true });
  run(['upload', `--outputDir=${reports}`]);
  const lhrs = readdirSync(join(tmp, '.lighthouseci'))
    .filter((f) => /^lhr-.*\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(tmp, '.lighthouseci', f), 'utf8')));
  summary(lhrs);
  if (pages.some(isHome) && !homeScripts(lhrs.filter((r) => pathOf(r) === '/'))) failed = true;
  if (!run(['assert'])) failed = true;
} catch (e) {
  console.error(e.message);
  failed = true;
}
console.log(failed ? 'lighthouse: FAILED' : `lighthouse: budgets met (reports in ${reports})`);
process.exit(failed ? 1 : 0);

async function ready(href) {
  for (const end = Date.now() + 60_000; Date.now() < end; await new Promise((r) => setTimeout(r, 500))) {
    if (serverGone) throw new Error(`lighthouse: vite preview could not start on port ${PORT}`);
    try {
      if ((await fetch(href)).ok) return;
    } catch {
      // not listening yet
    }
  }
  throw new Error(`lighthouse: vite preview did not answer at ${href}`);
}

function pathOf(lhr) {
  const p = new URL(lhr.finalDisplayedUrl ?? lhr.finalUrl).pathname.slice(base.length);
  return p || '/';
}

function summary(lhrs) {
  const ms = (a) => `${Math.round(a.numericValue)} ms`;
  console.log('\nLighthouse (mobile), page: Performance / Accessibility / Best Practices / SEO | FCP LCP TBT CLS');
  for (const r of lhrs.sort((a, b) => pathOf(a).localeCompare(pathOf(b), 'en', { numeric: true }))) {
    const c = r.categories;
    const a = r.audits;
    const s = (k) => Math.round(c[k].score * 100);
    console.log(
      `  ${pathOf(r)}: ${s('performance')} / ${s('accessibility')} / ${s('best-practices')} / ${s('seo')} |`,
      `FCP ${ms(a['first-contentful-paint'])}, LCP ${ms(a['largest-contentful-paint'])},`,
      `TBT ${ms(a['total-blocking-time'])}, CLS ${a['cumulative-layout-shift'].numericValue.toFixed(3)}`,
    );
  }
}

/** The home page's first-view scripts: what each run fetched from the site, minus three.js (named by Vite's
 *  manifest), sized as gzip -9 of the built files. */
function homeScripts(lhrs) {
  const manifest = join(root, '.svelte-kit', 'output', 'client', '.vite', 'manifest.json');
  const three = new Set();
  if (existsSync(manifest)) {
    for (const [src, chunk] of Object.entries(JSON.parse(readFileSync(manifest, 'utf8')))) {
      if (src.startsWith('node_modules/three/')) three.add(chunk.file);
    }
  }
  let worst = 0;
  for (const r of lhrs) {
    const files = new Set();
    for (const item of r.audits['network-requests'].details.items) {
      if (item.resourceType !== 'Script' || !item.url.startsWith(origin + base + '/')) continue;
      const f = new URL(item.url).pathname.slice(base.length + 1);
      if (!three.has(f)) files.add(f);
    }
    let bytes = 0;
    for (const f of files) {
      const path = join(root, 'build', f);
      if (!existsSync(path)) throw new Error(`lighthouse: the page fetched ${f}, which is not in build/`);
      bytes += gzipSync(readFileSync(path), { level: 9 }).length;
    }
    worst = Math.max(worst, bytes);
    console.log(`  home page first-view JavaScript: ${files.size} files, ${(bytes / 1000).toFixed(1)} kB gzip`);
  }
  const ok = lhrs.length > 0 && worst < JS_BUDGET;
  console.log(`home page JavaScript budget (under ${JS_BUDGET / 1000} kB gzip, without three.js): ${ok ? 'met' : 'NOT met'}`);
  return ok;
}
