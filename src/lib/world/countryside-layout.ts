// The Vietnamese countryside (đồng quê) around the lab: where everything stands. The lab's yard and the hamlet behind
// it sit on raised village land: a lotus pond in the middle with a washing jetty, earth paths, vegetable beds, three
// houses, one of each region of Viet Nam (HOUSES), the village's communal house and its pagoda (SHRINES: đình, chùa),
// a well under a banyan, a kapok tree in flower, haystacks, and round the hamlet a living hedge of bamboo, areca and
// coconut palms, banana and fruit trees. A river runs round the foot of the village's bank (sông quanh làng), a
// landing and a boat below the southern house. Beyond it, on the plain, ripe rice paddies split by low dikes and
// grassy verges stretch into the haze, crossed by a raised earth road (a causeway over the river), with harvested
// plots, a flooded plot with egrets, a water buffalo wading in the river and a scarecrow in a conical hat.
// Pure math (no three.js), so the rules that keep every experiment clear (nothing on its spot or flag, nothing tall
// in front of its cameras, no shadow on its table) are tested in node (tests/unit/countryside.test.ts).
// countryside.ts builds the meshes from this layout.

export type V2 = [number, number];
export type Spot = { n: number; x: number; z: number; yaw: number };

/** the sun of garden.ts (the direction toward it) */
export const SUN_DIR: [number, number, number] = [-0.78, 0.4, 0.3];
/** where the shadow of a point 1 unit high falls, from its foot */
export const SHADOW: V2 = [-SUN_DIR[0] / SUN_DIR[1], -SUN_DIR[2] / SUN_DIR[1]];
/** heights: the plain under the paddies (the village land is at 0), the water of the pond, the pond's bed, the
 *  water of the river */
export const LEVEL = { plain: -0.45, water: -0.16, pondBed: -0.62, river: -0.52 } as const;
/** the river round the village: the band it is cut into (distances outside the foot of the village's bank, see
 *  footDistance), the bed's depth below the plain; the paddies keep `clear` beyond the band */
export const RIVER = { from: -0.25, bed0: 0.35, bed1: 1.85, to: 2.45, depth: 0.3, clear: 0.35 } as const;
/** the rice: its top above the plain, the dip between two rows, the dikes' top above the plain */
export const RICE = { top: 0.34, furrow: 0.07, dike: 0.1, inset: 0.1 } as const;
/**
 * The rules that keep every experiment clear. clear: the room kept round a lab spot (its table, its flag and the
 * experiment's things) for anything taller than `low`, lowClear for low things; things taller than `low` also keep
 * out of the view in front of the table (its cameras look from there) and their shadow misses the table by `shadowGap`.
 */
export const RULES = { clear: 3.4, lowClear: 2.8, low: 0.45, tableR: 1.5, shadowGap: 0.7, poleGap: 0.4 } as const;

export type PlotKind = 'ripe' | 'green' | 'cut' | 'water';
/** one paddy: a w x d rectangle (x0, z0 its corner, turned by rot), the rice rows along w or along d */
export type Plot = { x0: number; z0: number; w: number; d: number; rot: number; kind: PlotKind; fine: boolean; rowsAlongW: boolean; seed: number };
export type HouseKind = 'houseNorth' | 'houseCentral' | 'houseSouth';
/** the village's communal house (đình làng) and its pagoda (chùa) */
export type ShrineKind = 'dinh' | 'chua';
export type BuildingKind = HouseKind | ShrineKind;
export type PropKind =
  | BuildingKind | 'banyan' | 'kapok' | 'bamboo' | 'banana' | 'areca' | 'coconut' | 'fruit' | 'haystack' | 'bed' | 'well' | 'jetty'
  | 'rock' | 'nipa' | 'boat' | 'buffalo' | 'egret' | 'egretFly' | 'scarecrow';
/** one thing in the countryside: y is where it stands (or flies); h its height, r its footprint (what props keep
 *  apart by) and reach how far it reaches out from its foot (see PROP_SIZE), all scaled by s; edge: one of the
 *  village's edge (its hedge of trees) */
export type Prop = { kind: PropKind; x: number; z: number; y: number; rot: number; s: number; h: number; r: number; reach: number; v: number; edge?: boolean };
/** the things that stand in water: in the river, the pond or a flooded plot */
export const AQUATIC: ReadonlySet<PropKind> = new Set<PropKind>(['nipa', 'boat', 'jetty', 'buffalo', 'egret', 'egretFly']);
export type Path = { pts: V2[]; w: number };

/** The size of every kind of prop at scale 1, standing at the origin: h its height; r its footprint, what props keep
 *  apart by (a hedge's clumps may mingle their leaves); reach (r if not given) how far any part of it reaches out from
 *  its foot, a crown, a leaning trunk, the eaves and the gate of a house: what the experiments' rules keep clear
 *  (blocked). countryside.ts builds every prop inside these (tests/unit/countryside.test.ts measures them). */
export const PROP_SIZE: Record<PropKind, { h: number; r: number; reach?: number }> = {
  houseNorth: { h: 1.9, r: 2.4, reach: 3.4 }, houseCentral: { h: 2.3, r: 2.5, reach: 3.6 }, houseSouth: { h: 1.85, r: 2.0, reach: 2.25 },
  dinh: { h: 2.75, r: 2.7, reach: 4.45 }, chua: { h: 2.95, r: 2.4, reach: 3.65 },
  banyan: { h: 4.65, r: 2.8, reach: 2.95 }, kapok: { h: 4.2, r: 1.4 }, bamboo: { h: 4.1, r: 1.3, reach: 1.85 }, banana: { h: 1.6, r: 1.0, reach: 1.25 },
  areca: { h: 4.2, r: 0.8, reach: 1.5 }, coconut: { h: 4.2, r: 1.4, reach: 2.6 }, fruit: { h: 1.9, r: 0.8 }, haystack: { h: 1.4, r: 0.6, reach: 0.62 },
  bed: { h: 0.33, r: 0.78 }, well: { h: 0.42, r: 0.45 }, jetty: { h: 0.16, r: 0.8, reach: 0.95 }, rock: { h: 0.45, r: 0.55, reach: 0.66 },
  nipa: { h: 1.2, r: 0.8, reach: 1.2 }, boat: { h: 0.15, r: 0.6 },
  buffalo: { h: 1.55, r: 0.75, reach: 1.0 }, egret: { h: 0.63, r: 0.22, reach: 0.3 }, egretFly: { h: 0.25, r: 0.45, reach: 0.48 }, scarecrow: { h: 1.3, r: 0.4 },
};

// ---------------------------------------------------------------------------------------------- small math
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x: number, z: number, s: number) => { const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453123; return h - Math.floor(h); };
function vnoise(x: number, z: number, s: number) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
/** fractal value noise, about -0.9..0.9 */
export const fbm = (x: number, z: number, s: number, oct = 3) => {
  let t = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, z * f, s + i * 13); a *= 0.5; f *= 2; }
  return t;
};
/** a seeded random source (mulberry32) */
export function rng(seed: number) {
  let a = seed >>> 0 || 1;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(r, {
    range: (lo: number, hi: number) => lo + (hi - lo) * r(),
    int: (lo: number, hi: number) => Math.floor(lo + (hi - lo + 1) * r()),
    chance: (p: number) => r() < p,
  });
}
/** distance from p to the segment a-b */
export function segDist(p: V2, a: V2, b: V2) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 ? clamp01(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2) : 0;
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}
const lineDist = (p: V2, pts: V2[]) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(p, pts[i - 1], pts[i])); return d; };
/** where the flag of spot s stands (garden.ts: 2 units left of odd tables, right of even ones) */
export const polePos = (s: Spot): V2 => [s.x + (s.n % 2 ? -2.0 : 2.0), s.z];

/** how many sectors each ring of clusters has: the yard (r < 13), the bank and the hamlet (r < 26), the far fields */
export const CLUSTER_SECTORS = [4, 8, 6] as const;
/** coarser clusters, for low wide things with few triangles (the paddies) */
export const COARSE_SECTORS = [2, 4, 3] as const;
/**
 * Which merged mesh a thing at (x, z) goes into: a ring round the middle, then a sector of it. A merged mesh is culled
 * as a whole, so a close shot of one table draws only the clusters it looks at, and a shadow map only the casters in
 * its reach, while the whole-garden shot stays a few dozen draws.
 */
export function clusterOf(x: number, z: number, sectors: readonly number[] = CLUSTER_SECTORS): number {
  const r = Math.hypot(x, z), ring = r < 13 ? 0 : r < 26 ? 1 : 2, n = sectors[ring];
  return ring * 16 + (Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * n) % n);
}
export const ringOf = (cluster: number) => cluster >> 4;

// ---------------------------------------------------------------------------------------------- the land
/** the pond in the middle of the yard: its centre and its (wavy) radius at angle a */
export const POND = { c: [0.2, 0.4] as V2, R: (a: number) => 2.8 + 0.28 * Math.sin(3 * a + 1) + 0.16 * Math.sin(5 * a + 2.2) };
const RING_R = 4.75;
/** how far (x, z) is inside the pond's shore (negative: outside) */
export const pondDepth = (x: number, z: number) => POND.R(Math.atan2(z - POND.c[1], x - POND.c[0])) - Math.hypot(x - POND.c[0], z - POND.c[1]);

/** The village land is three shapes: the round yard of the lab (CORE, round the pond, its rim wavy), the hamlet behind
 *  it (north) and its wing to the east (ellipses: centre, radii, and where the bank starts as a share of the radius).
 *  The foot of the bank is at r = CORE.foot and at the ellipses' rims. */
const CORE = { top: 11.6, foot: 13.0, wave: (a: number) => 0.35 * Math.sin(3 * a + 0.7) + 0.2 * Math.sin(7 * a) };
const ELLIPSES = [
  { cx: 5, cz: -15.5, rx: 18, rz: 9.5, top: 0.86 },
  { cx: 17.5, cz: -3, rx: 7.5, rz: 10.5, top: 0.82 },
] as const;
const coreR = (x: number, z: number) => Math.hypot(x - POND.c[0], z - POND.c[1]) + CORE.wave(Math.atan2(z - POND.c[1], x - POND.c[0]));

/** How much (x, z) is raised village land, 0 on the plain to 1. The bank between land and plain is 1 to 2.5 units
 *  wide. */
export function village(x: number, z: number) {
  let v = 1 - smooth(CORE.top, CORE.foot, coreR(x, z));
  for (const e of ELLIPSES) v = Math.max(v, 1 - smooth(e.top, 1, Math.hypot((x - e.cx) / e.rx, (z - e.cz) / e.rz)));
  return v;
}
/** a point d units outside the foot of the east wing's bank (negative: up the bank) at angle t of its ellipse, and the
 *  bank's outward normal there */
export function eastBank(t: number, d: number): { p: V2; n: V2 } {
  const e = ELLIPSES[1], gx = Math.cos(t) / e.rx, gz = Math.sin(t) / e.rz, g = Math.hypot(gx, gz), n: V2 = [gx / g, gz / g];
  return { p: [e.cx + e.rx * Math.cos(t) + n[0] * d, e.cz + e.rz * Math.sin(t) + n[1] * d], n };
}
/** where the southern house's landing is, on the east wing's ellipse */
const LANDING_T = 1.32;

/** About how far (x, z) lies outside the foot of the village's bank, in units (negative: on the bank or the land):
 *  the least over the three shapes, an ellipse's measured along its gradient. */
export function footDistance(x: number, z: number) {
  let d = coreR(x, z) - CORE.foot;
  for (const e of ELLIPSES) {
    const dx = (x - e.cx) / e.rx, dz = (z - e.cz) / e.rz, q = Math.hypot(dx, dz);
    d = Math.min(d, (q - 1) / (Math.hypot(dx / e.rx, dz / e.rz) / Math.max(q, 1e-6)));
  }
  return d;
}
/** how deep the river's channel is cut below the plain at (x, z): a flat bed with sloping banks */
export function riverCut(x: number, z: number) {
  const d = footDistance(x, z);
  if (d <= RIVER.from || d >= RIVER.to) return 0;
  return RIVER.depth * smooth(RIVER.from, RIVER.bed0, d) * (1 - smooth(RIVER.bed1, RIVER.to, d));
}

/** What grows along the village's edge, by how far east it stands: by the northern house (x < 0), by the central one
 *  (x < 11) and in the east wing by the southern one; with weights */
const EDGE_TREES: { upTo: number; trees: [PropKind, number][] }[] = [
  { upTo: 0, trees: [['bamboo', 6], ['areca', 2], ['banana', 2]] },
  { upTo: 11, trees: [['bamboo', 5], ['fruit', 2], ['areca', 2], ['banana', 1]] },
  { upTo: Infinity, trees: [['coconut', 5], ['banana', 2], ['bamboo', 2], ['areca', 1]] },
];

/** the earth road that comes in over the paddies from the south, between the tables of experiments 2 and 3 */
export const ROAD: V2[] = [[0.15, 5.1], [-0.6, 6.7], [-1.0, 8.8], [-1.6, 11.5], [-2.4, 15], [-3.1, 20], [-3.6, 28], [-3.9, 38], [-4.1, 50], [-4.2, 70]];
export const ROAD_W = 0.48;

/** a building's yard, in the building's own frame (x across it, z toward its front): the building, its eaves and the
 *  yard before it; nothing else stands there, and the ground there is flat */
export type Yard = { x: number; back: number; front: number };
export type Building = { kind: BuildingKind; x: number; z: number; rot: number; yard: Yard };
const HOUSE_YARD: Yard = { x: 1.95, back: -1.5, front: 3.15 };
/** The three houses, one of each region of Viet Nam, as country people build them there (countryside.ts draws them):
 *  the northern nhà ba gian hai chái at the hamlet's west end, the central nhà rường in its middle, the southern nhà lá
 *  on posts in the east wing above the river. rot: the yaw of their front (their +z); all face south, toward the lab,
 *  as houses there are built to. */
export const HOUSES: readonly Building[] = [
  { kind: 'houseNorth', x: -5.6, z: -15.6, rot: 0.05, yard: HOUSE_YARD },
  { kind: 'houseCentral', x: 5.6, z: -18.0, rot: -0.12, yard: HOUSE_YARD },
  { kind: 'houseSouth', x: 18.4, z: 1.2, rot: 0.08, yard: HOUSE_YARD },
];
/** The village's communal house (đình làng), its brick yard and gate (nghi môn) before it, east of the central house;
 *  and its pagoda (chùa) below it in the east wing, behind its gate (tam quan). Both face the lab and its pond. */
export const SHRINES: readonly Building[] = [
  { kind: 'dinh', x: 12.6, z: -15.2, rot: -0.3, yard: { x: 2.7, back: -2.2, front: 3.9 } },
  { kind: 'chua', x: 16.4, z: -7.2, rot: -0.35, yard: { x: 2.45, back: -1.8, front: 3.15 } },
];
export const BUILDINGS: readonly Building[] = [...HOUSES, ...SHRINES];
type House = Building;
/** (x, z) in house h's own frame */
const toHouse = (h: House, x: number, z: number): V2 => {
  const dx = x - h.x, dz = z - h.z, c = Math.cos(h.rot), s = Math.sin(h.rot);
  return [dx * c - dz * s, dx * s + dz * c];
};
const fromHouse = (h: House, lx: number, lz: number): V2 => {
  const c = Math.cos(h.rot), s = Math.sin(h.rot);
  return [h.x + lx * c + lz * s, h.z - lx * s + lz * c];
};
/** how far (x, z) lies outside house h's yard (0: inside it) */
export function yardDist(h: House, x: number, z: number) {
  const [lx, lz] = toHouse(h, x, z), y = h.yard;
  return Math.hypot(Math.max(0, Math.abs(lx) - y.x), Math.max(0, y.back - lz, lz - y.front));
}

function makePaths(spots: Spot[]): Path[] {
  const [cx, cz] = POND.c, ring: V2[] = [];
  for (let i = 0; i <= 36; i++) { const a = (i / 36) * Math.PI * 2; ring.push([cx + Math.cos(a) * RING_R, cz + Math.sin(a) * RING_R]); }
  const out: Path[] = [{ pts: ring, w: 0.42 }, { pts: ROAD, w: ROAD_W }];
  // a short spur from the ring to every table
  for (const s of spots) {
    const dx = s.x - cx, dz = s.z - cz, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
    out.push({ pts: [[cx + ux * RING_R, cz + uz * RING_R], [cx + ux * (d - 1.3), cz + uz * (d - 1.3)]], w: 0.36 });
  }
  // to the hamlet between the tables of experiments 6 and 7, then to the gates of the northern and the central house;
  // to the southern house in the east wing between 4 and 8, and from its yard down to its landing on the river
  out.push({ pts: [[0.2, cz - RING_R], [0.2, -6.4], [0.4, -9], [0.9, -11.6], [1.6, -13.4]], w: 0.4 });
  out.push({ pts: [[1.6, -13.4], [-1.0, -12.7], [-3.2, -12.2], [-5.45, -12.15]], w: 0.36 });
  out.push({ pts: [[1.6, -13.4], [3.6, -14.1], [5.2, -14.6]], w: 0.36 });
  // on from the central house's gate to the đình's gate, down to the pagoda's gate and to the lane of the southern house
  const [dinh, chua] = SHRINES, dinhGate = fromHouse(dinh, 0, dinh.yard.front + 0.3), chuaGate = fromHouse(chua, 0, chua.yard.front + 0.3);
  out.push({ pts: [[5.2, -14.6], [7.4, -13.2], [9.4, -11.9], dinhGate], w: 0.34 });
  out.push({ pts: [dinhGate, [12.6, -8.6], [13.9, -5.8], chuaGate, [14.5, -1.2], [14.0, 2.05]], w: 0.32 });
  out.push({ pts: [[cx + RING_R, cz], [7.3, 0.6], [10.2, 0.6], [13.4, 1.8], [15.6, 3.2], [16.7, 3.9]], w: 0.38 });
  out.push({ pts: [fromHouse(HOUSES[2], 0.6, 3.0), eastBank(LANDING_T, -0.55).p], w: 0.28 });
  // the jetty's path from the ring down to the north shore
  out.push({ pts: [[0.2, cz - RING_R], [0.2, cz - POND.R(-Math.PI / 2) - 0.2]], w: 0.3 });
  return out;
}

export type Layout = ReturnType<typeof makeLayout>;
const memo = new WeakMap<Spot[], Layout>();
/** the countryside around these lab spots (built once per list) */
export function countryside(spots: Spot[]): Layout {
  let L = memo.get(spots);
  if (!L) { L = makeLayout(spots); memo.set(spots, L); }
  return L;
}

function makeLayout(spots: Spot[]) {
  const paths = makePaths(spots);
  /** how far (x, z) is from the nearest path's edge (negative: on it) */
  const pathDist = (x: number, z: number) => { let d = Infinity; for (const p of paths) d = Math.min(d, lineDist([x, z], p.pts) - p.w); return d; };

  /** 1 where the ground must be flat: round every table (as the garden always was), every flag's foot, every house
   *  and its yard */
  const flat = (x: number, z: number) => {
    let f = 0;
    for (const s of spots) {
      f = Math.max(f, 1 - smooth(1.8, 2.8, Math.hypot(x - s.x, z - s.z)));
      const p = polePos(s); f = Math.max(f, 1 - smooth(0.5, 1.2, Math.hypot(x - p[0], z - p[1])));
    }
    for (const h of BUILDINGS) f = Math.max(f, 1 - smooth(0.25, 1.2, yardDist(h, x, z)));
    return f;
  };
  /** the ground's height: 0 on the village land (with a gentle rise and fall away from the flat places), the plain
   *  below it with the river's channel cut into it at the bank's foot, and the pond's basin, whose bank meets the
   *  water at the pond's rim R(a) */
  const height = (x: number, z: number) => {
    const v = village(x, z);
    const y = LEVEL.plain * (1 - v) + v * v * (fbm(x * 0.16, z * 0.16, 3) * 0.22 + 0.05) * (1 - flat(x, z)) - riverCut(x, z);
    const p = 1 - smooth(-0.7, 0.35, -pondDepth(x, z));
    return y * (1 - p) + LEVEL.pondBed * p;
  };
  /** the level of the water at (x, z) if the pond or the river is there (it may lie below the ground: a bank), else
   *  null */
  const waterAt = (x: number, z: number): number | null => (pondDepth(x, z) > -0.9 ? LEVEL.water : riverCut(x, z) > 0 ? LEVEL.river : null);

  // -------------------------------------------------------------------------------------------- paddies
  // A patchwork on the plain: rows of plots on a grid turned a little, each plot a little different in size. Fine
  // plots (near the lab) get more rows and facets than the ones the haze will swallow.
  const plots: Plot[] = [];
  {
    const R = rng(5), rot = 0.12, c = Math.cos(rot), s = Math.sin(rot);
    const toW = (u: number, v: number): V2 => [u * c - v * s, u * s + v * c];
    const inField = (x: number, z: number) => Math.hypot(x, z - 3) < 31 || (Math.abs(x + 3) < 15 && z > 0 && z < 57);
    const onPlain = (x: number, z: number) => {
      for (const [ox, oz] of [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (village(x + ox, z + oz) > 0) return false;
      return footDistance(x, z) > RIVER.to + RIVER.clear;
    };
    // the road, finely sampled, in the grid's own frame (u, v)
    const road: V2[] = [];
    for (let i = 1; i < ROAD.length; i++) {
      const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
      for (let k = 0; k <= n; k++) { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; road.push([x * c + z * s, -x * s + z * c]); }
    }
    const m = ROAD_W + 0.35;
    const clearOfRoad = (u: number, v: number, w: number, d: number) => road.every(([ru, rv]) => ru < u - m || ru > u + w + m || rv < v - m || rv > v + d + m);
    for (let v = -46; v < 66;) {
      const d = R.range(2.6, 3.3);
      for (let u = -56 + R.range(0, 3); u < 56;) {
        const w = R.range(3.6, 5.0), corners = [toW(u, v), toW(u + w, v), toW(u + w, v + d), toW(u, v + d)];
        const pts = [...corners, toW(u + w / 2, v + d / 2), toW(u + w / 2, v), toW(u + w / 2, v + d), toW(u, v + d / 2), toW(u + w, v + d / 2)];
        if (pts.every((p) => inField(p[0], p[1]) && onPlain(p[0], p[1])) && clearOfRoad(u, v, w, d)) {
          const [x, z] = toW(u + w / 2, v + d / 2), seed = plots.length * 7 + 3, h = hash(x, z, 9);
          const kind: PlotKind = h < 0.06 ? 'cut' : h < 0.085 ? 'water' : fbm(x * 0.07, z * 0.07, 11) > 0.3 ? 'green' : 'ripe';
          plots.push({ x0: corners[0][0], z0: corners[0][1], w, d, rot, kind, fine: Math.hypot(x, z) < 21, rowsAlongW: hash(x, z, 4) > 0.25, seed });
        }
        u += w;
      }
      v += d;
    }
    // a few plots set by hand, for the picture: harvested ones with haystacks near the yard, a flooded one with egrets
    const nearest = (x: number, z: number) => plots.reduce((b, p) => (Math.hypot(plotCentre(p)[0] - x, plotCentre(p)[1] - z) < Math.hypot(plotCentre(b)[0] - x, plotCentre(b)[1] - z) ? p : b));
    nearest(-15.5, 10.5).kind = 'cut';
    nearest(12.5, 13.5).kind = 'cut';
    nearest(-20, -8).kind = 'cut';
    nearest(-17.5, 3.5).kind = 'water';
    nearest(-8.5, 17).kind = 'ripe';
  }
  // the plots by 4 x 4 cells of the land, for covered()
  const CELL = 4, cells = new Map<number, Plot[]>(), cellKey = (i: number, j: number) => (i + 512) * 1024 + (j + 512);
  for (const p of plots) {
    const c = [plotPoint(p, 0, 0), plotPoint(p, 1, 0), plotPoint(p, 1, 1), plotPoint(p, 0, 1)];
    const x0 = Math.floor(Math.min(...c.map((q) => q[0])) / CELL), x1 = Math.floor(Math.max(...c.map((q) => q[0])) / CELL);
    const z0 = Math.floor(Math.min(...c.map((q) => q[1])) / CELL), z1 = Math.floor(Math.max(...c.map((q) => q[1])) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = cellKey(i, j);
      (cells.get(k) ?? cells.set(k, []).get(k)!).push(p);
    }
  }
  /** whether a paddy hides the ground at (x, z): it lies on a plot, a little inside its edge */
  const covered = (x: number, z: number) => {
    const list = cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (list) for (const p of list) if (inPlot(p, x, z, -0.03)) return true;
    return false;
  };

  // -------------------------------------------------------------------------------------------- props
  const props: Prop[] = [];
  const mk = (kind: PropKind, x: number, z: number, o: { y?: number; rot?: number; s?: number; v?: number } = {}): Prop => {
    const s = o.s ?? 1, size = PROP_SIZE[kind];
    return { kind, x, z, y: o.y ?? height(x, z), rot: o.rot ?? 0, s, h: (o.y != null && kind === 'egretFly' ? o.y - LEVEL.plain : 0) + size.h * s, r: size.r * s, reach: (size.reach ?? size.r) * s, v: o.v ?? 0 };
  };
  const overlaps = (p: Prop, k = 0.8) => props.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < (p.r + q.r) * k);
  /** place p if every rule lets it (see blocked) and it keeps off the paths, the pond, the river (unless it is a thing
   *  of the water), the houses' yards and other props */
  const tryPut = (p: Prop, o: { land?: boolean; pathGap?: number; k?: number } = {}) => {
    if (blocked(spots, p.x, p.z, p.reach, p.h)) return false;
    if ((o.land ?? true) && village(p.x, p.z) < 0.97) return false;
    if (!AQUATIC.has(p.kind) && riverCut(p.x, p.z) > 0.02) return false;
    if (!BUILDINGS.some((h) => h.kind === p.kind) && BUILDINGS.some((h) => yardDist(h, p.x, p.z) < p.r * 0.4)) return false;
    if (pathDist(p.x, p.z) < (o.pathGap ?? p.r * 0.6)) return false;
    if (pondDepth(p.x, p.z) > -(p.r + 0.3)) return false;
    if (overlaps(p, o.k)) return false;
    props.push(p);
    return true;
  };

  // the houses, the đình and the pagoda; then round each what would stand round it
  for (const h of BUILDINGS) tryPut(mk(h.kind, h.x, h.z, { rot: h.rot }), { pathGap: 0.2 });
  // the banyan and the well (cây đa, giếng nước) where the lane from the lab meets the hamlet's lanes
  tryPut(mk('banyan', 0.2, -16.6, { rot: 0.4 }), { pathGap: 0 });
  tryPut(mk('well', -1.6, -14.6), { pathGap: 0.15 });
  const R = rng(21);
  const put = (kind: PropKind, list: V2[], s: [number, number] = [0.9, 1.1]) => {
    for (const [x, z] of list) tryPut(mk(kind, x, z, { rot: R.range(0, 6.28), s: R.range(s[0], s[1]), v: props.length % 2 }), { k: 0.6 });
  };
  // the north: a kapok tree in flower (cây gạo) at the hamlet's end, a haystack, vegetable beds; areca palms before the
  // house and banana behind it (trước cau sau chuối)
  tryPut(mk('kapok', -9.6, -14.6, { rot: 0.2 }), { pathGap: 0.2 });
  tryPut(mk('haystack', -8.6, -12.0, { rot: 0.3 }));
  for (const z of [-16.9, -17.9]) tryPut(mk('bed', -8.9, z, { rot: 0.05, v: 1 }), { pathGap: 0.15, k: 0.6 });
  put('areca', [[-7.8, -12.8], [-3.4, -13.5]]);
  // the centre: areca palms and fruit trees (jackfruit, longan) in the house's garden
  put('areca', [[2.8, -16.2], [8.5, -16.0]]);
  put('fruit', [[2.6, -20.4], [8.8, -20.4]], [1.0, 1.15]);
  tryPut(mk('haystack', 8.4, -11.2, { rot: 1.1, s: 0.9 }));
  // the south: coconut palms round the house, two leaning out over the river; a coconut grove in the east wing; banana
  {
    const south = HOUSES[2], palm = (x: number, z: number, rot: number, land = true) => tryPut(mk('coconut', x, z, { rot, s: R.range(0.95, 1.1), v: props.length % 2 }), { k: 0.6, land });
    for (const [lx, lz, rot] of [[2.7, -1.6, 0.3], [3.0, 1.6, -0.4]]) palm(...fromHouse(south, lx, lz), rot);
    // leaning out over the river from low on its bank (a palm leans along its +x)
    for (const t of [1.62, 1.05]) { const { p, n } = eastBank(t, -0.6); palm(p[0], p[1], Math.atan2(-n[1], n[0]), false); }
    for (const [x, z, rot] of [[20.2, -4.6, 0.9], [19.9, -8.9, 2.2], [21.3, -6.9, 0.4]]) palm(x, z, rot);
    put('banana', [fromHouse(south, -2.9, 1.2), fromHouse(south, 3.3, 0.0), [21.2, -2.4]]);
  }
  // the village's edge: a living hedge round the hamlet and its east wing. Bamboo (lũy tre) in clumps of two or three,
  // broken by the trees of the region whose house it passes (EDGE_TREES), each a little in or out of the line, so the
  // edge is not a fence
  const edge = (cx: number, cz: number, rx: number, rz: number, a0: number, a1: number) => {
    const run: PropKind[] = [];
    for (let a = a0; a < a1;) {
      const x0 = cx + Math.cos(a) * rx, z0 = cz + Math.sin(a) * rz;
      const trees = EDGE_TREES.find((t) => x0 < t.upTo)!.trees.filter(([k]) => {
        const n = k === 'bamboo' ? 3 : 2;
        return !(run.length >= n && run.slice(-n).every((q) => q === k));
      });
      let r = R() * trees.reduce((t, [, w]) => t + w, 0), kind = trees[0][0];
      for (const [k, w] of trees) if ((r -= w) < 0) { kind = k; break; }
      const nx = Math.cos(a) * rz, nz = Math.sin(a) * rx, nl = Math.hypot(nx, nz), off = R.range(-0.5, 0.5);
      const p = mk(kind, x0 + (nx / nl) * off, z0 + (nz / nl) * off, { rot: R.range(0, 6.28), s: R.range(0.85, 1.1), v: R.int(0, 2) });
      if (tryPut({ ...p, edge: true }, { k: 0.6 })) run.push(kind);
      a += R.range(1.4, 1.9) / Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
    }
  };
  edge(5, -15.5, 18 * 0.79, 9.5 * 0.79, Math.PI * 0.92, Math.PI * 2.07);
  edge(17.5, -3, 7.5 * 0.76, 10.5 * 0.78, -Math.PI * 0.55, Math.PI * 0.45);
  // banana behind the northern house, after the edge so it fills the gaps the edge left
  put('banana', [[-7.6, -18.2], [-3.5, -18.3]]);
  // vegetable beds in the gaps of the yard and by the houses (vườn rau)
  {
    const angles = spots.map((s) => Math.atan2(s.z - POND.c[1], s.x - POND.c[0])).sort((a, b) => a - b);
    let beds = 0;
    for (let i = 0; i < angles.length; i++) {
      const a0 = angles[i], a1 = i + 1 < angles.length ? angles[i + 1] : angles[0] + Math.PI * 2, mid = (a0 + a1) / 2;
      let put = 0;
      for (const da of [0, 0.1, -0.1, 0.2, -0.2]) for (const r of [9.6, 10.3, 8.9]) {
        if (put >= 2) break;
        const a = mid + da, x = POND.c[0] + Math.cos(a) * r, z = POND.c[1] + Math.sin(a) * r;
        if (tryPut(mk('bed', x, z, { rot: -a + Math.PI / 2, v: beds % 2 }), { pathGap: 0.15, k: 1 })) { put++; beds++; }
      }
    }
    for (const [x, z, rot] of [[7.6, -9.6, -0.5]] as [number, number, number][]) {
      if (tryPut(mk('bed', x, z, { rot, v: beds % 2 }), { pathGap: 0.15, k: 1 })) beds++;
    }
  }
  // the pond: a washing jetty on its north shore (cầu ao) and a few rocks on its banks
  {
    const a = -Math.PI / 2, R0 = POND.R(a);
    props.push(mk('jetty', POND.c[0], POND.c[1] - R0 + 0.2, { y: LEVEL.water, rot: 0 }));
    for (const [aa, s] of [[0.5, 0.7], [2.3, 0.55], [3.5, 0.8], [-2.6, 0.6], [-0.6, 0.5]] as V2[]) {
      const rr = POND.R(aa) + 0.15, x = POND.c[0] + Math.cos(aa) * rr, z = POND.c[1] + Math.sin(aa) * rr;
      if (!blocked(spots, x, z, PROP_SIZE.rock.reach! * s, PROP_SIZE.rock.h * s)) props.push(mk('rock', x, z, { y: height(x, z) - 0.05, rot: aa * 3, s, v: props.length }));
    }
  }
  // the river below the southern house: its landing (bến) at the foot of the path down the bank, a boat (xuồng ba lá)
  // tied up beside it, water coconut (dừa nước) along the shore
  {
    // the landing reaches out along the bank's normal (its +z) from just above the waterline; the boat lies along the
    // shore (its +x along the bank's tangent)
    const land = eastBank(LANDING_T, 0.34), boat = eastBank(LANDING_T - 0.14, 0.95);
    props.push(mk('jetty', land.p[0], land.p[1], { y: LEVEL.river, rot: Math.atan2(land.n[0], land.n[1]) }));
    props.push(mk('boat', boat.p[0], boat.p[1], { y: LEVEL.river - 0.03, rot: Math.atan2(boat.n[0], boat.n[1]) - Math.PI / 2 }));
    for (const [t, v] of [[1.62, 0], [1.85, 1], [2.1, 0], [0.86, 1], [0.7, 0]] as V2[]) {
      const [x, z] = eastBank(t, 0.45).p;
      tryPut(mk('nipa', x, z, { y: LEVEL.river - 0.04, rot: t * 3, s: 0.9 + v * 0.15, v }), { land: false, pathGap: 0.1, k: 0.5 });
    }
  }
  // on the plain: haystacks on the harvested plots, egrets in the flooded one, a scarecrow in the ripe rice, a water
  // buffalo wading in the river at the foot of the bank (an egret on its back), egrets flying over the fields
  for (const p of plots) {
    const [x, z] = plotCentre(p), far = Math.hypot(x, z);
    if (p.kind === 'cut' && far < 26) {
      const [ax, az] = plotPoint(p, 0.3, 0.45), [bx, bz] = plotPoint(p, 0.68, 0.6);
      tryPut(mk('haystack', ax, az, { y: LEVEL.plain + 0.04, rot: x, s: 0.95 }), { land: false, pathGap: 0.2 });
      tryPut(mk('haystack', bx, bz, { y: LEVEL.plain + 0.04, rot: z, s: 0.8 }), { land: false, pathGap: 0.2 });
    }
    if (p.kind === 'water' && far < 22) {
      for (const [u, v, rot] of [[0.3, 0.4, 0.5], [0.55, 0.62, 2.4], [0.72, 0.35, -0.6]]) {
        const [ex, ez] = plotPoint(p, u, v);
        tryPut(mk('egret', ex, ez, { y: LEVEL.plain + 0.03, rot, v: props.length % 2 }), { land: false, pathGap: 0.1, k: 0.5 });
      }
    }
  }
  {
    const s = plots.find((p) => p.kind === 'ripe' && Math.hypot(plotCentre(p)[0] + 8.5, plotCentre(p)[1] - 17) < 3);
    if (s) { const [x, z] = plotPoint(s, 0.55, 0.5); tryPut(mk('scarecrow', x, z, { y: LEVEL.plain, rot: 0.5 }), { land: false, pathGap: 0.3 }); }
  }
  for (const [x, z, rot] of [[-13.6, -1.6, 2.6], [-12.2, 15.2, -0.9]] as [number, number, number][]) {
    const b = mk('buffalo', x, z, { rot, v: props.length % 2 });
    if (village(x, z) < 0.3 && !plots.some((p) => inPlot(p, x, z, b.r))) tryPut(b, { land: false, pathGap: 0.3 });
  }
  for (const [x, y, z, rot] of [[-11.2, 3.2, 14.2, 0.35], [-9.8, 3.5, 15.6, 0.4], [-12.6, 3.7, 16.0, 0.3]]) {
    tryPut(mk('egretFly', x, z, { y, rot, v: props.length % 2 }), { land: false, pathGap: -9, k: 0.5 });
  }

  // -------------------------------------------------------------------------------------------- ground
  /** points the ground's triangulation must have, so the paths, the pond's shore and the flat pads come out clean */
  const extraPoints: V2[] = [];
  for (const s of spots) for (let a = 0; a < 8; a++) extraPoints.push([s.x + Math.cos(a * 0.785) * 1.6, s.z + Math.sin(a * 0.785) * 1.6]);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2, r = POND.R(a);
    for (const k of [-0.5, 0, 0.35]) extraPoints.push([POND.c[0] + Math.cos(a) * (r + k), POND.c[1] + Math.sin(a) * (r + k)]);
  }
  extraPoints.push(...riverPoints(height, plots));
  for (const h of BUILDINGS) for (const off of [0.3, 1.25]) {
    const y = h.yard, x0 = -y.x - off, x1 = y.x + off, z0 = y.back - off, z1 = y.front + off;
    const side = (ax: number, az: number, bx: number, bz: number) => {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7);
      for (let i = 0; i < n; i++) extraPoints.push(fromHouse(h, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n));
    };
    side(x0, z0, x1, z0); side(x1, z0, x1, z1); side(x1, z1, x0, z1); side(x0, z1, x0, z0);
  }
  for (const p of paths) {
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1], [bx, bz] = p.pts[i], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let k = 0; k <= L; k += 0.75) {
        const x = ax + ((bx - ax) * k) / L, z = az + ((bz - az) * k) / L;
        if (village(x, z) < 0.5) continue;
        for (const sgn of [-1, 1]) extraPoints.push([x + nx * sgn * (p.w + 0.02), z + nz * sgn * (p.w + 0.02)]);
      }
    }
  }

  /** the colour family of the ground at a facet's centre (x, y, z). What lies under the water is not drawn. */
  const groundColour = (x: number, y: number, z: number): string => {
    const v = village(x, z);
    if (v > 0.5) {
      let pad = 0;
      for (const s of spots) pad = Math.max(pad, 1 - Math.min(1, Math.hypot(x - s.x, z - s.z) / 2.6));
      if (pad > 0.55) return 'sand';
      if (BUILDINGS.some((h) => yardDist(h, x, z) === 0)) return 'sand';
      if (pathDist(x, z) < 0) return '#d6b583';
      if (pondDepth(x, z) > -0.5) return '#9aa868';                              // the wet grass of the bank
      return fbm(x * 0.3, z * 0.3, 2) > 0.02 ? 'meadow' : 'grass';
    }
    if (riverCut(x, z) > 0.01) return '#9aa868';                                  // the river's banks
    if (Math.hypot(x, z - 3) < 36) return 'grass';                                 // dikes and verges
    // far off, fields the haze swallows: ripe rice, a few greener and harvested ones
    const f = fbm(x * 0.09, z * 0.09, 17);
    return f > 0.25 ? '#b9b85a' : f < -0.3 ? '#d6bd84' : '#dcae48';
  };

  return { spots, paths, pathDist, height, waterAt, plots, covered, props, extraPoints, groundColour, village, flat };
}

/**
 * Points on the river's two waterlines and along its bed, so the ground's triangulation (and the water made from it)
 * follows the river's shores. Walks the rim of each of the village's three shapes, about every 0.8 units, and looks
 * along the outward normal for where the ground crosses the river's level; keeps the points whose nearest shape is
 * this one (the others' rims run inside the village there), and none on a paddy.
 */
function riverPoints(height: (x: number, z: number) => number, plots: Plot[]): V2[] {
  const out: V2[] = [];
  const crossing = (p: (d: number) => V2, lo: number, hi: number) => {
    const f = (d: number) => { const [x, z] = p(d); return height(x, z) - LEVEL.river; };
    let a = lo, b = hi, fa = f(a);
    if (fa * f(b) > 0) return null;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
    return (a + b) / 2;
  };
  const walk = (n: number, rim: (t: number) => { p: V2; n: V2 }) => {
    for (let i = 0; i < n; i++) {
      const { p: [bx, bz], n: [nx, nz] } = rim((i / n) * Math.PI * 2), at = (d: number): V2 => [bx + nx * d, bz + nz * d];
      const mid = (RIVER.bed0 + RIVER.bed1) / 2;
      for (const d of [crossing(at, RIVER.from - 0.4, mid), crossing(at, mid, RIVER.to + 0.4), i % 2 ? null : mid]) {
        if (d == null) continue;
        const [x, z] = at(d);
        if (Math.abs(footDistance(x, z) - d) < 0.12 && !plots.some((q) => inPlot(q, x, z, 0.15))) out.push([x, z]);
      }
    }
  };
  // the round yard: its rim at r = foot - wave(a), the normal taken as radial
  walk(104, (a) => { const r = CORE.foot - CORE.wave(a); return { p: [POND.c[0] + Math.cos(a) * r, POND.c[1] + Math.sin(a) * r], n: [Math.cos(a), Math.sin(a)] }; });
  for (const e of ELLIPSES) {
    const n = Math.round((Math.PI * (3 * (e.rx + e.rz) - Math.sqrt((3 * e.rx + e.rz) * (e.rx + 3 * e.rz)))) / 0.8);
    walk(n, (t) => {
      const gx = Math.cos(t) / e.rx, gz = Math.sin(t) / e.rz, g = Math.hypot(gx, gz);
      return { p: [e.cx + e.rx * Math.cos(t), e.cz + e.rz * Math.sin(t)], n: [gx / g, gz / g] };
    });
  }
  return out;
}

/** the centre of a plot */
export const plotCentre = (p: Plot): V2 => plotPoint(p, 0.5, 0.5);
/** whether (x, z) lies on a plot or within `margin` of it */
export function inPlot(p: Plot, x: number, z: number, margin = 0) {
  const c = Math.cos(p.rot), s = Math.sin(p.rot), dx = x - p.x0, dz = z - p.z0, a = dx * c + dz * s, b = -dx * s + dz * c;
  return a > -margin && a < p.w + margin && b > -margin && b < p.d + margin;
}
/** a point of a plot: u along w, v along d (0..1) */
export function plotPoint(p: Plot, u: number, v: number): V2 {
  const c = Math.cos(p.rot), s = Math.sin(p.rot), a = u * p.w, b = v * p.d;
  return [p.x0 + a * c - b * s, p.z0 + a * s + b * c];
}

/**
 * Why a thing of footprint radius r and height h may not stand at (x, z), or null if it may. Every lab spot keeps its
 * room (its table, its flag and the experiment's things), and anything taller than RULES.low keeps out of the view in
 * front of the table (its cameras look from there; the wedge widens with the lens) and must not shade the table.
 */
export function blocked(spots: Spot[], x: number, z: number, r: number, h: number): string | null {
  const tall = h > RULES.low;
  for (const s of spots) {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), pole = polePos(s);
    if (d < (tall ? RULES.clear : RULES.lowClear) + r) return `spot ${s.n}`;
    if (Math.hypot(x - pole[0], z - pole[1]) < r + RULES.poleGap) return `flag ${s.n}`;
    if (!tall) continue;
    const fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
    if (along > -r && along < 14 && side < 2.2 + 0.32 * Math.max(0, along) + r) return `view ${s.n}`;
    if (segDist([s.x, s.z], [x, z], [x + SHADOW[0] * h, z + SHADOW[1] * h]) < RULES.tableR + RULES.shadowGap + r) return `shadow ${s.n}`;
  }
  return null;
}
