// Plants: the mung bean plant (exp1, exp6), a leafy potted plant (exp2) and the helpers the other plant files build on
// (stems, leaves, flat roots, a painted disc). Each takes its look as numbers (height, leaf count, droop, colour,
// growth), so the experiments can move between looks step by step. The tomato (exp5) is in tomato.ts, the four
// propagation samples (exp6) in sprouts.ts, the butterfly garden corner (exp7) in garden.ts.
import type { ModelKit, V3 } from './kit';

export function createPlants(M: ModelKit) {
  const { THREE, K, COL, part, solid, ghost, group, ball, box, cyl, cone, tube, tris, leafGeo } = M;

  /** points along a stem from the ground up: a slight S, bent over at the top by droop (0..1) */
  const stemPath = (h: number, droop = 0, lean = 0): V3[] => {
    const pts: V3[] = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5, bend = droop * t * t;
      pts.push([Math.sin(bend * 1.6) * h * 0.45 + lean * t * h + Math.sin(t * 5) * 0.004, h * t * (1 - 0.45 * droop * t * t), Math.cos(t * 4) * 0.003]);
    }
    return pts;
  };
  const along = (pts: V3[], t: number): V3 => {
    const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, a = pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  };
  /** a leaf placed at p, facing azimuth a (around y), lifted by tilt (radians, + = up) */
  const leafAt = (p: V3, a: number, tilt: number, g: any, colour: string, seed: number, petiole = 0.02) => {
    const out = [part(g, colour, { r: [0, 0, tilt], p: [petiole, 0, 0] }, { seed, shade: 0.4 })];
    out.push(part(cyl(0.0035, 0.004, petiole, 4), colour, { r: [0, 0, Math.PI / 2 - tilt * 0.5], p: [petiole / 2, 0, 0] }, { seed }));
    return out.map((q) => { q.rotateY(a); q.translate(p[0], p[1], p[2]); return q; });
  };
  /** roots drawn flat on the section plane z = 0 (in front of a cut pot's soil), from (0, 0) down. wave: how much they
   *  kink (shrivelled roots, 0..1); width: how far a side root may reach (the soil's cut face); fine: small side roots
   *  on the side roots (a strong root system) */
  const rootsFlat = (o: { len?: number; spread?: number; thick?: number; colour?: string; n?: number; seed?: number; wave?: number; width?: number; fine?: boolean } = {}) => {
    const len = o.len ?? 0.15, spread = o.spread ?? 1, th = o.thick ?? 1, colour = o.colour ?? COL.root, R = K.rng(o.seed ?? 3), parts: any[] = [];
    const z = 0.006, n = o.n ?? 7, wv = (o.wave ?? 0) * 0.014, width = o.width ?? Infinity;
    const main: V3[] = wv > 0
      ? [[0, 0, z], [wv, -len * 0.2, z], [-wv, -len * 0.4, z], [wv, -len * 0.6, z], [-wv, -len * 0.8, z], [0.002, -len, z]]
      : [[0, 0, z], [0.006, -len * 0.35, z], [-0.004, -len * 0.7, z], [0.002, -len, z]];
    parts.push(part(tube(main, 0.0045 * th, 4), colour));
    for (let i = 0; i < n; i++) {
      const y0 = -len * (0.08 + 0.75 * (i / n)), s = i % 2 ? 1 : -1, l = Math.min(width, len * spread * R.range(0.35, 0.6) * (1 - i * 0.06));
      const kink = wv > 0 ? wv * (i % 3 ? 1 : -1) : 0;
      const pts: V3[] = [[0, y0, z], [s * l * 0.5, y0 - l * 0.25 + kink, z], [s * l, y0 - l * 0.55, z]];
      parts.push(part(tube(pts, 0.0028 * th, 4), colour, {}, { seed: i }));
      if (o.fine && l > 0.03) {
        const f = l * 0.35, x = s * l * 0.55, y = y0 - l * 0.3;
        parts.push(part(tube([[x, y, z], [x + s * f * 0.4, y - f * 0.8, z], [x + s * f * 0.5, y - f, z]], 0.0018 * th, 3), colour, {}, { seed: 20 + i }));
      }
    }
    return solid(parts, 'solid', { cast: false });
  };

  /**
   * The mung bean plant. h: height (0.2 = 10 cm), leaves: count, leafLen, colour (or colours per leaf, lower first),
   * droop (stem bends over), wilt (leaves hang), fallen (leaves lying on the soil; fallenBack: all on its back half, so
   * none is left in the air when the pot's front half is cut away), stem thickness, rot (the stem turns black from the
   * soil up, 0..1).
   */
  const beanPlant = (o: { h?: number; leaves?: number; leafLen?: number; colour?: string; colours?: string[]; droop?: number; wilt?: number; fallen?: number; fallenBack?: boolean; thick?: number; seed?: number; stemColour?: string; rot?: number } = {}) => {
    const h = o.h ?? 0.2, n = o.leaves ?? 5, L = o.leafLen ?? 0.075, wilt = o.wilt ?? 0, seed = o.seed ?? 1, pts = stemPath(h, o.droop ?? 0);
    const stemC = o.stemColour ?? COL.bean, rot = (o.rot ?? 0) * h * 0.4;
    const stemPaint = rot > 0 ? (c: any) => (c.y < rot * 0.55 ? '#33292a' : c.y < rot ? '#5a4632' : stemC) : stemC;
    const parts: any[] = [part(tube(pts, 0.0065 * (o.thick ?? 1), 5), stemPaint, {}, { seed })];
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.95 : 0.42 + 0.56 * (i / (n - 1)), p = along(pts, t), a = i * 2.4 + seed;
      const c = o.colours?.[i] ?? o.colour ?? COL.bean;
      const size = L * (0.82 + 0.18 * Math.sin(i * 1.7 + seed));
      parts.push(...leafAt(p, a, 0.55 - wilt * 1.35, leafGeo(size, size * 0.62, { fold: 0.28, droop: 0.12 + wilt * 0.9, seg: 5 }), c, seed * 10 + i));
    }
    for (let i = 0; i < (o.fallen ?? 0); i++) {
      const colour = i % 2 ? COL.brownLeaf : COL.yellowLeaf;
      if (o.fallenBack) {
        // pointing outward from the stem, between left and right through the back
        const a = Math.PI + 0.6 + ((i * 1.3 + seed * 0.7) % (Math.PI - 1.2)), d = 0.035 + (i % 2) * 0.025;
        parts.push(part(leafGeo(L * 0.85, L * 0.5, { fold: 0.1, droop: 0, seg: 4 }), colour, { r: [0, -a, 0], p: [Math.cos(a) * d, 0.006 + i * 0.001, Math.sin(a) * d] }, { seed: i }));
        continue;
      }
      const a = i * 2.1 + seed, d = 0.05 + (i % 2) * 0.03;
      parts.push(part(leafGeo(L * 0.85, L * 0.5, { fold: 0.1, droop: 0, seg: 4 }), colour, { r: [0, a, 0], p: [Math.cos(a) * d, 0.006, Math.sin(a) * d] }, { seed: i }));
    }
    return solid(parts, 'leaf');
  };

  /** a leafy green plant (exp2; species not named): fresh 0..1 turns pale small leaves into full green ones */
  const leafyPlant = (o: { fresh?: number; seed?: number } = {}) => {
    const f = o.fresh ?? 1, seed = o.seed ?? 2, h = 0.42, pts = stemPath(h, 0, 0.02);
    const colour = f > 0.6 ? COL.leaf : f > 0.3 ? '#93b46a' : COL.paleLeaf;
    const parts: any[] = [part(tube(pts, 0.011, 6), COL.forest, {}, { seed })];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const t = 0.3 + 0.68 * (i / (n - 1)), p = along(pts, t), a = i * 2.4 + 0.6, size = (0.11 + 0.05 * f) * (1.1 - 0.35 * (i / n));
      parts.push(...leafAt(p, a, 0.25 + 0.3 * f, leafGeo(size, size * 0.6, { fold: 0.25, droop: 0.35 - 0.2 * f, seg: 6 }), colour, seed * 10 + i, 0.035));
    }
    return solid(parts, 'leaf');
  };

  /** a polar grid disc (rings x sectors) in the XY plane facing +z, painted by paint(x, y) */
  const disc = (r: number, rings: number, sectors: number, paint: (x: number, y: number) => string) => {
    const list: V3[][] = [];
    const P = (k: number, j: number): V3 => { const rr = (k / rings) * r, a = (j / sectors) * Math.PI * 2; return [Math.cos(a) * rr, Math.sin(a) * rr, 0]; };
    for (let k = 0; k < rings; k++) for (let j = 0; j < sectors; j++) {
      if (k === 0) list.push([P(0, 0), P(1, j), P(1, j + 1)]);
      else list.push([P(k, j), P(k + 1, j), P(k + 1, j + 1)], [P(k, j), P(k + 1, j + 1), P(k, j + 1)]);
    }
    return part(tris(list), (c: any) => paint(c.x, c.y), {}, { amount: 0.5 });
  };

  return { stemPath, along, leafAt, rootsFlat, disc, beanPlant, leafyPlant };
}

export type Plants = ReturnType<typeof createPlants>;
