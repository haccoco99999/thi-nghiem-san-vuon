// The butterfly and its life cycle (exp7): the adult (wings open or closed, wet when just out; the wings can be moved
// and grown by setWings), the egg cluster (laid one by one, darkening, then empty shells), the caterpillar (a fixed
// one along a path, its pale moulted skin, and one made of loose segments that a scene lays along any path), and the
// pupa (green, darkening, clear with the folded butterfly inside, see-through with the four forming parts, or empty).
import type { ModelKit, V3 } from './kit';

/** the four forming parts inside the pupa (exp7's 3D cut), in the pupa's own frame (it hangs down from the origin;
 *  the head end is at the bottom): spread apart, left and right in turn, so a 44 px button over each has room even
 *  on a phone held sideways (one after the next: 0.03 apart across; the two on one side: ≥ 0.03 apart down) */
export const PUPA_PARTS: Record<'wing' | 'eye' | 'leg' | 'proboscis', V3> = {
  wing: [-0.015, -0.04, 0.011],
  leg: [0.015, -0.062, 0.012],
  eye: [-0.015, -0.083, 0.009],
  proboscis: [0.015, -0.092, 0.005],
};
/** the pupa's length (it hangs from y = 0 down to -PUPA_LEN) */
export const PUPA_LEN = 0.11;

export function createButterfly(M: ModelKit) {
  const { THREE, K, COL, part, solid, ghost, group, ball, cyl, tube, poly } = M;

  /** wing outline points (x out from the body, y forward), fore = forewing */
  const wingPts = (fore: boolean): [number, number][] => fore
    ? [[0, 0.005], [0.04, 0.05], [0.1, 0.075], [0.125, 0.06], [0.115, 0.02], [0.08, -0.01], [0.02, -0.01]]
    : [[0, -0.005], [0.03, -0.01], [0.085, -0.025], [0.095, -0.06], [0.07, -0.095], [0.035, -0.09], [0.01, -0.05]];
  /** wing paint: the dark border, a pale band on the forewing, small pale spots in the border */
  const wingPaint = (fore: boolean, wc: string) => (c: any) => {
    const d = Math.hypot(c.x, c.y) / 0.11;
    if (d > 0.82) return (Math.round(c.x * 300) + Math.round(c.y * 300)) % 5 === 0 ? COL.paper : COL.wingDark;
    if (fore && d > 0.55 && d < 0.7) return COL.paper;
    return d < 0.18 ? COL.wingDark : wc;
  };
  /**
   * A butterfly: head, thorax, abdomen, 2 antennae with clubbed tips, 6 legs, 4 wings. Body along +y (forward) lying
   * in the XY plane, wings opened by `open` (0 = closed upright over the back, 1 = flat). size scales it. female: a
   * fuller abdomen. userData.wings holds the four hinges for setWings.
   */
  const butterfly = (o: { open?: number; size?: number; colour?: string; wet?: number; female?: boolean } = {}) => {
    const open = o.open ?? 0.8, wc = o.colour ?? COL.wing, wet = o.wet ?? 0;
    const body = [
      part(ball(0.009, 1), COL.ink, { p: [0, 0.035, 0] }),
      part(ball(0.012, 1), '#4a3a34', { s: [0.9, 1.6, 0.9], p: [0, 0.012, 0] }),
      part(ball(o.female ? 0.012 : 0.01, 1), '#5a463c', { s: [0.8, o.female ? 3.0 : 3.2, 0.8], p: [0, -0.03, 0] }),
    ];
    for (const s of [-1, 1]) {
      body.push(part(tube([[s * 0.003, 0.04, 0.004], [s * 0.012, 0.06, 0.01], [s * 0.02, 0.08, 0.012]], 0.0012, 3), COL.ink));
      body.push(part(ball(0.0035, 0), COL.ink, { s: [1, 1.6, 1], p: [s * 0.02, 0.081, 0.012] }));
      for (let k = 0; k < 3; k++) body.push(part(tube([[s * 0.005, 0.02 - k * 0.01, -0.006], [s * 0.018, 0.022 - k * 0.012, -0.012], [s * 0.024, 0.026 - k * 0.016, -0.026]], 0.0011, 3), COL.ink));
    }
    const g = group(solid(body));
    const grow = 1 - wet * 0.65, wings: any[] = [];
    for (const s of [-1, 1]) for (const fore of [true, false]) {
      const pts = wingPts(fore).map(([x, y]) => [x * s, y] as [number, number]);
      const w = M.mesh(M.merge([part(poly(pts), wingPaint(fore, wc), {}, { amount: 0.6 })]), M.mat('leaf'));
      // hinge along the body (y axis): rotate the wing up around y by (1 - open)
      const hinge = group(w);
      hinge.userData.side = s;
      wings.push(hinge);
      g.add(hinge);
    }
    g.userData.wings = wings;
    setWings(g, open, grow);
    g.scale.setScalar(o.size ?? 1);
    return g;
  };
  /** a butterfly's wings: open (0 = closed upright over the back, 1 = flat) and grown (a just-out butterfly's small wet
   *  wings are about 0.35) */
  const setWings = (b: any, open: number, grow = 1) => {
    for (const h of b.userData.wings ?? []) {
      h.rotation.y = -h.userData.side * (1 - open) * 1.45;
      h.scale.set(grow, grow, 1);
    }
  };
  /** egg places in the cluster (in a disc of radius 0.03 on y = 0) */
  const eggSpots = () => {
    const R = K.rng(31), out: V3[] = [];
    for (let i = 0; i < 14; i++) { const a = R.range(0, 6.28), d = Math.sqrt(R()) * 0.03; out.push([Math.cos(a) * d, 0, Math.sin(a) * d]); }
    return out;
  };
  /** a cluster of small eggs standing up from y = 0 (shells = empty and paler, open at the top; n: only the first n) */
  const eggs = (o: { dark?: number; shells?: boolean; n?: number } = {}) => {
    const parts: any[] = [];
    const col = o.shells ? '#f3efe0' : '#' + new THREE.Color('#e9e6b9').lerp(new THREE.Color('#6f6a4b'), o.dark ?? 0).getHexString();
    eggSpots().slice(0, o.n ?? 14).forEach((p, i) => {
      const egg = o.shells ? M.lathe([[0.001, 0], [0.005, 0.002], [0.0058, 0.006], [0.0048, 0.0095], [0.0035, 0.0108]], 6) : ball(0.0055, 0);
      parts.push(part(egg, col, o.shells ? { p } : { s: [1, 1.25, 1], p: [p[0], 0.0055, p[2]] }, { seed: i, amount: 0.4 }));
    });
    return solid(parts, o.shells ? 'solid' : 'glow');
  };
  /** a caterpillar along a path (local, list of points), length in segments; skin: the pale, flat old skin it leaves
   *  behind when it moults */
  const caterpillar = (path: V3[], o: { size?: number; skin?: boolean } = {}) => {
    const n = 11, size = o.size ?? 1, parts: any[] = [];
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = curve.getPointAt(t), r = 0.011 * size * (i === n - 1 ? 0.95 : 0.8 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.2)));
      if (o.skin) {
        parts.push(part(ball(r, 1), i % 2 ? '#e8e2c4' : '#ddd6b4', { s: [1, 0.45, 1], p: [p.x, p.y + r * 0.4, p.z] }, { seed: i, jit: r * 0.15, amount: 0.6 }));
        continue;
      }
      parts.push(part(ball(r, 1), i === n - 1 ? '#5f7a3a' : i % 2 ? '#8fbf5a' : '#9fca6a', { p: [p.x, p.y + r * 0.8, p.z] }, { seed: i, amount: 0.5, shade: 0.3 }));
      if (i < n - 1) parts.push(part(ball(r * 0.35, 0), '#eef2c8', { p: [p.x, p.y + r * 1.6, p.z] }, { seed: i + 30 }));
      if (i > 0 && i < n - 1 && i % 2 === 0) for (const s of [-1, 1]) parts.push(part(ball(r * 0.3, 0), '#5f7a3a', { p: [p.x, p.y + r * 0.1, p.z + s * r * 0.8] }));
    }
    return solid(parts);
  };
  /**
   * A caterpillar to move: n segments, the tail first and the head last, each a mesh of radius 1 (a scene scales it
   * to the body's thickness and lays the segments along a path; each segment's +x points forward, +y up). The head
   * has two dark eyes and small jaws; the segments carry a pale back spot and, on every other one, a pair of legs.
   */
  const larva = (n = 11) => {
    const root = group(), segs: any[] = [];
    for (let i = 0; i < n; i++) {
      const head = i === n - 1, parts: any[] = [];
      parts.push(part(ball(1, 1), head ? '#5f7a3a' : i % 2 ? '#8fbf5a' : '#9fca6a', {}, { seed: i, amount: 0.5, shade: 0.3 }));
      if (head) {
        for (const s of [-1, 1]) parts.push(part(ball(0.22, 0), COL.ink, { p: [0.75, 0.3, s * 0.42] }));
        parts.push(part(ball(0.3, 0), '#3f5426', { s: [0.8, 0.6, 1.4], p: [0.85, -0.45, 0] }));
      } else {
        parts.push(part(ball(0.36, 0), '#eef2c8', { p: [0, 0.82, 0] }, { seed: i + 30 }));
        if (i % 2 === 0) for (const s of [-1, 1]) parts.push(part(ball(0.3, 0), '#5f7a3a', { p: [0.1, -0.78, s * 0.62] }));
      }
      const m = solid(parts);
      root.add(m);
      segs.push(m);
    }
    return { root, segs };
  };

  const PROFILE: [number, number][] = [[0.004, 0], [0.012, -0.012], [0.022, -0.04], [0.024, -0.065], [0.018, -0.09], [0.008, -0.105], [0.001, -PUPA_LEN]];
  /** the pupa's case */
  const shell = (col: string) => part(M.lathe(PROFILE, 8), col, {}, { jit: 0.0015, seed: 2, amount: 0.6, shade: 0.3 });
  const silk = () => part(cyl(0.003, 0.006, 0.012, 5), '#f2ecd8', { p: [0, 0.004, 0] });
  /** the gold dots of the case (as on a monarch's pupa): a ring near the top, a few lower down */
  const goldDots = () => {
    const out: any[] = [];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; out.push(part(ball(0.0024, 0), '#e8c35a', { p: [Math.cos(a) * 0.0185, -0.03, Math.sin(a) * 0.0185] })); }
    for (const [x, y, z] of [[0.012, -0.08, 0.015], [-0.012, -0.08, 0.015], [0.0, -0.095, 0.009]] as V3[]) out.push(part(ball(0.0018, 0), '#e8c35a', { p: [x, y, z] }));
    return out;
  };
  /** one of the four forming parts inside the pupa, in place (lit: glowing, once clicked) */
  const pupaPart = (name: keyof typeof PUPA_PARTS) => {
    const p = PUPA_PARTS[name], parts: any[] = [];
    if (name === 'wing') {
      // a folded wing pad on each side, from the thorax down along the body
      const pad: [number, number][] = [[0.002, 0.012], [0.016, -0.002], [0.014, -0.03], [0.004, -0.04], [0.0, -0.014]];
      for (const s of [-1, 1]) parts.push(part(poly(pad.map(([x, y]) => [x * s, y] as [number, number]), 0.002), '#b8703e', { p: [0, p[1] + 0.012, p[2] - 0.004] }, { amount: 0.5 }));
    } else if (name === 'eye') {
      for (const s of [-1, 1]) parts.push(part(ball(0.0052, 1), '#3a2c2a', { p: [s * 0.007, p[1], p[2] - 0.002] }));
    } else if (name === 'leg') {
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) parts.push(part(tube([[s * 0.002, p[1] + 0.012 - k * 0.006, p[2] - 0.004], [s * 0.007, p[1] - k * 0.006, p[2]], [s * 0.004, p[1] - 0.012 - k * 0.005, p[2] - 0.002]], 0.0011, 3), '#5a463c'));
    } else {
      // the proboscis: two halves coiled into a spring
      const pts: V3[] = [];
      for (let k = 0; k <= 12; k++) { const a = k * 0.9; pts.push([p[0] * 0.4 + Math.cos(a) * 0.003 * (1 - k / 16), p[1] + 0.014 - k * 0.0022, p[2] + Math.sin(a) * 0.003]); }
      parts.push(part(tube(pts, 0.001, 3, 30), COL.ochre));
    }
    return parts;
  };
  /** a pupa (chrysalis) hanging from a silk pad at the origin. see: about 70% see-through with the forming parts inside
   *  (the scene can show its own glowing copies of them instead: parts = false); dark: darkening before the end;
   *  adult: clear, the folded butterfly showing through; empty: the pale case left behind */
  const pupa = (o: { see?: boolean; dark?: number; empty?: boolean; adult?: boolean; parts?: boolean } = {}) => {
    const col = o.empty ? '#e9e1c4' : '#' + new THREE.Color('#9cc46a').lerp(new THREE.Color('#4a3a30'), o.dark ?? 0).getHexString();
    if (o.adult) {
      const inside = [
        part(ball(0.008, 1), '#2e2624', { s: [1, 6, 1], p: [0, -0.06, 0] }),
        ...[-1, 1].map((s) => part(poly(([[0, 0.0], [0.02, -0.01], [0.022, -0.045], [0.008, -0.07], [0, -0.06]] as [number, number][]).map(([x, y]) => [x * s, y] as [number, number]), 0.001), (c: any) => (Math.abs(c.x) > 0.016 || c.y < -0.062 ? COL.ink : COL.wing), { p: [0, -0.018, 0.006] }, { amount: 0.4 })),
      ];
      return group(ghost([shell('#c9d9b0')], 0.28), solid([silk()]), solid(inside));
    }
    if (o.see) {
      const inside = o.parts === false ? [] : [...pupaPart('wing'), ...pupaPart('eye'), ...pupaPart('leg'), ...pupaPart('proboscis')];
      return group(ghost([shell(col)], 0.3), solid([silk(), part(ball(0.009, 1), '#6f8a4a', { s: [1, 5, 0.9], p: [0, -0.058, -0.004] })]), inside.length ? solid(inside) : null);
    }
    if (o.empty) {
      // the case split open along its front, its lower end gone
      const prof = PROFILE.slice(0, 6);
      return group(solid([part(M.lathe(prof, 8, 0.5, Math.PI * 2 - 1.0), col, {}, { jit: 0.0012, seed: 3, amount: 0.6, shade: 0.3 }), silk()], 'leaf'));
    }
    return group(solid([shell(col), silk(), ...goldDots()]));
  };

  return { wingPts, butterfly, setWings, eggSpots, eggs, caterpillar, larva, pupaPart, pupa };
}

export type Butterfly = ReturnType<typeof createButterfly>;
