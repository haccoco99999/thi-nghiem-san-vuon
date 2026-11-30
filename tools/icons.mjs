// Draws the app icons in code, in the garden's low-poly style (one flat tone per facet, nudged by a hash like
// tone() in src/lib/lowpoly.ts, light from the left): a mung bean seedling in a clay pot on the meadow, under a warm
// sky with the sun. Writes static/icons/: icon.svg (favicon and manifest), icon-192.png and icon-512.png (rounded
// corners), icon-maskable-512.png (full bleed, the art inside the safe circle) and apple-touch-icon.png (180, full
// bleed: iOS rounds the corners itself). Run after changing the drawing:   node tools/icons.mjs
import sharp from 'sharp';
import fs from 'node:fs';

const PAL = {
  grass: '#a5bf66', meadow: '#86ad5c', forest: '#5d9160', leaf: '#74a857', bean: '#8bb04a',
  clay: '#cf8a5c', clayDark: '#a8653f', soil: '#866250',
  skyPale: '#f7ead9', haze: '#f8dcc0', sun: '#ffcf99', ochre: '#e0a646',
};
const S = 512;

const fract = (x) => x - Math.floor(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (n, s = 0) => fract(Math.sin(n * 12.9898 + s * 78.233) * 43758.5453);

function toHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, l > 0.5 ? d / (2 - max - min) : d / (max + min), l];
}
function toHex(h, s, l) {
  h = fract(h);
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
}
function mix(a, b, t) {
  const [x, y] = [a, b].map((c) => parseInt(c.slice(1), 16));
  const ch = (sh) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('');
}
/** The family colour nudged a little in hue, saturation and lightness by a hash of the facet, then lit (light > 1 is
 *  brighter): neighbours disagree a little, which is what makes a surface read as cut paper. */
function tone(hex, key, light = 1, amount = 1) {
  const [h, s, l] = toHsl(hex);
  return toHex(h + (hash(key, 1.3) - 0.5) * 0.03 * amount, clamp(s * (1 + (hash(key, 7.7) - 0.5) * 0.22 * amount)), clamp(l * light * (1 + (hash(key, 13.1) - 0.5) * 0.15 * amount)));
}

/** A list of flat triangles: [[x, y], [x, y], [x, y], colour]. A triangle with no area (a leaf's point) is left out:
 *  it would only draw a stray line with its outline. */
function Facets() {
  const list = [];
  const tri = (a, b, c, colour) => {
    if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) > 1) list.push([a, b, c, colour]);
  };
  return {
    list,
    tri,
    quad(a, b, c, d, colour, colour2 = colour) { tri(a, b, c, colour); tri(a, c, d, colour2); },
    /** a fan around a centre: an ellipse cut into n facets, lit from the left */
    disc(cx, cy, rx, ry, n, colour, seed, spread = 0.12, turn = 0) {
      const p = (i) => { const t = turn + (i / n) * Math.PI * 2; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; };
      for (let i = 0; i < n; i++) {
        const mid = turn + ((i + 0.5) / n) * Math.PI * 2;
        tri([cx, cy], p(i), p(i + 1), tone(colour, seed + i, 1 - spread * Math.cos(mid) - spread * 0.5 * Math.sin(mid), 0.8));
      }
    },
  };
}

/** Sky, sun and meadow: the full square, always full bleed (the rounded icons clip it). */
function backdrop() {
  const f = Facets();
  // the sky runs on under the meadow (drawn over it), so no gap can open along the hill
  const cols = 4, rows = 4, horizon = 392, skyEnd = 440;
  const v = (i, j) => {
    const x = (i / cols) * S, y = (j / rows) * skyEnd;
    const inner = i > 0 && i < cols && j > 0 && j < rows;
    return inner ? [x + (hash(i * 7 + j, 2) - 0.5) * 44, y + (hash(i * 7 + j, 5) - 0.5) * 36] : [x, y];
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const [a, b, c, d] = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)];
      const sky = (y) => mix(PAL.haze, PAL.skyPale, clamp(y / horizon));
      const k = j * cols + i;
      if ((i + j) % 2) {
        f.tri(a, b, c, tone(sky((a[1] + b[1] + c[1]) / 3), k, 1.0, 0.5));
        f.tri(a, c, d, tone(sky((a[1] + c[1] + d[1]) / 3), k + 50, 1.0, 0.5));
      } else {
        f.tri(a, b, d, tone(sky((a[1] + b[1] + d[1]) / 3), k, 1.0, 0.5));
        f.tri(b, c, d, tone(sky((b[1] + c[1] + d[1]) / 3), k + 50, 1.0, 0.5));
      }
    }
  }
  f.disc(118, 112, 50, 50, 12, mix(PAL.sun, PAL.ochre, 0.22), 300, 0.05, -0.4);
  // the meadow: a gentle, softly rolling hill in two bands
  const mcols = 8;
  const top = (i) => [(i / mcols) * S, i === 0 || i === mcols ? horizon + 6 : horizon - 6 + (hash(i, 9) - 0.5) * 12];
  const mid = (i) => [(i / mcols) * S + (i > 0 && i < mcols ? (hash(i, 4) - 0.5) * 30 : 0), 452 + (hash(i, 6) - 0.5) * 16];
  const bot = (i) => [(i / mcols) * S, S];
  for (let i = 0; i < mcols; i++) {
    f.quad(top(i), top(i + 1), mid(i + 1), mid(i), tone(PAL.grass, 400 + i), tone(PAL.grass, 420 + i, 0.96));
    f.quad(mid(i), mid(i + 1), bot(i + 1), bot(i), tone(PAL.meadow, 440 + i), tone(PAL.meadow, 460 + i, 0.95));
  }
  return f.list;
}

/** The pot and the seedling: what must stay visible (centred on the square by the caller). Round things are cut into
 *  enough facets to read as round, and the pot and the leaves vary less from facet to facet than the sky: soft cut
 *  paper rather than sharp shards. */
function plant() {
  const f = Facets();
  const cx = 256;
  // the pot's shadow falls to the right, away from the light
  f.disc(cx + 34, 448, 112, 16, 12, PAL.meadow, 500, 0, 0);
  for (let i = 0; i < f.list.length; i++) f.list[i][3] = tone(PAL.forest, 510 + i, 0.86, 0.4);
  const arc = (x, y, rx, ry) => (t) => [x + rx * Math.cos(t), y + ry * Math.sin(t)];
  const lit = (t) => 0.95 - 0.15 * Math.cos(t); // t = 0 faces right, t = PI faces left (towards the light)
  const N = 12, SOFT = 0.6;
  // body: a tapered cylinder seen a little from above
  const bodyTop = arc(cx, 330, 95, 19), bodyBot = arc(cx, 446, 68, 13);
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI, t1 = ((i + 1) / N) * Math.PI, tm = (t0 + t1) / 2;
    f.quad(bodyTop(t0), bodyTop(t1), bodyBot(t1), bodyBot(t0), tone(PAL.clay, 600 + i, lit(tm), SOFT), tone(PAL.clay, 620 + i, lit(tm) * 0.96, SOFT));
  }
  // rim: the top seen as an ellipse (lip, inner wall, soil), then the front band
  f.disc(cx, 292, 104, 20, 16, PAL.clay, 700, 0.04);
  f.disc(cx, 293, 92, 15, 16, PAL.clayDark, 720, 0.06);
  f.disc(cx, 298, 86, 11, 14, PAL.soil, 740, 0.08);
  const lipTop = arc(cx, 292, 104, 20), lipBot = arc(cx, 330, 102, 20);
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI, t1 = ((i + 1) / N) * Math.PI, tm = (t0 + t1) / 2;
    f.quad(lipTop(t0), lipTop(t1), lipBot(t1), lipBot(t0), tone(PAL.clay, 760 + i, lit(tm) * 1.04, SOFT), tone(PAL.clay, 780 + i, lit(tm), SOFT));
  }
  // stem: a slight bow, wider at the soil, left half in the light
  const stem = (u) => [cx + 9 * Math.sin(u * Math.PI) - 2 * u, 298 - u * 128];
  const half = (u) => 8 - 2.5 * u;
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const [u0, u1] = [i / SEG, (i + 1) / SEG];
    const [a, b] = [stem(u0), stem(u1)];
    const L0 = [a[0] - half(u0), a[1]], L1 = [b[0] - half(u1), b[1]], R0 = [a[0] + half(u0), a[1]], R1 = [b[0] + half(u1), b[1]];
    f.quad(L0, a, b, L1, tone(PAL.bean, 800 + i, 1.08, 0.6), tone(PAL.bean, 810 + i, 1.05, 0.6));
    f.quad(a, R0, R1, b, tone(PAL.bean, 820 + i, 0.86, 0.6), tone(PAL.bean, 830 + i, 0.84, 0.6));
  }
  // two leaves folded along the midrib (the upper half catches the light), and a small bud between them
  const top = stem(1);
  const leaf = (base, tip, width, seed, bend) => {
    const dx = tip[0] - base[0], dy = tip[1] - base[1], len = Math.hypot(dx, dy);
    const [ux, uy] = [dx / len, dy / len];
    let [nx, ny] = [-uy, ux];
    if (ny > 0) [nx, ny] = [-nx, -ny]; // n points up
    const STEPS = [0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9, 1];
    const at = (u, side) => {
      const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.75) * (side === 0 ? 0 : side);
      const sag = bend * Math.sin(Math.PI * u) * len;
      return [base[0] + dx * u + nx * (w + sag), base[1] + dy * u + ny * (w + sag)];
    };
    for (let i = 0; i < STEPS.length - 1; i++) {
      const [u0, u1] = [STEPS[i], STEPS[i + 1]];
      const m0 = at(u0, 0), m1 = at(u1, 0), up0 = at(u0, 1), up1 = at(u1, 1), lo0 = at(u0, -1), lo1 = at(u1, -1);
      f.quad(m0, up0, up1, m1, tone(PAL.leaf, seed + i, 1.1, SOFT), tone(PAL.leaf, seed + 10 + i, 1.04, SOFT));
      f.quad(m0, m1, lo1, lo0, tone(PAL.forest, seed + 20 + i, 0.98, SOFT), tone(PAL.forest, seed + 30 + i, 0.92, SOFT));
    }
  };
  leaf([top[0] - 4, top[1] + 4], [118, 120], 40, 900, 0.06);
  leaf([top[0] + 4, top[1] + 4], [398, 104], 44, 950, 0.06);
  leaf([top[0] - 1, top[1] + 2], [top[0] - 14, top[1] - 40], 10, 980, 0);
  leaf([top[0] + 1, top[1] + 2], [top[0] + 16, top[1] - 42], 10, 990, 0);
  return f.list;
}

const r = (n) => Math.round(n);
const path = ([a, b, c, colour]) => `<path color="${colour}" d="M${r(a[0])} ${r(a[1])}L${r(b[0])} ${r(b[1])}L${r(c[0])} ${r(c[1])}Z"/>`;

/** The SVG at a given scale of the art (1 = as drawn) and corner radius (0 = full bleed). */
function svg({ scale = 1, radius = 0, size = S } = {}) {
  const art = plant();
  const xs = art.flatMap(([a, b, c]) => [a[0], b[0], c[0]]), ys = art.flatMap(([a, b, c]) => [a[1], b[1], c[1]]);
  // centre the art's bounding box on the square, then scale it about the centre
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const place = ([x, y]) => [S / 2 + (x - mx) * scale, S / 2 + (y - my) * scale];
  const placed = art.map(([a, b, c, colour]) => [place(a), place(b), place(c), colour]);
  const clip = radius ? `<clipPath id="c"><rect width="${S}" height="${S}" rx="${radius}"/></clipPath>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${size}" height="${size}">${clip}` +
    // base fills under the sky and the meadow: where facets meet at favicon sizes, a seam shows these, not the page
    `<g${radius ? ' clip-path="url(#c)"' : ''} fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">` +
    `<path color="${PAL.haze}" d="M0 0H${S}V${S}H0Z"/><path color="${PAL.meadow}" d="M0 404H${S}V${S}H0Z"/>` +
    backdrop().map(path).join('') + placed.map(path).join('') + '</g></svg>';
}

/** How far the art reaches from the centre (for the maskable safe circle, radius 40 % of the square). */
function reach(scale) {
  const art = plant();
  const xs = art.flatMap(([a, b, c]) => [a[0], b[0], c[0]]), ys = art.flatMap(([a, b, c]) => [a[1], b[1], c[1]]);
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  return Math.max(...art.flatMap((t) => t.slice(0, 3).map(([x, y]) => Math.hypot(x - mx, y - my)))) * scale;
}

const RADIUS = 104;
const maskScale = Math.min(1, (0.4 * S - 6) / reach(1));
fs.mkdirSync('static/icons', { recursive: true });
fs.writeFileSync('static/icons/icon.svg', svg({ radius: RADIUS }));
// full bleed icons must be opaque (iOS paints transparency black; a mask would show it)
const png = (file, opts) => {
  const img = sharp(Buffer.from(svg(opts)));
  return (opts.radius ? img : img.flatten({ background: PAL.haze })).png({ compressionLevel: 9, palette: true, quality: 95, effort: 10 }).toFile(`static/icons/${file}`);
};
const out = await Promise.all([
  png('icon-192.png', { radius: RADIUS, size: 192 }),
  png('icon-512.png', { radius: RADIUS, size: 512 }),
  png('icon-maskable-512.png', { scale: maskScale, size: 512 }),
  png('apple-touch-icon.png', { scale: Math.min(1, (0.46 * S) / reach(1)), size: 180 }),
]);
console.log(`icon.svg ${(fs.statSync('static/icons/icon.svg').size / 1024).toFixed(1)} KB; maskable art scale ${maskScale.toFixed(2)}`);
for (const o of out) console.log(`${o.width}x${o.height} ${(o.size / 1024).toFixed(1)} KB`);
