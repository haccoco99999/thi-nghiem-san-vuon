// dev helper: node tests/e2e/shot.mjs [query]  (needs `npx vite dev --port 5199` running, or SB_BASE=http://localhost:5173
// for a dev server on another port; SB_OUT=/tmp/other to save elsewhere).
// Saves each storyboard figure (still + caption, interface mock-ups included) to $SB_OUT/fN.png (default /tmp/sb), the bare stills to
// $SB_OUT/pN.png, and the whole page to $SB_OUT/page.png. Example query: "samples=4&only=0,1,ui".
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const query = process.argv[2] ? `?${process.argv[2]}` : '';
const OUT = process.env.SB_OUT || '/tmp/sb';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[err]', e.message));
const t0 = Date.now();
await p.goto(`${process.env.SB_BASE || 'http://localhost:5199'}/storyboard${query}`);
await p.waitForFunction(() => window.__storyboardDone, null, { timeout: Number(process.env.SB_TIMEOUT || 1800000), polling: 2000 });
console.log('rendered in', Math.round((Date.now() - t0) / 1000), 's');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.rmSync(`${OUT}/${f}`);
const imgs = await p.$$eval('figure > img', (a) => a.map((i) => i.src));
imgs.forEach((s, i) => fs.writeFileSync(`${OUT}/p${i}.png`, Buffer.from(s.split(',')[1], 'base64')));
const figs = await p.$$('figure');
for (let i = 0; i < figs.length; i++) await figs[i].screenshot({ path: `${OUT}/f${i}.png` });
await p.screenshot({ path: `${OUT}/page.png`, fullPage: true });
fs.writeFileSync(`${OUT}/frames.json`, JSON.stringify(await p.evaluate(() => window.__frames ?? []), null, 0));
console.log('saved', imgs.length, 'stills,', figs.length, 'figures');
await b.close();
