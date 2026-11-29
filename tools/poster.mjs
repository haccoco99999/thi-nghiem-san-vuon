// Renders the home page posters (the whole garden, framed like the live garden) with the STAGE kit through the dev
// storyboard page, and writes them to static/ as AVIF and WebP at a few widths. Run once after the garden changes:
//   npx vite dev --port 5199 &   node tools/poster.mjs [samples]
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import fs from 'node:fs';

const samples = Number(process.argv[2] || 48);
const WIDTHS = { landscape: [1920, 1280, 960], portrait: [1080, 720] };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
p.on('pageerror', (e) => console.log('[err]', e.message));
const t0 = Date.now();
await p.goto(`http://localhost:5199/storyboard?poster=1&samples=${samples}`);
await p.waitForFunction(() => window.__storyboardDone, null, { timeout: 1_800_000, polling: 2000 });
const posters = await p.evaluate(() => window.__posters);
await b.close();
console.log('rendered in', Math.round((Date.now() - t0) / 1000), 's');
fs.mkdirSync('static/poster', { recursive: true });
for (const [id, url] of Object.entries(posters)) {
  const png = Buffer.from(url.split(',')[1], 'base64');
  for (const w of WIDTHS[id]) {
    const img = sharp(png).resize({ width: w });
    const avif = await img.clone().avif({ quality: 52, effort: 7, chromaSubsampling: '4:2:0' }).toFile(`static/poster/garden-${id}-${w}.avif`);
    const webp = await img.clone().webp({ quality: 76, effort: 6 }).toFile(`static/poster/garden-${id}-${w}.webp`);
    console.log(`${id} ${w}: avif ${(avif.size / 1024).toFixed(1)} KB, webp ${(webp.size / 1024).toFixed(1)} KB (${avif.width}x${avif.height})`);
  }
}
