// The four propagation samples (exp6): a mung bean seed, a sweet potato root tuber, a potato tuber with eyes and a
// kalanchoe leaf. grow 0..1 takes each sample to its young plants (exp6: NGÀY 0 → NGÀY 14), grow 1..2 grows those
// into a grown plant (1.5: CÂY LỚN DẦN, 2: CÂY TRƯỞNG THÀNH). Built on the plant helpers of plants.ts.
import type { ModelKit, V3 } from './kit';
import type { Plants } from './plants';

export function createSprouts(M: ModelKit, P: Plants) {
  const { COL, part, solid, ball, cyl, cone, tube, leafGeo } = M;
  const { stemPath, along, leafAt } = P;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  /** how far grow has gone from a to b, 0..1 */
  const span = (g: number, a: number, b: number) => clamp((g - a) / (b - a));
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  const young = '#a9c46a';

  /** a geometry lifted by tilt (around z), turned to azimuth a, moved to p */
  const placed = (g: any, p: V3, a: number, tilt: number) => {
    g.rotateZ(tilt);
    g.rotateY(a);
    g.translate(p[0], p[1], p[2]);
    return g;
  };
  const moved = (list: any[], p: V3, a: number) => list.map((q) => { q.rotateY(a); q.translate(p[0], p[1], p[2]); return q; });
  /** a mung bean leaf: three leaflets on a stalk (along +x, lifted by tilt) */
  const trifoliate = (p: V3, a: number, tilt: number, size: number, seed: number) => {
    const end: V3 = [Math.cos(tilt) * size * 0.6, Math.sin(tilt) * size * 0.6, 0];
    const out = [part(tube([[0, 0, 0], [end[0] * 0.5, end[1] * 0.55, 0], end], 0.0022, 3), COL.bean, {}, { seed })];
    [[0, 1], [1.2, 0.78], [-1.2, 0.78]].forEach(([da, s], j) =>
      out.push(part(placed(leafGeo(size * s, size * s * 0.6, { fold: 0.25, droop: 0.15, seg: 4 }), end, da, tilt * 0.3), COL.bean, {}, { seed: seed * 3 + j, shade: 0.4 })));
    return moved(out, p, a);
  };
  /** a potato leaf: pairs of leaflets along a stalk and one at its end */
  const pinnate = (p: V3, a: number, tilt: number, len: number, seed: number) => {
    const at = (t: number): V3 => [Math.cos(tilt) * len * t, Math.sin(tilt) * len * t - 0.15 * len * t * t, 0];
    const out = [part(tube([at(0), at(0.5), at(1)], 0.0022, 3), COL.forest, {}, { seed })];
    [0.42, 0.74].forEach((t, j) => {
      for (const s of [-1, 1]) out.push(part(placed(leafGeo(len * 0.36, len * 0.21, { fold: 0.2, droop: 0.1, seg: 4 }), at(t), s * 1.3, 0.15), COL.forest, {}, { seed: seed * 5 + j * 2 + s, shade: 0.4 }));
    });
    out.push(part(placed(leafGeo(len * 0.42, len * 0.25, { fold: 0.2, droop: 0.12, seg: 4 }), at(1), 0, tilt * 0.4 - 0.1), COL.forest, {}, { seed: seed + 9, shade: 0.4 }));
    return moved(out, p, a);
  };
  /** a potato flower: five white petals round a yellow cone */
  const flower = (p: V3, seed: number) => {
    const out: any[] = [];
    for (let j = 0; j < 5; j++) out.push(part(placed(leafGeo(0.016, 0.012, { fold: 0.1, seg: 3 }), p, j * 1.2566 + seed, 0.3), '#f4eefa', {}, { seed: seed + j }));
    out.push(part(cone(0.005, 0.011, 5), COL.petal, { p: [p[0], p[1] + 0.006, p[2]] }));
    return out;
  };
  /** a kalanchoe plant standing at p: a thick stem with pairs of fleshy toothed leaves, each pair turned a quarter */
  const kalPlant = (p: V3, h: number, pairs: number, size: number, seed: number) => {
    const pts = stemPath(h, 0, 0.012), out = [part(tube(pts, lerp(0.0025, 0.0055, clamp(h / 0.16)), 4), '#7d9b55', {}, { seed })];
    for (let j = 0; j < pairs; j++) {
      const t = pairs === 1 ? 1 : 0.2 + 0.8 * (j / (pairs - 1)), q = along(pts, t), s = size * (1 - 0.4 * t * t);
      const leaf = () => leafGeo(s, s * 0.62, { teeth: 4, toothDepth: 0.14, fold: 0.15, droop: 0.15, seg: 8, tip: 0.8 });
      for (const side of [0, Math.PI]) out.push(...leafAt(q, j * 1.57 + side + seed, 0.45 + 0.35 * t, leaf(), COL.kalanchoe, seed * 7 + j, 0.006));
    }
    return moved(out, p, 0);
  };

  /** a mung bean seed; grow 0..1: it swells and splits, roots, stands up with its two seed leaves and opens its first
   *  leaves (a young bean plant); 1..2: taller, with three-leaflet leaves, then slim pods */
  const beanSprout = (grow = 0) => {
    const g = grow, parts: any[] = [];
    if (g < 0.1) return solid([part(ball(0.016, 1), COL.bean, { s: [1.35, 1, 1] }, { amount: 0.6 })], 'leaf');
    if (g < 0.3) {
      // the seed has swollen and split: a white root goes into the soil, a pale hook comes up
      parts.push(part(ball(0.019, 1), COL.bean, { s: [1.35, 1, 1], p: [0, 0.01, 0] }, { amount: 0.6 }));
      parts.push(part(ball(0.011, 1), '#e9e3b4', { s: [1.5, 0.7, 0.8], p: [0.012, 0.022, 0.008] }));
      parts.push(part(tube([[0.018, 0.008, 0], [0.04, 0.002, 0.006], [0.058, -0.012, 0.004]], 0.0035, 4), COL.root));
      parts.push(part(tube([[0.004, 0.02, 0], [0.008, 0.045, 0], [0.024, 0.055, 0], [0.032, 0.04, 0]], 0.004, 4), '#e3ecc0'));
      return solid(parts, 'leaf');
    }
    const k = span(g, 0.3, 1), k2 = span(g, 1, 2);
    const h = g <= 1 ? lerp(0.06, 0.15, k) : lerp(0.15, 0.32, k2), pts = stemPath(h, 0, 0.01);
    parts.push(part(tube(pts, lerp(0.0045, 0.0068, k2), 4), g < 0.5 ? '#cfdc9a' : COL.bean));
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.4, r = 0.025 + 0.03 * Math.min(1, g);
      parts.push(part(tube([[0, 0.002, 0], [Math.cos(a) * r * 0.5, 0.004, Math.sin(a) * r * 0.5], [Math.cos(a + 0.3) * r, -0.004, Math.sin(a + 0.3) * r]], 0.0025, 3), COL.root));
    }
    // the two seed leaves (the halves of the seed) go up with the stem, then yellow and fall once it has its own leaves
    if (g < 1.6) {
      const c = g <= 1 ? young : '#cdbf62', cs = g <= 1 ? 1.15 : 0.8, p0 = along(pts, g <= 1 ? lerp(0.85, 0.4, k) : 0.25);
      for (const s of [-1, 1]) parts.push(part(ball(0.014 * cs, 1), c, { s: [1.3, 0.55, 0.9], p: [p0[0] + s * 0.02 * cs, p0[1], p0[2]] }, { seed: s + 2 }));
    }
    // the first pair of simple leaves (at the top, later low on the stem), then three-leaflet leaves up the stem
    const first = g <= 1 ? lerp(0.022, 0.055, k) : 0.055, at1 = g <= 1 ? along(pts, 1) : along(pts, 0.42);
    for (const s of [0, Math.PI]) parts.push(...leafAt(at1, s + 0.3, lerp(1.1, 0.45, Math.min(1, g)), leafGeo(first, first * 0.6, { fold: 0.3, droop: 0.1 }), COL.bean, s ? 3 : 4, 0.008));
    const n = g < 0.9 ? 0 : g <= 1 ? 1 : Math.round(lerp(2, 6, k2));
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 1 : 0.55 + 0.45 * (i / (n - 1)), size = n === 1 ? 0.035 : lerp(0.045, 0.062, k2) * (1 - 0.2 * (i / n));
      parts.push(...trifoliate(along(pts, t), i * 2.4 + 1, 0.45, size, i + 5));
    }
    if (g >= 1.9) for (let i = 0; i < 3; i++) {
      const p = along(pts, 0.62 + i * 0.12), a = i * 2.1 + 0.8;
      parts.push(part(cyl(0.0045, 0.003, 0.065, 5), '#5d7134', { r: [0.25, 0, 0.3 * (i - 1)], p: [p[0] + Math.cos(a) * 0.022, p[1] - 0.03, p[2] + Math.sin(a) * 0.022] }, { seed: i }));
    }
    return solid(parts, 'leaf');
  };

  /** a sweet potato root tuber lying half in the soil; grow 0..1: buds, then purple shoots with heart-shaped leaves and
   *  fine roots (young plants); 1..2: the shoots become leafy vines that lean out and trail over the pot's rim */
  const sweetPotato = (grow = 0) => {
    const g = grow, parts: any[] = [part(ball(0.03, 1), COL.sweetPotato, { s: [2.4, 1, 1.1] }, { jit: 0.004, seed: 3, amount: 0.7, shade: 0.3 })];
    const heart = (size: number) => leafGeo(size, size * 0.95, { fold: 0.15, droop: 0.2, tip: 0.42, seg: 6 });
    if (g >= 0.6) for (let i = 0; i < 4; i++) {
      const x = -0.05 + i * 0.033, s = i % 2 ? 1 : -1, r = lerp(0.03, 0.05, span(g, 0.6, 1.5));
      parts.push(part(tube([[x, -0.004, s * 0.028], [x + 0.008, -0.006, s * (0.028 + r * 0.6)], [x + 0.004, -0.01, s * (0.028 + r)]], 0.0022, 3), COL.root));
    }
    const n = g < 0.1 ? 0 : g < 1.2 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const x = -0.035 + i * 0.03, b: V3 = [x, 0.027 * Math.sqrt(Math.max(0, 1 - (x / 0.072) ** 2)), i % 2 ? 0.008 : -0.006];
      if (g < 0.3) {
        parts.push(part(ball(0.0065, 0), '#9b4f78', { p: b, s: [1, 0.8, 1] }, { seed: i }));
        continue;
      }
      const a = i * (Math.PI / 2) + 0.5, ca = Math.cos(a), sa = Math.sin(a), k = span(g, 0.3, 1), k2 = span(g, 1, 2);
      // the shoot: upright while young; grown, its points are set round the pot's centre, out over the rim and down
      let pts: V3[];
      if (g <= 1) {
        const L = lerp(0.035, 0.12, k) * (1 - i * 0.08);
        pts = [b, [b[0] + ca * 0.006, b[1] + L * 0.5, b[2] + sa * 0.006], [b[0] + ca * 0.016, b[1] + L, b[2] + sa * 0.016]];
      } else {
        const ring = (r: number, y: number): V3 => [ca * r, y, sa * r];
        pts = [b, [b[0], b[1] + 0.07, b[2]], ring(lerp(0.05, 0.1, k2), lerp(0.12, 0.13, k2)), ring(lerp(0.08, 0.15, k2), lerp(0.14, 0.07, k2)), ring(lerp(0.1, 0.19, k2), lerp(0.15, -0.06, k2))];
      }
      parts.push(part(tube(pts, g <= 1 ? 0.0038 : 0.0045, 4), '#9d6f8c'));
      const m = g <= 1 ? (g < 0.5 ? 1 : g < 0.9 ? 2 : 3) : Math.round(lerp(4, 7, k2));
      for (let j = 0; j < m; j++) {
        const t = m === 1 ? 1 : 0.3 + 0.7 * (j / (m - 1)), size = g <= 1 ? lerp(0.018, 0.048, k) : 0.06;
        parts.push(...leafAt(along(pts, t), a + (j % 2 ? 1.3 : -1.3), 0.5, heart(size * (m === 1 ? 1 : 0.8 + 0.2 * t)), g < 0.6 ? '#7f8f4e' : COL.leaf, i * 9 + j, 0.016));
      }
    }
    return solid(parts, 'leaf');
  };

  /** a potato tuber with eyes lying half in the soil; grow 0..1: pale sprouts from the eyes that turn into green leafy
   *  shoots (young plants); 1..2: a leafy bush, then white flowers */
  const potato = (grow = 0) => {
    const g = grow, parts: any[] = [part(ball(0.04, 1), COL.potato, { s: [1.35, 0.95, 1.05] }, { jit: 0.006, seed: 8, amount: 0.8, shade: 0.3 })];
    const eyes: V3[] = [[0.035, 0.025, 0.02], [-0.02, 0.035, 0.015], [0.005, 0.03, -0.03], [-0.045, 0.012, -0.01]];
    eyes.forEach((e, i) => {
      parts.push(part(ball(0.006, 0), '#8a6a45', { p: e, s: [1, 0.6, 1] }, { seed: i }));
      if (g < 0.1) return;
      const k = span(g, 0.1, 1), k2 = span(g, 1, 2), f = i % 2 ? 0.8 : 1;
      const L = (g <= 1 ? lerp(0.014, 0.13, k) : lerp(0.13, 0.28, k2)) * f, out = 1 + L * 3.5;
      const top: V3 = [e[0] * out, e[1] + L, e[2] * out], mid: V3 = [e[0] * (1 + L), e[1] + L * 0.55, e[2] * (1 + L)];
      const green = g >= 0.6;
      parts.push(part(tube([e, mid, top], g < 0.3 ? 0.005 : 0.0042, 4), green ? '#86a95a' : '#d6b6c6'));
      if (!green) {
        parts.push(part(ball(g < 0.3 ? 0.006 : 0.005, 0), g < 0.3 ? '#cfa9bd' : '#9fbf6a', { p: top }, { seed: i }));
        return;
      }
      const m = g <= 1 ? (g < 0.9 ? 1 : 2) : Math.round(lerp(3, 5, k2));
      for (let j = 0; j < m; j++) {
        const t = m === 1 ? 1 : 0.4 + 0.6 * (j / (m - 1)), len = g <= 1 ? lerp(0.03, 0.055, span(g, 0.6, 1)) : lerp(0.06, 0.085, k2);
        parts.push(...pinnate(along([e, mid, top], t), i * 1.7 + j * 2.4, 0.45, len, i * 10 + j));
      }
      if (g >= 1.9 && i % 2 === 0) for (let j = 0; j < 3; j++) parts.push(...flower([top[0] + (j - 1) * 0.014, top[1] + 0.012 + (j % 2) * 0.008, top[2] + (j % 2 ? 0.01 : -0.006)], i * 3 + j));
    });
    return solid(parts, 'leaf');
  };

  /** a kalanchoe leaf lying on the soil; grow 0..1: buds in its notches open into plantlets with tiny roots (young
   *  plants); 1..2: the leaf withers while a few plantlets grow into young plants, then into grown plants */
  const kalanchoe = (grow = 0) => {
    const g = grow, len = 0.12, wid = 0.075, turn = 0.3, parts: any[] = [];
    const wither = span(g, 0.9, 2), ls = lerp(1, 0.78, wither);
    const blade = leafGeo(len * ls, wid * ls, { teeth: 6, toothDepth: 0.22, fold: lerp(0.08, 0.35, wither), seg: 12, tip: 0.85 });
    blade.translate((-len * ls) / 2, 0, 0);
    parts.push(part(blade, g < 0.9 ? COL.kalanchoe : g < 1.4 ? '#8c9c55' : '#9a7f52', { r: [0, turn, 0], p: [0, 0.006, 0] }, { amount: 0.8 }));
    if (g < 0.1) return solid(parts, 'leaf');
    // the notches, in the leaf's frame then turned with it; the plantlets sit on the edge, facing out
    const spots: { p: V3; out: number }[] = [];
    for (let i = 1; i < 6; i++) {
      const t = i / 6, w = ((wid * ls) / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.9) * 0.8;
      for (const side of [-1, 1]) {
        const x = -(len * ls) / 2 + t * len * ls, z = side * w;
        spots.push({ p: [x * Math.cos(turn) + z * Math.sin(turn), 0.01, -x * Math.sin(turn) + z * Math.cos(turn)], out: turn - side * (Math.PI / 2) });
      }
    }
    const grown = g <= 1 ? [] : g < 1.8 ? [1, 4, 6, 9] : [1, 4, 8];
    spots.forEach(({ p, out }, j) => {
      if (grown.includes(j)) return;
      if (g >= 1.8) return;
      if (g < 0.3) {
        parts.push(part(ball(0.0035, 0), '#88b864', { p }, { seed: j }));
        return;
      }
      const s = lerp(0.6, 1.6, span(g, 0.3, 1)) * (g > 1 ? 0.9 : 1);
      for (const k of [-1, 1]) parts.push(part(placed(leafGeo(0.012 * s, 0.008 * s, { fold: 0.2 }), p, out + k * 0.9, 0.5), '#88b864', {}, { seed: j * 3 + k }));
      if (g >= 0.6) {
        const r = 0.008 + 0.012 * span(g, 0.6, 1);
        parts.push(part(tube([p, [p[0] + Math.cos(out) * r * 0.5, p[1] - 0.004, p[2] - Math.sin(out) * r * 0.5], [p[0] + Math.cos(out) * r, p[1] - 0.012, p[2] - Math.sin(out) * r]], 0.0012, 3), COL.root));
      }
    });
    if (g > 1) {
      const k2 = span(g, 1.5, 2);
      grown.forEach((j, n) => {
        const { p, out } = spots[j], o: V3 = [p[0] + Math.cos(out) * 0.012 * k2, 0.004, p[2] - Math.sin(out) * 0.012 * k2];
        parts.push(...kalPlant(o, lerp(0.05, 0.17, k2) * (1 - 0.12 * n), g < 1.8 ? 3 : 5, lerp(0.028, 0.05, k2), n + 1));
      });
    }
    return solid(parts, 'leaf');
  };

  return { beanSprout, sweetPotato, potato, kalanchoe };
}

export type Sprouts = ReturnType<typeof createSprouts>;
