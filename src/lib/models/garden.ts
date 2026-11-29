// The butterfly garden corner (exp7): a bed of soil and grass, the host plant with its big leaf (which can show bites
// cut from its front edge, one after another), the perch branch and the pink flower. Built on the plant helpers of
// plants.ts. The pure helpers at the top give points on the big leaf and on the perch, so a scene can lay eggs under
// the leaf, walk a caterpillar over it or land a butterfly on the branch without measuring the meshes.
import type { ModelKit, V3 } from './kit';
import type { Plants } from './plants';

/** the host plant's stem (stemPath(0.55, 0, -0.02) of plants.ts) and where its big leaf grows from */
const STEM = { h: 0.55, lean: -0.02, leafAt: 0.6 };
/** the big leaf: its size and shape (leafGeo's parameters), held flat and pointing -x from the stem */
export const BIG_LEAF = { len: 0.36, wid: 0.24, fold: 0.12, droop: 0.12, tip: 0.75, tilt: 0.05 };
/** where along the big leaf (0: the stalk, 1: the tip) the bites are cut from its front edge, in the order they come */
export const BITES_U = [0.38, 0.46, 0.54, 0.62, 0.7, 0.3];
const BITE_R = 0.045, BITE_DEPTH = 0.5;

/** a point of the host plant's stem, t from 0 (the ground) to 1 (the top), in the plant's frame */
export function stemPoint(t: number): V3 {
  return [STEM.lean * t * STEM.h + Math.sin(t * 5) * 0.004, STEM.h * t, Math.cos(t * 4) * 0.003];
}
/** the big leaf's half width at u (0: the stalk, 1: the tip), before any bites */
const halfWidth = (u: number) => (BIG_LEAF.wid / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, u)), BIG_LEAF.tip))), 0.9);
/** how much of the front half is left at u after `bites` bites (1: whole) */
function biteLeft(u: number, bites: number) {
  let k = 1;
  for (let i = 0; i < Math.min(bites, BITES_U.length); i++) {
    const d = (u - BITES_U[i]) / BITE_R;
    if (Math.abs(d) < 1) k = Math.min(k, 1 - BITE_DEPTH * Math.sqrt(1 - d * d));
  }
  return k;
}
/** the leaf's own frame (the midrib along +x, the front edge at -z) → the plant's frame: turned to point -x, tilted
 *  down at the tip, its stalk on the stem */
function leafToPlant(p: V3): V3 {
  const a = BIG_LEAF.tilt, c = Math.cos(a), s = Math.sin(a), b = stemPoint(STEM.leafAt);
  const x = -p[0], y = p[1], z = -p[2];
  return [x * c - y * s + b[0] - 0.02, x * s + y * c + b[1], z + b[2]];
}
/** a point on the big leaf's upper surface, in the plant's frame: u from 0 (the stalk) to 1 (the tip), v from -1
 *  (the back edge) to 1 (the front edge, toward the default camera); lift: that far above the surface */
export function bigLeafPoint(u: number, v: number, lift = 0): V3 {
  const L = BIG_LEAF.len, w = halfWidth(u) * Math.abs(v);
  const y = -BIG_LEAF.droop * u * u * L - BIG_LEAF.fold * w;
  const p = leafToPlant([u * L, y, -Math.sign(v) * w]);
  return [p[0], p[1] + lift, p[2]];
}
/** the front edge of the big leaf at u, after `bites` bites (in the plant's frame) */
export function bigLeafEdge(u: number, bites = 0, lift = 0): V3 {
  return bigLeafPoint(u, biteLeft(u, bites), lift);
}
/** the perch's bar (perch(w, h)): the points its tube passes through, in the perch's frame */
export const perchBar = (w = 0.7, h = 0.5): V3[] => [[-w / 2 - 0.05, h, 0], [-w / 4, h + 0.015, 0.01], [w / 4, h - 0.01, 0], [w / 2 + 0.06, h + 0.01, 0.005]];
/** the bar's thickness (radius) */
export const PERCH_R = 0.014;
/** the bar's centre line at x (the perch's frame), for something sitting on it or hanging under it */
export function perchAt(x: number, w = 0.7, h = 0.5): V3 {
  const pts = perchBar(w, h);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (x <= b[0] || i === pts.length - 1) {
      const k = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
      return [x, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
  }
  return pts[pts.length - 1];
}

export function createGarden(M: ModelKit, P: Plants) {
  const { K, COL, part, solid, ball, box, cone, tube, tris, leafGeo } = M;
  const { stemPath, along, leafAt } = P;

  /** a low tray of soil and grass tufts that holds the garden corner */
  const gardenBed = (w = 1.9, d = 1.0) => {
    const parts: any[] = [part(box(w, 0.08, d), COL.trunk, { p: [0, 0.04, 0] }, { amount: 0.6 }), part(box(w - 0.06, 0.012, d - 0.06), COL.soil, { p: [0, 0.082, 0] }, { amount: 1.2 })];
    const R = K.rng(17);
    for (let i = 0; i < 16; i++) {
      const x = R.range(-w / 2 + 0.08, w / 2 - 0.08), z = R.range(-d / 2 + 0.08, d / 2 - 0.08), c = R.chance(0.5) ? COL.grass : COL.meadow;
      for (let k = 0; k < 3; k++) { const hh = R.range(0.025, 0.06); parts.push(part(cone(R.range(0.006, 0.01), hh, 3), c, { r: [R.range(-0.35, 0.35), R.range(0, 3), R.range(-0.35, 0.35)], p: [x + R.range(-0.02, 0.02), 0.088 + hh / 2, z + R.range(-0.02, 0.02)] }, { seed: i * 3 + k })); }
    }
    return solid(parts);
  };
  /** the big leaf's geometry in the plant's frame, with `bites` bites cut from its front edge (round notches) */
  const bigLeafGeo = (bites: number) => {
    const n = 48, list: V3[][] = [];
    const row = (k: number) => {
      const u = k / n;
      return { m: bigLeafPoint(u, 0), f: bigLeafPoint(u, biteLeft(u, bites)), b: bigLeafPoint(u, -1) };
    };
    for (let k = 0; k < n; k++) {
      const a = row(k), c = row(k + 1);
      // the same winding as leafGeo's, the front edge being its turned -z side
      list.push([a.m, a.b, c.b], [a.m, c.b, c.m], [a.m, c.f, a.f], [a.m, c.m, c.f]);
    }
    return tris(list);
  };
  const bigLeafPart = (bites: number) => part(bigLeafGeo(bites), COL.leaf, {}, { seed: 99, shade: 0.4 });
  /** the big leaf alone (in the plant's frame), with bites: a scene shows one after another as they are eaten */
  const bigLeaf = (bites = 0) => solid([bigLeafPart(bites)], 'leaf');
  /** the host plant: a stem with leaves and one big leaf held flat (eggs go under it; the caterpillar eats its edge).
   *  bites: how many bites are cut from the big leaf's front edge; leaf: false leaves the big leaf out (bigLeaf). */
  const hostPlant = (o: { bites?: number; leaf?: boolean } = {}) => {
    const pts = stemPath(STEM.h, 0, STEM.lean), parts: any[] = [part(tube(pts, 0.012, 6), COL.forest)];
    for (let i = 0; i < 5; i++) parts.push(...leafAt(along(pts, 0.25 + i * 0.15), i * 2.3 + 1, 0.4, leafGeo(0.13, 0.08, { fold: 0.25, droop: 0.25 }), COL.leaf, i, 0.03));
    // the big leaf's stalk
    const b = stemPoint(STEM.leafAt);
    parts.push(part(tube([b, [b[0] - 0.012, b[1] + 0.002, b[2]], [b[0] - 0.024, b[1], b[2]]], 0.004, 4), COL.forest));
    if (o.leaf !== false) parts.push(bigLeafPart(o.bites ?? 0));
    return solid(parts, 'leaf');
  };
  /** a dry perch branch on two forked supports, the bar along x at height h */
  const perch = (w = 0.7, h = 0.5) => {
    const parts: any[] = [];
    for (const x of [-w / 2, w / 2]) parts.push(part(tube([[x, 0, 0], [x + 0.01, h * 0.5, 0.005], [x, h, 0]], 0.012, 5), COL.trunk));
    parts.push(part(tube(perchBar(w, h), PERCH_R, 6), '#8a6a56'));
    parts.push(part(tube([[w / 4, h - 0.01, 0], [w / 4 + 0.06, h + 0.08, 0.02], [w / 4 + 0.08, h + 0.12, 0.03]], 0.006, 4), '#8a6a56'));
    return solid(parts);
  };
  /** a pink flower on a stem (nectar for the new butterfly) */
  const pinkFlower = (h = 0.4) => {
    const pts = stemPath(h, 0, 0.01), top = along(pts, 1), parts: any[] = [part(tube(pts, 0.007, 5), COL.forest)];
    for (let i = 0; i < 2; i++) parts.push(...leafAt(along(pts, 0.35 + i * 0.2), i * 3, 0.4, leafGeo(0.08, 0.035, { fold: 0.25, droop: 0.2 }), COL.leaf, i));
    for (let i = 0; i < 6; i++) parts.push(part(leafGeo(0.06, 0.035, { fold: 0.1, droop: 0.15, tip: 0.5 }), COL.pinkFlower, { r: [0, (i / 6) * 6.28, 0.25], p: top }, { seed: i, shade: 0.3 }));
    parts.push(part(ball(0.016, 1), COL.ochre, { s: [1, 0.6, 1], p: [top[0], top[1] + 0.01, top[2]] }));
    return solid(parts, 'leaf');
  };
  /** a small fresh leaf lying flat (the caterpillar's food), pointing +x */
  const freshLeaf = () => solid([part(leafGeo(0.1, 0.06, { fold: 0.15, droop: 0.05, seg: 6 }), '#8cc45a', {}, { seed: 5, shade: 0.3 })], 'leaf');

  return { gardenBed, hostPlant, bigLeaf, perch, pinkFlower, freshLeaf };
}

export type Garden = ReturnType<typeof createGarden>;
