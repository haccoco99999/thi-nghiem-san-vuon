// dev helper, contact sheet of screenshots: node tests/e2e/sheet.mjs out.png cols w h in1.png in2.png ...
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [out, cols, w, h, ...ins] = process.argv.slice(2);
const C = +cols, Wd = +w, Ht = +h, rows = Math.ceil(ins.length / C);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: C * Wd, height: rows * Ht } });
const html = `<body style="margin:0;display:grid;grid-template-columns:repeat(${C},${Wd}px);background:#000">${ins.map((f) => `<div style="position:relative;width:${Wd}px;height:${Ht}px"><img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}" style="width:${Wd}px;height:${Ht}px;object-fit:contain;display:block"><span style="position:absolute;left:4px;top:2px;color:#fff;background:#000a;font:bold 14px sans-serif;padding:1px 4px">${f.split('/').pop()}</span></div>`).join('')}</body>`;
await p.setContent(html);
await p.screenshot(out.endsWith('.jpg') ? { path: out, type: 'jpeg', quality: 72 } : { path: out });
await b.close();
