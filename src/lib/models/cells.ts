// Cells and the views inside a body (exp7 fertilization card, exp8 phases 2 to 6): sperm, egg,
// zygote and its divisions, the embryo curling into a body, the fetus in its pink bubble, a soft purple backdrop.
import type { ModelKit, V3 } from './kit';

export type FetusPart = 'head' | 'body' | 'legs' | 'tail' | 'ears';
/** the fetus's size at growth g (0..1) */
const FETUS_K = (g: number) => 0.7 + 0.3 * g;
/** where a part of the fetus is (its own frame, facing +x, curled up) at growth g: the hotspots use the same points */
export function fetusPoint(name: FetusPart, g = 1): V3 {
  const k = FETUS_K(Math.min(1, Math.max(0, g)));
  const P: Record<FetusPart, V3> = { head: [0.075, 0.035, 0], body: [-0.012, 0, 0], legs: [0.0, -0.058, 0.03], tail: [-0.1, 0.012, 0], ears: [0.064, 0.082, 0.026] };
  return P[name].map((v) => v * k) as V3;
}

export function createCells(M: ModelKit) {
  const { THREE, COL, part, solid, ghost, group, ball, tube, cyl } = M;

  /** a sperm swimming along +x: head, midpiece, a wavy tail (phase shifts the wave) */
  const sperm = (o: { s?: number; phase?: number } = {}) => {
    const s = o.s ?? 1, ph = o.phase ?? 0, tail: V3[] = [];
    for (let k = 0; k <= 8; k++) tail.push([-0.03 * s - k * 0.018 * s, Math.sin(k * 0.9 + ph) * 0.008 * s * (k / 8 + 0.3), 0]);
    return solid([
      part(ball(0.014 * s, 1), COL.sperm, { s: [1.5, 1, 0.75] }, { amount: 0.4 }),
      part(ball(0.006 * s, 0), '#b9d3e8', { s: [2.2, 1, 1], p: [-0.022 * s, 0, 0] }),
      part(tube(tail, 0.002 * s, 3, 20), '#dbe9f4'),
    ], 'glow');
  };
  /** an egg cell: cytoplasm, nucleus and a clear outer coat; glow = it lights from inside */
  const eggCell = (o: { r?: number; glow?: boolean } = {}) => {
    const r = o.r ?? 0.12;
    return group(
      solid([part(ball(r, 2), COL.cell, {}, { amount: 0.35, shade: 0.25 }), part(ball(r * 0.28, 1), '#e8a6a0', { p: [r * 0.25, r * 0.3, r * 0.62] }, { amount: 0.3 })], o.glow ? 'bright' : 'glow'),
      ghost([part(ball(r * 1.18, 2), '#fbeee6', {}, { amount: 0.2 })], 0.22),
    );
  };
  /** a ball of cells after n divisions (1, 2, 4, 8, 16...), with a clear coat */
  const cellBall = (n: number, r = 0.1) => {
    const parts: any[] = [], R = M.K.rng(n * 7), cr = n === 1 ? r : r * (0.62 / Math.cbrt(n)) * 1.25;
    for (let i = 0; i < n; i++) {
      const p: V3 = n === 1 ? [0, 0, 0] : (() => { const u = R.range(-1, 1), a = R.range(0, 6.28), d = r - cr * 0.9; return [Math.sqrt(1 - u * u) * Math.cos(a) * d, u * d, Math.sqrt(1 - u * u) * Math.sin(a) * d] as V3; })();
      parts.push(part(ball(cr, 1), COL.cell, { p }, { seed: i, amount: 0.4, shade: 0.25 }));
    }
    return group(solid(parts, 'glow'), ghost([part(ball(r * 1.15, 2), '#fbeee6', {}, { amount: 0.2 })], 0.2));
  };
  /** the embryo: a curled body with a head, small limb buds (grow 0..1) */
  const embryo = (grow = 1) => {
    const pts: V3[] = [];
    for (let k = 0; k <= 8; k++) { const a = -0.4 + (k / 8) * 3.6; pts.push([Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0]); }
    const parts = [part(tube(pts, 0.03 * (0.6 + grow * 0.4), 7, 24), '#f2c3b6', {}, { amount: 0.4, shade: 0.3 }), part(ball(0.05 * (0.7 + grow * 0.3), 1), '#f2c3b6', { p: [pts[8][0] + 0.02, pts[8][1] - 0.01, 0] }, { amount: 0.4, shade: 0.3 })];
    if (grow > 0.5) for (const p of [pts[3], pts[6]]) parts.push(part(ball(0.016, 0), '#eab3a6', { s: [1.5, 0.8, 1], p: [p[0] * 0.75, p[1] * 0.75, 0.025] }));
    return solid(parts, 'glow');
  };
  /** the fetus (exp8 phase 6), curled up facing +x: a big head with its snout and closed eyes, ears, a round body, four
   *  folded legs and a small curled tail; grow 0..1 (day 30 to near birth): the legs, ears, snout and tail take shape */
  const fetus = (grow = 1) => {
    const g = Math.min(1, Math.max(0, grow)), k = FETUS_K(g), sk = '#f2bfae', dark = '#dc9a8c';
    const at = (name: FetusPart) => fetusPoint(name, g);
    const head = at('head'), body = at('body');
    const parts: any[] = [
      part(ball(0.066 * k, 1), sk, { s: [1.35, 1, 0.95], r: [0, 0, -0.35], p: body }, { jit: 0.004, seed: 3, amount: 0.4, shade: 0.3 }),
      part(ball(0.052 * k * (1.12 - 0.12 * g), 1), sk, { s: [1.05, 1, 0.95], p: head }, { jit: 0.003, seed: 5, amount: 0.4, shade: 0.3 }),
      // the snout points forward and down
      part(cyl(0.02 * k, 0.026 * k, (0.012 + 0.022 * g) * k, 8), dark, { r: [0, 0, -Math.PI / 2 - 0.55], p: [head[0] + 0.045 * k, head[1] - 0.022 * k, 0] }, { amount: 0.4 }),
      // the tail: a small curl at the back
      part(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = i * 0.7; return [body[0] - 0.088 * k - i * 0.002 * k, body[1] + 0.012 * k + Math.sin(a) * 0.008 * k * (0.5 + g), Math.cos(a) * 0.008 * k * (0.5 + g)]; }), 0.0035 * k, 4, 18), sk),
    ];
    for (const z of [-1, 1]) {
      // closed eyes, ears
      parts.push(part(ball(0.006 * k, 0), '#7a5a56', { s: [1.5, 0.5, 1], p: [head[0] + 0.026 * k, head[1] + 0.016 * k, z * 0.038 * k] }));
      const e = at('ears');
      parts.push(part(ball(0.02 * k * (0.5 + 0.5 * g), 0), dark, { s: [0.55, 1.2, 0.9], r: [z * 0.4, 0, 0.5], p: [e[0], e[1], z * Math.abs(e[2])] }, { amount: 0.4 }));
      // the legs: folded under the body (front legs forward, hind legs back)
      const l = (0.022 + 0.034 * g) * k, legs = at('legs');
      for (const [dx, tilt] of [[0.045, 0.9], [-0.05, -0.7]] as const) {
        parts.push(part(cyl(0.012 * k, 0.009 * k, l, 6), sk, { r: [0, 0, tilt], p: [legs[0] + dx * k, legs[1] + 0.008 * k, z * 0.03 * k] }, { seed: dx * 10 + z, amount: 0.4 }));
        if (g > 0.4) parts.push(part(ball(0.008 * k, 0), '#c98b7e', { p: [legs[0] + dx * k + Math.sin(tilt) * -l * 0.5, legs[1] + 0.008 * k - Math.cos(tilt) * l * 0.5, z * 0.03 * k] }));
      }
    }
    return solid(parts, 'glow');
  };
  /** the pink bubble that stands for the mother's body, with something inside */
  const bubble = (inner: any, r = 0.3) => group(inner, ghost([part(ball(r, 2), '#f4b6c2', {}, { amount: 0.25 })], 0.25));
  /** a soft purple backdrop (inside the body): a big card behind the scene, facing +z, its sides bent toward the viewer */
  const backdrop = (w = 4, h = 2.2) => {
    const g = new THREE.PlaneGeometry(w, h, 12, 4), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / (w / 2); pos.setZ(i, 0.35 * u * u * (w / 4)); }
    const m = solid([part(g, '#9e8cc4', { p: [0, h / 2, 0] }, { amount: 0.6 })], 'glow', { cast: false });
    // no shadows on it: the cells in front of it would throw dark smudges on the soft purple
    m.receiveShadow = false;
    return m;
  };
  return { sperm, eggCell, cellBall, embryo, fetus, bubble, backdrop };
}

export type Cells = ReturnType<typeof createCells>;
