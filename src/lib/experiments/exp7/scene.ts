// Experiment 7 in 3D (PART 2, EXPERIMENT 7): a garden corner on the table, the host plant with its big leaf on the
// right, the perch branch and the pink flower. The two butterflies fly in and land on the branch; the male is led to
// the female, they face each other and mate (tail to tail); a paper card shows the fertilization; the female lays her
// eggs under the big leaf and both fly away; the eggs darken and one caterpillar crawls out round the leaf's edge; it
// eats bites out of the edge, moults three times (its pale skins stay), walks down the plant and up the branch's post,
// hangs in a J and turns into a pupa; the case turns see-through on the 3D cut, darkens, clears and splits; the new
// butterfly crawls out, its small wet wings grow, dry and spread, and it flies to the flower. Four stage cards are then
// set on paper pads. Everything is built in the constructor and hidden; show(t, tl) sets the picture for experiment
// time t from the event log only (pure: it can be called any number of times per frame). The pose functions are pure
// too and exported: the lab places its drop zones and the overlay its labels with them.
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import type { Box } from '$lib/world/pick';
import { SPOTS } from '$lib/world/garden';
import { progress, type Timeline } from '$lib/core/clock';
import { BITES_U, PERCH_R, bigLeafPoint, perchAt, stemPoint } from '$lib/models/garden';
import { PUPA_LEN, PUPA_PARTS } from '$lib/models/butterfly';
import TEXT from '$lib/content/exp7';

const Y = TABLE_Y;
export const BED_Y = Y + 0.09;
/** where the corner's things stand (the spot's own frame) */
export const PLANT: V3 = [0.55, BED_Y, -0.35];
export const PERCH: V3 = [-0.25, BED_Y, -0.45];
const PERCH_W = 0.7, PERCH_H = 0.45;
export const FLOWER: V3 = [-0.78, BED_Y, -0.25];
const FLOWER_H = 0.42;
/** the butterflies' size (the female a little bigger), the pupa's */
const MALE_S = 1.6, FEMALE_S = 1.7, PUPA_S = 1.6;

// ---------------------------------------------------------------- small vector helpers
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: V3, fb: V3 = [1, 0, 0]): V3 => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : fb; };
const clamp = (k: number, a = 0, b = 1) => Math.min(b, Math.max(a, k));
const ease = (k: number) => { k = clamp(k); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
const easeOut = (k: number) => 1 - (1 - clamp(k)) ** 3;
const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k) + 0.3 * Math.sin(k * Math.PI) * k);
const angLerp = (a: number, b: number, k: number) => a + (((((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * k;
/** k of the part [a, b] of an event (seconds from its start) */
const span = (k: number, a: number, b: number) => clamp((k - a) / (b - a));

/** a point on the big leaf (u: 0 at the stalk to 1 at the tip; v: -1 the back edge to 1 the front edge) */
export const leafPt = (u: number, v: number, lift = 0): V3 => add(PLANT, bigLeafPoint(u, v, lift));
/** the centre line of the perch's bar at x (the perch's own x) */
export const barPt = (x: number): V3 => add(PERCH, perchAt(x, PERCH_W, PERCH_H));
const stemPt = (t: number): V3 => add(PLANT, stemPoint(t));

// ---------------------------------------------------------------- timings (seconds)
export const DUR = {
  arrive: 1.6, back: 1.1, mate: 3.0, fert: 4.0, cont: 0.8, lay: 4.7, hatch: 4.8, food: 0.8, grow: 22.4, ruler: 0.4,
  cut: 1.2, part: 0.6, emerge: 24, sorting: 0.8, sort: 0.6, finish: 4.5,
};
/** the mating: the male flies to her, they face each other, turn tail to tail, and stay */
export const MATE = { fly: 0.8, face: 1.4, turn: 2.0 };
/** the fertilization card: it stands up, the sperm swims to the egg, they join, the egg glows */
export const FERT = { rise: 0.6, swim: 2.1, join: 2.7, glow: 3.5 };
/** the laying: she flies under the leaf, lays (the eggs come in 4 steps), and both fly away */
export const LAY = { at: 1.5, eggs: [1.7, 2.1, 2.6, 3.0], away: 3.3 };
/** the hatching: the eggs darken (NGÀY 3), a shell cracks (NGÀY 7), the caterpillar crawls out to the top */
export const HATCH = { dark: [0.6, 1.2], day3: 1.2, crack: 2.4, day7: 2.4 };
/** the growth after the first meal (a long part): bites, three moults, big enough, the walk, the J, the pupa */
export const GROW = {
  toEdge: [0.6, 1.2], bites: [1.6, 3.6, 5.6, 7.6, 9.6, 11.6], moults: [4.2, 6.2, 8.2], grown: 12.4,
  walk: [14.0, 19.0], hang: [19.0, 20.4], pupa: [20.4, 22.4],
};
/** the emergence (a long part): darker, clear with the butterfly inside, the crack, out with small wet wings, the
 *  wings grow, dry and spread, the flight to the flower, nectar */
export const EMERGE = { dark: [0, 1.0], clear: 2.0, crack: 4.0, out: [4.0, 8.0], grow: [8.0, 14.0], dry: [14.0, 18.0], fly: [18.0, 21.0], nectar: 21.0 };
/** the caterpillar's length (scene units) at 3, 8, 16, 28 and 42 mm (LENGTH_MM) */
export const SIZES = [0.035, 0.06, 0.09, 0.125, 0.16];

// ---------------------------------------------------------------- places
const perchSpot = (x: number): V3 => add(barPt(x), [0, PERCH_R + 0.036, 0]);
export const MALE_X = -0.17, FEMALE_X = 0.13, MATE_X = FEMALE_X - 0.17;
export const MALE_SPOT = perchSpot(MALE_X), FEMALE_SPOT = perchSpot(FEMALE_X), MATE_SPOT = perchSpot(MATE_X);
const MALE_YAW = 0.5, FEMALE_YAW = -0.5;
const MALE_FROM: V3 = [-1.35, Y + 1.15, 0.35], FEMALE_FROM: V3 = [1.35, Y + 1.15, 0.35];
const MALE_AWAY: V3 = [-1.5, Y + 1.25, 0.2], FEMALE_AWAY: V3 = [1.5, Y + 1.25, 0.25];
/** the egg cluster under the big leaf, near its front edge */
export const CLUSTER: V3 = leafPt(0.55, 0.55, -0.002);
/** the female under the leaf while she lays: upside down, facing the stem, her abdomen at the cluster */
const LAY_AT: V3 = leafPt(0.27, 0.55, -0.045), LAY_YAW = -Math.PI / 2;
/** where the caterpillar hangs from the bar (the pupa's top) */
export const HANG: V3 = sub(barPt(0.25), [0, PERCH_R, 0]);
export const PUPA_MID: V3 = add(HANG, [0, -PUPA_LEN * PUPA_S * 0.5, 0]);
const FLOWER_SPOT: V3 = add(FLOWER, [0.004, FLOWER_H + 0.05, 0]);
const FLOWER_YAW = 0.8;
/** the fertilization card: where its bottom edge stands, its size */
export const CARD_AT: V3 = [-0.12, Y, 0.38];
const CARD_W = 0.62, CARD_H = 0.36;
/** the paper pads of the sorting (VỊ TRÍ 1 to 4) */
export const PAD_AT: V3[] = [0, 1, 2, 3].map((i) => [-0.75 + i * 0.5, Y, 0.45]);
const PAD_W = 0.42, PAD_D = 0.22;

// ---------------------------------------------------------------- the butterflies
export type BPose = { p: V3; yaw: number; pitch: number; roll: number; open: number; grow: number };
const FLAT = -Math.PI / 2;
const flap = (t: number) => 0.55 + 0.45 * Math.sin(t * Math.PI * 2 * 8);
/** a butterfly at rest keeps its wings still (no motion that never stops: a redraw shows the same picture) */
const REST_OPEN = 0.6;
const perched = (p: V3, yaw: number, _t: number): BPose => ({ p, yaw, pitch: FLAT, roll: 0, open: REST_OPEN, grow: 1 });
function flight(a: V3, b: V3, k: number, arc: number, yawEnd: number, t: number): BPose {
  const e = ease(k), p = mix(a, b, e);
  p[1] += arc * Math.sin(Math.PI * k) + 0.012 * Math.sin(t * 11) * Math.sin(Math.PI * k);
  const d = sub(b, a), travel = Math.atan2(-d[0], -d[2]);
  const yaw = k < 0.8 ? travel : angLerp(travel, yawEnd, (k - 0.8) / 0.2);
  return { p, yaw, pitch: FLAT, roll: 0, open: k > 0.92 ? 0.6 : flap(t), grow: 1 };
}
/** the pair while mating, tail to tail (who: the male or the female) */
const pairPose = (male: boolean, _t: number): BPose => ({
  p: male ? MATE_SPOT : FEMALE_SPOT, yaw: male ? Math.PI / 2 : -Math.PI / 2, pitch: FLAT, roll: 0, open: 0.1, grow: 1,
});
function matePose(male: boolean, k: number, t: number): BPose {
  if (k >= MATE.turn) return pairPose(male, t);
  if (male && k < MATE.fly) return flight(MALE_SPOT, MATE_SPOT, k / MATE.fly, 0.07, -Math.PI / 2, t);
  const p = male ? MATE_SPOT : FEMALE_SPOT;
  if (k < MATE.fly) return perched(p, FEMALE_YAW, t);
  const face = male ? -Math.PI / 2 : Math.PI / 2;
  if (k < MATE.face) {
    const e = ease(span(k, MATE.fly, MATE.face));
    return { p, yaw: male ? face : angLerp(FEMALE_YAW, face, e), pitch: FLAT, roll: 0, open: 0.6 - 0.5 * e, grow: 1 };
  }
  // both turn round through facing away from the camera, so their tails meet
  const e = ease(span(k, MATE.face, MATE.turn));
  return { p, yaw: face + (male ? Math.PI : -Math.PI) * e, pitch: FLAT, roll: 0, open: 0.1, grow: 1 };
}
export function malePose(tl: Timeline, t: number): BPose | null {
  const arr = tl.last('arriveMale', t);
  if (!arr) return null;
  const lay = tl.last('lay', t);
  if (lay) {
    const k = t - lay.t0;
    if (k < LAY.away) return pairPose(true, t);
    const kk = (k - LAY.away) / (DUR.lay - LAY.away);
    return kk >= 1 ? null : flight(MATE_SPOT, MALE_AWAY, kk, 0.1, 0, t);
  }
  const mate = tl.last('mate', t);
  if (mate) return matePose(true, t - mate.t0, t);
  const back = tl.last('back', t);
  if (back && t < back.t0 + back.dur) {
    const k = progress(back, t);
    return { p: add(MALE_SPOT, [0.04 * Math.sin(2 * Math.PI * k), 0.13 * Math.sin(Math.PI * k), 0.06 * Math.sin(2 * Math.PI * k)]), yaw: MALE_YAW, pitch: FLAT, roll: 0, open: flap(t), grow: 1 };
  }
  const k = progress(arr, t);
  return k < 1 ? flight(MALE_FROM, MALE_SPOT, k, 0.25, MALE_YAW, t) : perched(MALE_SPOT, MALE_YAW, t);
}
export function femalePose(tl: Timeline, t: number): BPose | null {
  const arr = tl.last('arriveFemale', t);
  if (!arr) return null;
  const lay = tl.last('lay', t);
  if (lay) {
    const k = t - lay.t0;
    if (k < LAY.at) {
      const f = flight(FEMALE_SPOT, LAY_AT, k / LAY.at, 0.12, LAY_YAW, t);
      f.roll = Math.PI * ease(span(k / LAY.at, 0.7, 1));
      return f;
    }
    if (k < LAY.away) {
      const bob = Math.sin((k - LAY.at) * 7) * 0.006;
      return { p: add(LAY_AT, [bob, 0, 0]), yaw: LAY_YAW, pitch: FLAT, roll: Math.PI, open: 0.04, grow: 1 };
    }
    const kk = (k - LAY.away) / (DUR.lay - LAY.away);
    if (kk >= 1) return null;
    const f = flight(LAY_AT, FEMALE_AWAY, kk, 0.1, 0, t);
    f.roll = Math.PI * (1 - ease(span(kk, 0, 0.25)));
    return f;
  }
  const mate = tl.last('mate', t);
  if (mate) return matePose(false, t - mate.t0, t);
  const k = progress(arr, t);
  return k < 1 ? flight(FEMALE_FROM, FEMALE_SPOT, k, 0.25, FEMALE_YAW, t) : perched(FEMALE_SPOT, FEMALE_YAW, t);
}
/** the new butterfly: it hangs by the empty case (wings to the left), grows and dries its wings, flies to the flower */
const HANG_B: V3 = add(HANG, [-0.03, -0.115, 0.02]);
export function adultPose(tl: Timeline, t: number): BPose | null {
  const e = tl.last('emerge', t);
  if (!e) return null;
  const k = t - e.t0;
  if (k < EMERGE.crack) return null;
  const hang = (p: V3, open: number, grow: number): BPose => ({ p, yaw: -Math.PI / 2, pitch: 0, roll: 0, open, grow });
  if (k < EMERGE.out[1]) return hang(mix(add(HANG, [0, -0.13, 0]), HANG_B, ease(span(k, EMERGE.out[0], EMERGE.out[1]))), 0, 0.35);
  if (k < EMERGE.grow[1]) return hang(HANG_B, 0, 0.35 + 0.65 * ease(span(k, EMERGE.grow[0], EMERGE.grow[1])));
  if (k < EMERGE.dry[1]) {
    const kd = span(k, EMERGE.dry[0], EMERGE.dry[1]);
    return hang(HANG_B, ease(kd) * (0.45 + 0.25 * Math.sin(kd * Math.PI * 4)), 1);
  }
  if (k < EMERGE.fly[1]) {
    const f = flight(HANG_B, FLOWER_SPOT, span(k, EMERGE.fly[0], EMERGE.fly[1]), 0.22, FLOWER_YAW, t);
    f.pitch = FLAT * ease(span(k, EMERGE.fly[0], EMERGE.fly[0] + 0.4));
    return f;
  }
  return perched(FLOWER_SPOT, FLOWER_YAW, t);
}

// ---------------------------------------------------------------- the caterpillar
type PathPt = { p: V3; n: V3 };
class Path {
  readonly cum: number[] = [0];
  readonly len: number;
  constructor(readonly pts: PathPt[]) {
    for (let i = 1; i < pts.length; i++) this.cum.push(this.cum[i - 1] + len(sub(pts[i].p, pts[i - 1].p)));
    this.len = this.cum[this.cum.length - 1];
  }
  at(s: number): PathPt & { f: V3 } {
    const c = this.cum, n = this.pts.length;
    s = clamp(s, 0, this.len);
    let i = 1;
    while (i < n - 1 && c[i] < s) i++;
    const a = this.pts[i - 1], b = this.pts[i], k = c[i] > c[i - 1] ? (s - c[i - 1]) / (c[i] - c[i - 1]) : 0;
    return { p: mix(a.p, b.p, k), n: unit(mix(a.n, b.n, k), [0, 1, 0]), f: unit(sub(b.p, a.p)) };
  }
}
const UP: V3 = [0, 1, 0], DOWN: V3 = [0, -1, 0], FRONT: V3 = [0, 0, 1];
const onLeaf = (u: number, v: number): PathPt => ({ p: leafPt(u, v), n: UP });
/** out of the egg under the leaf, round the front edge, onto the top */
const HATCH_PATH = new Path([
  { p: leafPt(0.55, 0.55), n: DOWN }, { p: leafPt(0.55, 0.92), n: DOWN }, { p: add(leafPt(0.55, 1), [0, 0, 0.006]), n: FRONT },
  onLeaf(0.55, 0.88), onLeaf(0.52, 0.55), onLeaf(0.48, 0.25),
]);
/** lying across the leaf, its head at the front edge where bite u is cut (v = 0.5: the bite's inner edge) */
const eatPath = (u: number) => new Path([onLeaf(u - 0.22, -0.75), onLeaf(u - 0.11, -0.35), onLeaf(u - 0.04, 0.05), onLeaf(u - 0.012, 0.3), onLeaf(u, 0.5)]);
const EAT_PATHS = BITES_U.map(eatPath);
const POST_X = PERCH[0] + PERCH_W / 2, POST_Z = PERCH[2] + 0.014;
/** big enough: from the last bite over the leaf, the stalk, down the stem, over the soil, up the perch's right post and
 *  under the bar to the hanging point (its tail ends at HANG) */
const WALK_PATH = new Path([
  onLeaf(BITES_U[5], 0.5), onLeaf(0.2, 0.15), onLeaf(0.04, 0),
  { p: add(stemPt(0.6), [0, 0.01, 0.014]), n: FRONT }, { p: add(stemPt(0.4), [0, 0, 0.014]), n: FRONT },
  { p: add(stemPt(0.03), [0, 0, 0.014]), n: FRONT }, { p: [PLANT[0] - 0.03, BED_Y, PLANT[2] + 0.04], n: UP },
  { p: [POST_X + 0.03, BED_Y, POST_Z + 0.02], n: UP }, { p: [POST_X, BED_Y + 0.03, POST_Z], n: FRONT },
  { p: [POST_X + 0.006, BED_Y + PERCH_H * 0.5, POST_Z + 0.004], n: FRONT }, { p: [POST_X, BED_Y + PERCH_H - 0.025, POST_Z], n: FRONT },
  { p: sub(barPt(PERCH_W / 2 - 0.03), [0, PERCH_R, 0]), n: DOWN }, { p: sub(barPt(0.25 - SIZES[4]), [0, PERCH_R, 0]), n: DOWN },
]);
/** the J: the tail at HANG, the body down, the head curled up to the side */
const J_PATH = new Path(([[0, 0], [0, -0.05], [0, -0.09], [0.014, -0.118], [0.038, -0.13], [0.055, -0.116], [0.062, -0.094], [0.064, -0.07]] as const).map(([x, y]) => ({ p: add(HANG, [x, y, 0.004]), n: FRONT })));

const NSEG = 11;
/** the thickness along the body, tail first (as the caterpillar model) */
const PROFILE = Array.from({ length: NSEG }, (_, i) => (i === NSEG - 1 ? 0.95 : 0.8 + 0.25 * Math.sin(Math.PI * Math.min(1, (i / (NSEG - 1)) * 1.2))));
export type Body = { p: V3[]; f: V3[]; n: V3[]; r: number[]; L: number; shrink: number };
/** the body laid on a path with its head at s; wave: the crawl's travelling hump (0 none), at time t */
function layOn(path: Path, headS: number, L: number, t: number, wave = 0): Body {
  const R = 0.095 * L, p: V3[] = [], n: V3[] = [], r: number[] = [], f: V3[] = [];
  for (let i = 0; i < NSEG; i++) {
    const q = path.at(headS - (NSEG - 1 - i) * (L / (NSEG - 1))), ri = R * PROFILE[i];
    const hump = wave ? wave * Math.max(0, Math.sin(t * Math.PI * 2 * 1.6 - i * 0.9)) * ri * 0.7 : 0;
    p.push(add(q.p, mul(q.n, ri + hump)));
    n.push(q.n);
    r.push(ri);
    f.push(q.f);
  }
  for (let i = 0; i < NSEG; i++) {
    const d = sub(p[Math.min(NSEG - 1, i + 1)], p[Math.max(0, i - 1)]);
    if (len(d) > 1e-5) f[i] = unit(d);
  }
  return { p, f, n, r, L, shrink: 1 };
}
function blend(a: Body, b: Body, k: number): Body {
  const e = ease(k);
  return {
    p: a.p.map((x, i) => mix(x, b.p[i], e)), f: a.f.map((x, i) => unit(mix(x, b.f[i], e))), n: a.n.map((x, i) => unit(mix(x, b.n[i], e), UP)),
    r: a.r.map((x, i) => x + (b.r[i] - x) * e), L: a.L + (b.L - a.L) * e, shrink: 1,
  };
}
/** the length at growth time k (it jumps up at each moult and once more when big enough) */
function sizeAt(k: number) {
  let L = SIZES[0];
  GROW.moults.forEach((m, j) => { if (k >= m) L = SIZES[j] + (SIZES[j + 1] - SIZES[j]) * easeOut((k - m) / 0.4); });
  if (k >= GROW.grown) L = SIZES[3] + (SIZES[4] - SIZES[3]) * easeOut((k - GROW.grown) / 0.8);
  return L;
}
const hatchEnd = (L: number, t: number) => layOn(HATCH_PATH, HATCH_PATH.len, L, t);
/** eating at bite i: the head nods at the edge */
function eating(i: number, L: number, t: number, chew: boolean) {
  const path = EAT_PATHS[i], b = layOn(path, path.len, L, t);
  if (chew) {
    const h = NSEG - 1, d = Math.max(0, Math.sin(t * Math.PI * 2 * 2.5)) * b.r[h] * 0.5;
    b.p[h] = add(b.p[h], mul(b.f[h], d));
    b.p[h - 1] = add(b.p[h - 1], mul(b.f[h - 1], d * 0.4));
  }
  return b;
}
/** the caterpillar during the growth part (k: seconds from its start) */
function growBody(k: number, t: number): Body | null {
  const L = sizeAt(k), B = GROW.bites;
  if (k < GROW.toEdge[0]) return hatchEnd(L, t);
  if (k < GROW.toEdge[1]) return blend(hatchEnd(L, t), eating(0, L, t, false), span(k, GROW.toEdge[0], GROW.toEdge[1]));
  if (k < GROW.walk[0]) {
    let i = 0;
    while (i < B.length - 1 && k >= B[i + 1] - 1.0) i++;
    // the move to bite i takes [B[i] - 1.0, B[i] - 0.4]
    if (i > 0 && k < B[i] - 0.4) return blend(eating(i - 1, L, t, false), eating(i, L, t, false), span(k, B[i] - 1.0, B[i] - 0.4));
    return eating(i, L, t, k < GROW.grown);
  }
  const walkStart = layOn(WALK_PATH, L, L, t);
  if (k < GROW.walk[0] + 0.6) return blend(eating(B.length - 1, L, t, false), walkStart, span(k, GROW.walk[0], GROW.walk[0] + 0.6));
  if (k < GROW.walk[1]) return layOn(WALK_PATH, L + (WALK_PATH.len - L) * span(k, GROW.walk[0] + 0.6, GROW.walk[1]), L, t, 1);
  const walkEnd = layOn(WALK_PATH, WALK_PATH.len, L, t), j = layOn(J_PATH, L, L, t);
  if (k < GROW.hang[1]) return blend(walkEnd, j, span(k, GROW.hang[0], GROW.hang[1]));
  if (k < GROW.pupa[1]) {
    j.shrink = 1 - easeOut(span(k, GROW.pupa[0], GROW.pupa[0] + 1.2));
    return j.shrink > 0.01 ? j : null;
  }
  return null;
}
/** the caterpillar at time t, or null when there is none */
export function larvaBody(tl: Timeline, t: number): Body | null {
  const h = tl.last('hatch', t);
  if (!h || t < h.t0 + HATCH.crack) return null;
  const g = tl.last('grow', t);
  if (g) return growBody(t - g.t0, t);
  const k = span(t - h.t0, HATCH.crack, DUR.hatch);
  return layOn(HATCH_PATH, SIZES[0] + (HATCH_PATH.len - SIZES[0]) * k, SIZES[0], t, k < 1 ? 1 : 0);
}
/** the box around the caterpillar (a drop zone) */
export function bodyBox(b: Body, m = 0.04): Box {
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of b.p) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a] - m); hi[a] = Math.max(hi[a], p[a] + m); }
  return [lo, hi];
}
export const bodyMid = (b: Body): V3 => b.p[Math.floor(NSEG / 2)];
/** where the ruler lies: from beside the tail along the body, on the camera's side */
export function rulerPose(b: Body) {
  const tail = b.p[0], head = b.p[NSEG - 1], d = sub(head, tail), flat = unit([d[0], 0, d[2]]);
  const side = unit([-flat[2], 0, flat[0]]), toCam: V3 = side[2] >= 0 ? side : mul(side, -1);
  const off = b.r[Math.floor(NSEG / 2)] + 0.026;
  const from = add(add(tail, mul(toCam, off)), mul(flat, -0.012));
  return { from, yaw: Math.atan2(-d[2], Math.hypot(d[0]) * Math.sign(d[0] || 1)), dir: unit(d), mid: add(from, mul(unit(d), 0.1)) };
}

// ---------------------------------------------------------------- the pupa and the forming parts
export type PupaLook = 'green' | 'see' | 'dark1' | 'dark2' | 'clear' | 'empty';
export function pupaLook(tl: Timeline, t: number): { look: PupaLook; s: number } | null {
  const g = tl.last('grow', t);
  if (!g) return null;
  const kg = t - g.t0;
  if (kg < GROW.pupa[0] + 0.4) return null;
  const grown = 0.2 + 0.8 * pop(span(kg, GROW.pupa[0] + 0.4, GROW.pupa[0] + 1.6));
  const e = tl.last('emerge', t);
  if (e) {
    const k = t - e.t0, pulse = (at: number) => 1 + 0.08 * Math.sin(Math.PI * span(k, at, at + 0.4));
    if (k >= EMERGE.crack) return { look: 'empty', s: pulse(EMERGE.crack) };
    if (k >= EMERGE.clear) return { look: 'clear', s: pulse(EMERGE.clear) };
    if (k >= EMERGE.dark[1]) return { look: 'dark2', s: pulse(EMERGE.dark[1]) };
    return { look: 'dark1', s: pulse(0) };
  }
  const c = tl.last('cut', t);
  if (c && t - c.t0 >= DUR.cut * 0.35) return { look: 'see', s: 1 + 0.06 * Math.sin(Math.PI * span(t - c.t0, DUR.cut * 0.35, DUR.cut)) };
  return { look: 'green', s: grown };
}
export type PartName = keyof typeof PUPA_PARTS;
export const PART_NAMES = Object.keys(PUPA_PARTS) as PartName[];
/** a forming part's glowing dot (spot frame) */
export const partAt = (p: PartName): V3 => add(HANG, mul(PUPA_PARTS[p], PUPA_S));
/** the dots show once the case has turned see-through, until the emergence starts */
export function partsShown(tl: Timeline, t: number) {
  const c = tl.last('cut', t);
  return !!c && t - c.t0 >= DUR.cut * 0.6 && !tl.last('emerge', t);
}

// ---------------------------------------------------------------- the eggs
export type EggLook = 'n3' | 'n6' | 'n10' | 'full' | 'dark1' | 'dark2' | 'shells';
export function eggLook(tl: Timeline, t: number): EggLook | null {
  const lay = tl.last('lay', t);
  if (!lay) return null;
  const k = t - lay.t0, E = LAY.eggs;
  if (k < E[0]) return null;
  const h = tl.last('hatch', t);
  if (h) {
    const kh = t - h.t0;
    return kh >= HATCH.crack ? 'shells' : kh >= HATCH.dark[1] ? 'dark2' : kh >= HATCH.dark[0] ? 'dark1' : 'full';
  }
  return k >= E[3] ? 'full' : k >= E[2] ? 'n10' : k >= E[1] ? 'n6' : 'n3';
}

// ---------------------------------------------------------------- labels over the scene (the overlay)
/** where the fertilization card's labels go (spot frame) */
const onCard = (x: number, h: number): V3 => [CARD_AT[0] + x, CARD_AT[1] + h, CARD_AT[2] + 0.03];
const SPERM_FROM = { x: -0.13, h: 0.2 }, EGG = { x: 0.13, h: 0.17, r: 0.075 };
/** all inside the card, so a phone can frame the card alone: the sperm's name from its top left corner, the step's
 *  from its bottom left corner (both to the right of their point), the egg's under the egg (TRỨNG ĐÃ THỤ TINH takes
 *  its place once they have joined) */
export const FERT_TAGS = {
  sperm: onCard(-CARD_W / 2 + 0.012, CARD_H - 0.05), egg: onCard(EGG.x, EGG.h - EGG.r - 0.008), step: onCard(-CARD_W / 2 + 0.012, 0.05),
};
/** beside the see-through pupa, at height y: where the names of the cut and of the lit part start (to the right, so
 *  they never lie on the dots) */
export const besidePupa = (y: number): V3 => [PUPA_MID[0] + 0.044, y, PUPA_MID[2]];
export const PUPA_LOW = HANG[1] - PUPA_LEN * PUPA_S * 0.97;
export const card = { w: CARD_W, h: CARD_H };
/** the skin left at moult j: where it lies (the body's pose then, on the leaf) */
function skinBody(j: number) {
  const k = GROW.moults[j], B = GROW.bites;
  let i = 0;
  while (i < B.length - 1 && k >= B[i + 1] - 1.0) i++;
  return layOn(EAT_PATHS[i], EAT_PATHS[i].len, SIZES[j], 0);
}
export const SKIN_AT: V3[] = [0, 1, 2].map((j) => add(bodyMid(skinBody(j)), [0, 0.012, 0]));

// ---------------------------------------------------------------- the zones' boxes
const boxAround = (c: V3, dx: number, dy: number, dz: number): Box => [[c[0] - dx, c[1] - dy, c[2] - dz], [c[0] + dx, c[1] + dy, c[2] + dz]];
/** the garden (the bed and the air over it) */
export const AREA: Box = [[-0.95, BED_Y - 0.01, -0.65], [0.95, BED_Y + 0.62, 0.15]];
/** the big leaf */
export const LEAF_BOX: Box = (() => {
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (let u = 0; u <= 1; u += 0.1) for (let v = -1; v <= 1; v += 0.5) {
    const p = leafPt(u, v);
    for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
  }
  return [[lo[0] - 0.01, lo[1] - 0.03, lo[2] - 0.01], [hi[0] + 0.01, hi[1] + 0.05, hi[2] + 0.01]];
})();
export const FEMALE_BOX: Box = [[FEMALE_SPOT[0] - 0.14, FEMALE_SPOT[1] - 0.06, FEMALE_SPOT[2] - 0.12], [FEMALE_SPOT[0] + 0.14, FEMALE_SPOT[1] + 0.14, FEMALE_SPOT[2] + 0.1]];
export const EGGS_BOX: Box = boxAround(add(CLUSTER, [0, -0.01, 0]), 0.05, 0.035, 0.05);
export const PUPA_BOX: Box = boxAround(PUPA_MID, 0.05, PUPA_LEN * PUPA_S * 0.5 + 0.02, 0.05);
export const padBox = (i: number): Box => [[PAD_AT[i][0] - PAD_W / 2, Y - 0.01, PAD_AT[i][2] - PAD_D / 2], [PAD_AT[i][0] + PAD_W / 2, Y + 0.06, PAD_AT[i][2] + PAD_D / 2]];

/** what the camera frames (the lab chooses) */
export const SHOTS = {
  start: { target: [-0.1, Y + 0.42, -0.3] as V3, dist: 2.6, elev: 0.5, area: [[-0.95, BED_Y, -0.65], [0.95, BED_Y + 0.62, 0.15]] as Box },
  pair: { target: [-0.2, Y + 0.52, -0.45] as V3, dist: 1.7, elev: 0.32, area: [[-0.62, BED_Y + 0.34, -0.55], [0.14, BED_Y + 0.62, -0.35]] as Box },
  fert: { target: [CARD_AT[0], Y + CARD_H / 2, CARD_AT[2]] as V3, dist: 1.2, elev: 0.12, area: [[CARD_AT[0] - CARD_W / 2, Y, CARD_AT[2]], [CARD_AT[0] + CARD_W / 2, Y + CARD_H, CARD_AT[2] + 0.02]] as Box },
  leaf: { target: [0.36, BED_Y + 0.27, -0.33] as V3, dist: 1.45, elev: 0.1, side: -0.15, area: [[0.12, BED_Y + 0.12, -0.48], [0.6, BED_Y + 0.4, -0.2]] as Box },
  eat: { target: [0.36, BED_Y + 0.31, -0.34] as V3, dist: 1.4, elev: 0.75, side: -0.2, area: [[0.12, BED_Y + 0.24, -0.48], [0.6, BED_Y + 0.36, -0.2]] as Box },
  pupa: { target: [0.22, BED_Y + 0.28, -0.4] as V3, dist: 2.0, elev: 0.3, area: [[-0.12, BED_Y, -0.5], [0.62, BED_Y + 0.5, -0.25]] as Box },
  cut: { target: add(PUPA_MID, [0, 0.01, 0]), dist: 0.8, elev: 0.1, area: boxAround(PUPA_MID, 0.08, 0.13, 0.04) },
  out: { target: add(HANG, [-0.02, -0.13, 0.01]), dist: 0.95, elev: 0.15, area: boxAround(add(HANG, [-0.03, -0.13, 0.01]), 0.17, 0.15, 0.05) },
  emerge: { target: [-0.4, BED_Y + 0.34, -0.36] as V3, dist: 2.0, elev: 0.25, area: [[-0.9, BED_Y + 0.12, -0.5], [0.12, BED_Y + 0.52, -0.2]] as Box },
  sort: { target: [-0.05, Y + 0.25, 0.02] as V3, dist: 3.2, elev: 0.55, area: [[-0.98, Y, -0.65], [0.98, BED_Y + 0.55, 0.58]] as Box },
};
export type ShotName = keyof typeof SHOTS;
/** the room a screen leaves over its picture: 'full' a computer's, 'low' a phone held sideways (a short band between
 *  the step pill and the messages), 'tall' an upright phone (the tray and the sheet below) */
export type Fit = 'full' | 'low' | 'tall';
/** the 3D cut framed with room on the pupa's right for the names, and with the pupa high enough to stay clear of the
 *  messages and the buttons under the picture (on a phone, more of both) */
const cutArea = (left: number, right: number, up: number, down: number): Box =>
  [[PUPA_MID[0] - left, HANG[1] - down, PUPA_MID[2] - 0.01], [PUPA_MID[0] + right, HANG[1] + up, PUPA_MID[2] + 0.01]];
/** the fertilization card with room around it: above for the step pill and TẠM DỪNG, below for the messages and
 *  ▶ TIẾP TỤC */
const cardArea = (side: number, up: number, down: number): Box =>
  [[CARD_AT[0] - CARD_W / 2 - side, Y - down, CARD_AT[2]], [CARD_AT[0] + CARD_W / 2 + side, Y + CARD_H + up, CARD_AT[2] + 0.02]];
const FIT_SHOTS: Record<Fit, Partial<Record<ShotName, (typeof SHOTS)[ShotName]>>> = {
  full: { cut: { ...SHOTS.cut, area: cutArea(0.08, 0.2, 0.02, 0.25) } },
  low: { cut: { ...SHOTS.cut, area: cutArea(0.06, 0.27, -0.01, 0.28) }, fert: { ...SHOTS.fert, area: cardArea(0.09, 0.09, 0.11) } },
  tall: { cut: { ...SHOTS.cut, area: cutArea(0.07, 0.23, 0.03, 0.366) }, fert: { ...SHOTS.fert, area: cardArea(0, 0.157, 0.3) } },
};
/** a named view for the room there is */
export const shotFor = (name: ShotName, fit: Fit = 'full') => FIT_SHOTS[fit][name] ?? SHOTS[name];

// ---------------------------------------------------------------- the scene
const BIG_LEAVES = BITES_U.length + 1;
const SPARKS = 10;

export class Scene7 {
  readonly group: any;
  private m: Models;
  private leaves: any[] = [];
  private flies: { male: any; female: any; adult: any };
  private eggs = {} as Record<EggLook, any>;
  private segs: any[] = [];
  private skins: any[] = [];
  private food: any;
  private ruler: any;
  private pupae = {} as Record<PupaLook, any>;
  private parts = {} as Record<PartName, { dim: any; lit: any; dot: any }>;
  private fert: { pivot: any; sperm: any[]; egg: any; zygote: any };
  private pads: any[] = [];
  private cards: any[] = [];
  private sparks: any[] = [];
  private tmp: { m4: any; q: any; x: any; y: any; z: any };

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, garden, butterfly: B, common, cells } = m;
    const { THREE } = M;
    const g = (this.group = M.group());
    const sp = SPOTS[6];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;
    const put = (o: any, p: V3, s = 1) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(s); g.add(o); return o; };
    const hide = (o: any, p: V3 = [0, 0, 0], s = 1) => { put(o, p, s); o.visible = false; return o; };

    put(garden.gardenBed(1.9, 0.8), [0, Y, -0.25]);
    put(garden.hostPlant({ leaf: false }), PLANT);
    // the whole leaf shows from the start, as show() would make it: a reset's new group is then warmed up (one hidden
    // thing drawn per material) exactly as the first one was
    for (let b = 0; b < BIG_LEAVES; b++) this.leaves.push(b ? hide(garden.bigLeaf(b), PLANT) : put(garden.bigLeaf(b), PLANT));
    put(garden.perch(PERCH_W, PERCH_H), PERCH);
    put(garden.pinkFlower(FLOWER_H), FLOWER);

    const fly = (colour: string, s: number, female = false) => {
      const b = B.butterfly({ open: 0.6, colour, female });
      const holder = M.group(b);
      holder.userData.fly = b;
      return hide(holder, [0, 0, 0], s);
    };
    this.flies = { male: fly('#e5843f', MALE_S), female: fly('#f3c070', FEMALE_S, true), adult: fly('#e5843f', MALE_S) };

    const eggs = (o: any) => { const e = hide(B.eggs(o), CLUSTER, 1.3); e.rotation.x = Math.PI; return e; };
    this.eggs = { n3: eggs({ n: 3 }), n6: eggs({ n: 6 }), n10: eggs({ n: 10 }), full: eggs({}), dark1: eggs({ dark: 0.5 }), dark2: eggs({ dark: 1 }), shells: eggs({ shells: true }) };

    const larva = B.larva(NSEG);
    g.add(larva.root);
    this.segs = larva.segs;
    for (const s of this.segs) s.visible = false;
    this.skins = [0, 1, 2].map((j) => {
      const b = skinBody(j);
      return hide(B.caterpillar(b.p.map((p, i) => sub(p, mul(b.n[i], b.r[i] * 0.9))), { size: (0.095 * SIZES[j]) / 0.011, skin: true }));
    });
    this.food = hide(M.group(garden.freshLeaf()));
    this.ruler = hide(M.group(common.ruler(0.2)));

    this.pupae = {
      green: hide(B.pupa(), HANG, PUPA_S), see: hide(B.pupa({ see: true, parts: false }), HANG, PUPA_S),
      dark1: hide(B.pupa({ dark: 0.5 }), HANG, PUPA_S), dark2: hide(B.pupa({ dark: 1 }), HANG, PUPA_S),
      clear: hide(B.pupa({ adult: true }), HANG, PUPA_S), empty: hide(B.pupa({ empty: true }), HANG, PUPA_S),
    };
    for (const p of PART_NAMES) {
      this.parts[p] = {
        dim: hide(M.solid(B.pupaPart(p), 'solid'), HANG, PUPA_S), lit: hide(M.solid(B.pupaPart(p), 'bright'), HANG, PUPA_S),
        dot: hide(common.bead('#ffe27a', 0.0055), partAt(p)),
      };
    }

    const pivot = put(M.group(), CARD_AT);
    const paper = M.card('', { w: CARD_W, d: CARD_H });
    paper.position.set(0, 0, -CARD_H / 2);
    pivot.add(paper);
    const inCard = (o: any, x: number, h: number) => { o.position.set(x, 0.022, -h); pivot.add(o); return o; };
    const sperm = [0, 1, 2, 3].map((i) => { const s = inCard(cells.sperm({ s: 0.9, phase: (i * Math.PI) / 2 }), SPERM_FROM.x, SPERM_FROM.h); s.rotation.x = -Math.PI / 2; return s; });
    this.fert = { pivot, sperm, egg: inCard(cells.eggCell({ r: EGG.r }), EGG.x, EGG.h), zygote: inCard(cells.eggCell({ r: EGG.r, glow: true }), EGG.x, EGG.h) };
    pivot.visible = false;

    const cardText = TEXT.md.sort.cards;
    this.pads = PAD_AT.map((p, i) => hide(common.pad(i + 1, { w: PAD_W, d: PAD_D }), p));
    this.cards = PAD_AT.map((p, i) => hide(M.card(cardText[i], { w: 0.36, d: 0.15 }), add(p, [0, 0.011, -0.025])));
    this.sparks = Array.from({ length: SPARKS }, () => hide(M.solid([M.part(M.ball(0.008, 0), '#fff1b0')], 'bright', { cast: false })));
    this.tmp = { m4: new THREE.Matrix4(), q: new THREE.Quaternion(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
  }

  show(t: number, tl: Timeline) {
    this.showLeaf(t, tl);
    this.showFlies(t, tl);
    this.showFert(t, tl);
    this.showEggs(t, tl);
    this.showLarva(t, tl);
    this.showPupa(t, tl);
    this.showSorting(t, tl);
    this.showSparks(t, tl);
  }

  private showLeaf(t: number, tl: Timeline) {
    const g = tl.last('grow', t), k = g ? t - g.t0 : -1;
    const bites = k < 0 ? 0 : GROW.bites.filter((b) => k >= b).length;
    this.leaves.forEach((l, i) => (l.visible = i === bites));
    const f = tl.last<{ at: V3 }>('food', t), o = this.food;
    o.visible = false;
    if (!f) return;
    const kf = t - f.t0, gone = span(kf, DUR.food + 1.5, DUR.food + 6);
    if (gone >= 1) return;
    const land = ease(clamp(kf / DUR.food));
    o.visible = true;
    o.position.set(...add(f.data.at, [0, 0.003 + 0.25 * (1 - land), 0]));
    o.rotation.set(0, 0.6 + 1.6 * (1 - land), 0.25 * (1 - land));
    o.scale.setScalar(0.85 * (1 - 0.8 * gone));
  }

  private setFly(o: any, pose: BPose | null) {
    o.visible = !!pose;
    if (!pose) return;
    o.position.set(...pose.p);
    o.rotation.set(0, pose.yaw, 0);
    const b = o.userData.fly;
    b.rotation.set(pose.pitch, pose.roll, 0);
    this.m.butterfly.setWings(b, pose.open, pose.grow);
  }
  private showFlies(t: number, tl: Timeline) {
    this.setFly(this.flies.male, malePose(tl, t));
    this.setFly(this.flies.female, femalePose(tl, t));
    this.setFly(this.flies.adult, adultPose(tl, t));
  }

  private showFert(t: number, tl: Timeline) {
    const f = tl.last('fert', t), F = this.fert;
    F.pivot.visible = false;
    if (!f) return;
    const c = tl.last('cont', t), k = t - f.t0, kc = c ? progress(c, t) : 0;
    if (kc >= 1) return;
    F.pivot.visible = true;
    F.pivot.rotation.x = (Math.PI / 2) * ease(k / FERT.rise) * (1 - ease(kc));
    F.pivot.scale.setScalar(1 - 0.6 * kc);
    const swim = span(k, FERT.rise, FERT.swim), enter = span(k, FERT.swim, FERT.join);
    const x = SPERM_FROM.x + (EGG.x - EGG.r - 0.035 - SPERM_FROM.x) * ease(swim) + 0.05 * enter;
    const h = SPERM_FROM.h + (EGG.h - SPERM_FROM.h) * ease(swim) + 0.012 * Math.sin(k * 9) * (1 - swim);
    const phase = Math.floor(k * 12) % 4;
    F.sperm.forEach((s, i) => {
      s.visible = i === phase && k >= FERT.rise * 0.6 && enter < 1;
      s.position.set(x, 0.024, -h);
      s.scale.setScalar(1 - 0.7 * enter);
    });
    const glow = k >= FERT.join;
    F.egg.visible = !glow;
    F.zygote.visible = glow;
    F.zygote.scale.setScalar(1 + 0.15 * Math.sin(Math.PI * span(k, FERT.join, FERT.glow)));
  }

  private showEggs(t: number, tl: Timeline) {
    const look = eggLook(tl, t);
    for (const [k, o] of Object.entries(this.eggs)) o.visible = k === look;
  }

  private showLarva(t: number, tl: Timeline) {
    const b = larvaBody(tl, t), T = this.tmp;
    this.segs.forEach((s, i) => {
      s.visible = !!b;
      if (!b) return;
      T.x.set(...b.f[i]);
      T.y.set(...b.n[i]);
      T.z.crossVectors(T.x, T.y).normalize();
      T.y.crossVectors(T.z, T.x).normalize();
      T.m4.makeBasis(T.x, T.y, T.z);
      s.quaternion.setFromRotationMatrix(T.m4);
      const sh = b.shrink, c = bodyMid(b);
      s.position.set(...mix(c, b.p[i], sh));
      s.scale.setScalar(b.r[i] * sh);
    });
    // the skins of the three moults stay where they were left, until the pupa has formed
    const g = tl.last('grow', t), k = g ? t - g.t0 : -1;
    this.skins.forEach((s, j) => (s.visible = k >= GROW.moults[j]));
    // the ruler lies along the body while it is out
    const r = tl.last<{ on: boolean }>('ruler', t), o = this.ruler;
    o.visible = false;
    if (!r || !b || b.shrink < 1) return;
    const kr = progress(r, t), s = r.data.on ? pop(kr) : 1 - ease(kr);
    if (s <= 0.01) return;
    const rp = rulerPose(b);
    o.visible = true;
    o.position.set(...rp.from);
    T.x.set(...rp.dir);
    T.y.set(0, 1, 0);
    T.z.crossVectors(T.x, T.y).normalize();
    T.y.crossVectors(T.z, T.x).normalize();
    T.m4.makeBasis(T.x, T.y, T.z);
    o.quaternion.setFromRotationMatrix(T.m4);
    o.scale.setScalar(s);
  }

  private showPupa(t: number, tl: Timeline) {
    const look = pupaLook(tl, t);
    for (const [k, o] of Object.entries(this.pupae)) {
      o.visible = k === look?.look;
      if (o.visible) o.scale.setScalar(PUPA_S * look!.s);
    }
    const shown = partsShown(tl, t);
    const lit = shown ? tl.last<{ part: PartName }>('part', t) : undefined;
    for (const p of PART_NAMES) {
      const P = this.parts[p], on = lit?.data.part === p;
      P.dim.visible = shown && !on;
      P.lit.visible = shown && on;
      P.dot.visible = shown;
      P.dot.scale.setScalar(on ? 1.5 + 0.3 * Math.sin(Math.PI * clamp((t - lit!.t0) / DUR.part)) : 1);
    }
  }

  private showSorting(t: number, tl: Timeline) {
    const s = tl.last('sorting', t), k = s ? progress(s, t) : 0;
    this.pads.forEach((p) => { p.visible = !!s; p.scale.set(1, 1, 1).multiplyScalar(0.3 + 0.7 * pop(k)); });
    const placed = tl.all<{ card: number }>('sort').filter((e) => e.t0 <= t);
    this.cards.forEach((c, i) => {
      const e = placed.find((x) => x.data.card === i);
      c.visible = !!e;
      if (!e) return;
      const kk = progress(e, t), base = add(PAD_AT[i], [0, 0.011, -0.025]);
      c.position.set(base[0], base[1] + 0.2 * (1 - ease(kk)), base[2]);
      c.rotation.set(0, 0.5 * (1 - ease(kk)), 0);
    });
  }

  /** the sparkles: round the J as it turns into a pupa, over the pads at the end */
  private showSparks(t: number, tl: Timeline) {
    let c: V3 | null = null, k = 0, spread = 0.05;
    const g = tl.last('grow', t), f = tl.last('finish', t);
    if (f && t < f.t0 + f.dur) { c = [0, Y + 0.08, PAD_AT[0][2]]; k = t - f.t0; spread = 0.8; }
    else if (g) {
      const kg = t - g.t0;
      if (kg >= GROW.pupa[0] && kg < GROW.pupa[1]) { c = add(HANG, [0.02, -0.08, 0.01]); k = kg - GROW.pupa[0]; }
    }
    this.sparks.forEach((s, i) => {
      s.visible = false;
      if (!c) return;
      const ph = (k - i * 0.13) / 0.7;
      if (ph < 0 || ph > 2.4) return;
      const local = ph % 1, a = i * 2.39996, d = spread * (0.35 + 0.65 * ((i * 0.618) % 1));
      s.visible = true;
      s.position.set(c[0] + Math.cos(a) * d, c[1] + Math.sin(a * 1.7) * spread * 0.4 + local * 0.03, c[2] + Math.sin(a) * d * 0.4 + 0.02);
      s.scale.setScalar(Math.sin(Math.PI * local) * (spread > 0.1 ? 1.6 : 1));
    });
  }
}
