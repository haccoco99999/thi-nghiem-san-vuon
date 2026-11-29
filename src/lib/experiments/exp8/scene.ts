// Experiment 8 in 3D (PART 2, EXPERIMENT 8): the observation table in the garden with the boar (left) and the sow
// (right) facing each other; for the cells a soft purple backdrop, an area mat under each pig and a glass dish with a
// few sperm and an egg; then a view inside the mother on a purple backdrop: the big egg with ten sperm around it, one
// swims in and they join (the zygote); the zygote divides into a ball of cells and curls into an embryo; the embryo
// grows into a fetus in a pink bubble; the birth (back to the table: the sow and her newborn piglet); the piglet grows
// on a time bar (it walks steadier and starts eating), three piglets side by side for comparing, the young pig grows
// to an adult next to the sow; and eight stage cards set on numbered pads, the arrows lighting one after another.
// Everything is built in the constructor and hidden; show(t, tl) sets the picture for experiment time t from the event
// log only (pure: it can be called any number of times per frame). The pose functions are pure too and exported: the
// lab places its drop zones and the overlay its labels with them.
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import type { Box } from '$lib/world/pick';
import { SPOTS } from '$lib/world/garden';
import { progress, type Ev, type Timeline } from '$lib/core/clock';
import { fetusPoint, type FetusPart } from '$lib/models/cells';
import { reducedMotion } from '$lib/core/motion';
import TEXT from '$lib/content/exp8';

const Y = TABLE_Y;
/** the spot of the garden (its number) */
export const SPOT = 8;
/** the height of the view inside the mother (well above the table, so the table never shows in it) */
export const H = Y + 1.2;
/** the size of the adult pigs */
export const PIG_S = 1.25;

// ---------------------------------------------------------------- small helpers
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (k: number, a = 0, b = 1) => Math.min(b, Math.max(a, k));
export const ease = (k: number) => { k = clamp(k); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
const easeOut = (k: number) => 1 - (1 - clamp(k)) ** 3;
const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k) + 0.3 * Math.sin(k * Math.PI) * k);
/** k of the part [a, b] of an event (seconds from its start) */
const span = (k: number, a: number, b: number) => clamp((k - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** a value along marks: vals[i] at x = i, straight lines between */
const along = (vals: readonly number[], x: number) => {
  const i = clamp(Math.floor(x), 0, vals.length - 2);
  return lerp(vals[i], vals[i + 1], clamp(x - i));
};

// ---------------------------------------------------------------- timings (seconds)
export const DUR = {
  place: 0.8, identify: 0.9, set: 0.9, cell: 1.1, enter: 1.6, fert: 4.2, zygote: 0.8, intro: 1.6, part: 0.6, birth: 2.0,
  kitten: 0.7, region: 0.9, compareOn: 1.0, compare: 0.7, sort: 0.6, arrow: 0.45, finish: 4.2,
};
/** the fertilization: the sperm swims to the egg, its head goes in, the egg glows, the two join, the others fade */
export const FERT = { touch: 1.4, inside: 2.0, join: 2.8, fade: [1.6, 3.2] as const, caption: 3.0 };
/** the birth: the picture fades out, the scene changes (the camera cuts), it fades back in */
export const BIRTH = { out: 0.8, cut: 0.9, in: 1.0 };
/** a mark of a time bar: how long the picture takes to go (per mark of distance, and at most) */
export const STEP = { per: 1.5, min: 0.4, max: 3.0 };
export const stepDur = (d: number) => Math.min(STEP.max, Math.max(STEP.min, 0.3 + STEP.per * Math.abs(d)));

// ---------------------------------------------------------------- the phases the scene shows
/** the logic's phases (L.PH): what the scene shows is the phase of the last 'set' event */
export const PH = { place: 0, identify: 1, cells: 2, fertilize: 3, zygote: 4, embryo: 5, fetus: 6, kitten: 7, growth: 8, adult: 9, sort: 10, done: 11 } as const;
export type SetEv = { phase: number };
export function phaseAt(tl: Timeline, t: number): number {
  return tl.last<SetEv>('set', t)?.data.phase ?? PH.place;
}
export const inside = (ph: number) => ph >= PH.fertilize && ph <= PH.fetus;
export const withMother = (ph: number) => ph >= PH.kitten && ph <= PH.adult;

// ---------------------------------------------------------------- where things are (the spot's own frame)
export const MALE_AT: V3 = [-0.5, Y, 0];
export const FEMALE_AT: V3 = [0.5, Y, 0];
export const MALE_YAW = -0.25, FEMALE_YAW = Math.PI + 0.25;
/** a pig's box (an adult at the size s × PIG_S) */
export const pigBox = (at: V3, s = 1): Box => {
  const k = s * PIG_S;
  return [[at[0] - 0.33 * k, at[1], at[2] - 0.17 * k], [at[0] + 0.33 * k, at[1] + 0.34 * k, at[2] + 0.17 * k]];
};
export const MALE_BOX = pigBox(MALE_AT), FEMALE_BOX = pigBox(FEMALE_AT);
export const TABLE_BOX: Box = [[-1.15, Y, -0.6], [1.15, Y + 0.25, 0.62]];
/** the mats of the two areas (cells phase) and their boxes (the mat and the pig on it) */
export const MAT = { w: 0.86, d: 0.62 };
export const MALE_AREA_BOX: Box = [[MALE_AT[0] - MAT.w / 2, Y, -MAT.d / 2 + 0.02], [MALE_AT[0] + MAT.w / 2, Y + 0.45, MAT.d / 2 + 0.02]];
export const FEMALE_AREA_BOX: Box = [[FEMALE_AT[0] - MAT.w / 2, Y, -MAT.d / 2 + 0.02], [FEMALE_AT[0] + MAT.w / 2, Y + 0.45, MAT.d / 2 + 0.02]];
/** the glass dish with the cells, between the pigs at the front (a little up: its rim rests on the mats' corners) */
export const DISH_AT: V3 = [0, Y + 0.009, 0.5];
const DISH_R = 0.22;
export const SPERM_FROM: V3 = add(DISH_AT, [-0.07, 0.016, 0]);
export const EGG_FROM: V3 = add(DISH_AT, [0.1, 0.05, 0]);
/** where the cells go on their pig's mat */
export const SPERM_TO: V3 = [MALE_AT[0] + 0.3, Y + 0.014, 0.2];
export const EGG_TO: V3 = [FEMALE_AT[0] - 0.3, Y + 0.058, 0.2];
/** the sperm or the egg on the table (in the dish or on its pig's area): the magnifier's place */
export const cellBox = (p: V3, d = 0.075): Box => [[p[0] - d, p[1] - 0.05, p[2] - d], [p[0] + d, p[1] + 0.06, p[2] + d]];

/** inside the mother: the big egg (later the zygote, the embryo, the fetus) and the ten sperm around it */
export const EGG_AT: V3 = [0, H, 0];
export const EGG_R = 0.13;
export const SPERM_N = 10;
/** sperm i's place around the egg (facing the camera, its head toward the egg) */
export function ringAt(i: number): { p: V3; a: number } {
  const a = (i / SPERM_N) * Math.PI * 2 + 0.3, d = 0.31 + (i % 3) * 0.04;
  return { p: [EGG_AT[0] + Math.cos(a) * d, EGG_AT[1] + Math.sin(a) * d * 0.8, EGG_AT[2]], a };
}
/** close enough to the egg for a sperm let go there to reach it (none of the ten lies in it where it waits) */
export const NEAR_EGG_BOX: Box = [[-0.17, H - 0.17, -EGG_R], [0.17, H + 0.17, EGG_R]];
export const EGG_BOX: Box = [[-EGG_R, H - EGG_R, -EGG_R], [EGG_R, H + EGG_R, EGG_R]];
export const spermBox = (i: number): Box => { const p = ringAt(i).p; return [[p[0] - 0.05, p[1] - 0.05, -0.03], [p[0] + 0.05, p[1] + 0.05, 0.03]]; };
/** the embryo's stages along its bar (x 0..3): a cell, 2, 4, 8, 16, 32 cells, then the embryo curling (0.35, 0.7, 1) */
export const EMBRYO_STAGES = [
  { x: 0, n: 1 }, { x: 0.3, n: 2 }, { x: 0.6, n: 4 }, { x: 1, n: 8 }, { x: 1.4, n: 16 }, { x: 2, n: 32 },
  { x: 2.4, grow: 0.35 }, { x: 2.7, grow: 0.7 }, { x: 3, grow: 1 },
] as const;
export const embryoStage = (x: number) => { let k = 0; EMBRYO_STAGES.forEach((s, i) => { if (x >= s.x - 1e-6) k = i; }); return k; };
/** the fetus's growth and size along its bar (x 0..2) */
export const FETUS_GROW = [0.25, 0.6, 1] as const;
export const fetusScale = (x: number) => 1.25 + 0.28 * clamp(x, 0, 2);
export const BUBBLE_R = 0.33;
/** a part of the fetus at growth x of its bar (the hotspots) */
export function fetusPartAt(part: FetusPart, x = 2): V3 {
  const g = FETUS_GROW[Math.round(clamp(x, 0, 2))], s = fetusScale(x), p = fetusPoint(part, g);
  return [EGG_AT[0] + p[0] * s, EGG_AT[1] + p[1] * s, EGG_AT[2] + p[2] * s];
}
export const FETUS_BOX: Box = [[-0.26, H - 0.2, -0.12], [0.26, H + 0.22, 0.12]];

/** the newborn piglet and its mother (the sow keeps her place) */
export const KIT_AT: V3 = [-0.02, Y, 0.3];
export const KIT_YAW = -0.45;
/** the piglet's age (L.pig's "young", 1 newborn … 0 adult) along the growth bar (x 0..3) and the adult bar (x 0..2) */
export const GROW_YOUNG = [0.9, 0.8, 0.68, 0.52] as const;
export const ADULT_YOUNG = [0.52, 0.26, 0.04] as const;
/** where the piglet is at each mark of the growth bar (x, z, yaw): by its mother, following her, at its food, playing */
const GROW_AT: readonly [number, number, number][] = [[0.0, 0.3, -0.45], [-0.3, 0.32, -0.2], [-0.56, 0.22, 2.6], [-0.3, 0.14, -0.3]];
export const FOOD_AT: V3 = [-0.8, Y, 0.3];
const ADULT_AT: V3 = [-0.42, Y, 0.12];
/** the three piglets side by side (compare): newborn, 1 month, 2 months */
export const CMP_YOUNG = [1, 0.68, 0.52] as const;
export const CMP_AT: readonly V3[] = [[-0.6, Y, 0.16], [-0.05, Y, 0.16], [0.55, Y, 0.16]];
const CMP_YAW = -0.3;
/** the size of a pig of age young (L.pig's own scale) times the scene's */
export const pigSize = (young: number) => (1 - young * 0.62) * PIG_S;

/** the eight places of the stage cards: 1-4 left to right at the back, 5-8 right to left at the front */
export const SLOT = { w: 0.52, d: 0.3 };
export const slotAt = (i: number): V3 => (i < 4 ? [-0.93 + i * 0.62, Y, -0.3] : [-0.93 + (7 - i) * 0.62, Y, 0.32]);
export const slotBox = (i: number): Box => { const p = slotAt(i); return [[p[0] - SLOT.w / 2, Y, p[2] - SLOT.d / 2], [p[0] + SLOT.w / 2, Y + 0.03, p[2] + SLOT.d / 2]]; };

// ---------------------------------------------------------------- the camera's views
export const SHOTS = {
  start: { target: [0, Y + 0.16, 0.05] as V3, dist: 2.7, elev: 0.5, area: [[-0.95, Y, -0.3], [0.95, Y + 0.42, 0.42]] as Box },
  cells: { target: [0, Y + 0.1, 0.2] as V3, dist: 2.3, elev: 0.62, area: [[-0.93, Y, -0.32], [0.93, Y + 0.4, 0.74]] as Box },
  fert: { target: EGG_AT, dist: 2.2, elev: 0.06, fov: 24, area: [[-0.5, H - 0.42, -0.05], [0.5, H + 0.42, 0.05]] as Box },
  inside: { target: EGG_AT, dist: 1.7, elev: 0.06, fov: 24, area: [[-0.36, H - 0.35, -0.05], [0.36, H + 0.35, 0.05]] as Box },
  far: { target: EGG_AT, dist: 4.2, elev: 0.1, fov: 24, area: [[-0.8, H - 0.6, -0.05], [0.8, H + 0.6, 0.05]] as Box },
  table: { target: [0.12, Y + 0.12, 0.12] as V3, dist: 2.2, elev: 0.48, area: [[-0.9, Y, -0.28], [0.95, Y + 0.4, 0.46]] as Box },
  compare: { target: [0, Y + 0.1, 0.14] as V3, dist: 2.2, elev: 0.42, area: [[-0.88, Y, -0.05], [0.88, Y + 0.3, 0.34]] as Box },
  sort: { target: [0, Y, 0.02] as V3, dist: 3.3, elev: 0.95, area: [[-1.24, Y, -0.48], [1.24, Y + 0.05, 0.5]] as Box },
};
export type ShotName = keyof typeof SHOTS;

// ---------------------------------------------------------------- poses (pure: the lab and the overlay use them too)
/** the last event of a type that has started by t and matches */
function lastWhere<D>(tl: Timeline, type: string, t: number, ok: (d: D) => boolean): Ev<D> | undefined {
  for (let i = tl.events.length - 1; i >= 0; i--) {
    const e = tl.events[i];
    if (e.type === type && e.t0 <= t && ok(e.data as D)) return e as Ev<D>;
  }
  return undefined;
}
export type BarName = 'embryo' | 'fetus' | 'growth' | 'adult';
export type BarEv = { tl: BarName; from: number; to: number; intro?: boolean };
/** where a time bar's picture is at t (0 … its last mark), and how far its first mark's own showing has come */
export function barAt(tl: Timeline, name: BarName, t: number): { x: number; intro: number } {
  const e = lastWhere<BarEv>(tl, 'bar', t, (d) => d.tl === name);
  if (!e) return { x: 0, intro: 0 };
  const k = progress(e, t);
  if (e.data.intro) return { x: 0, intro: k };
  const first = tl.events.find((v) => v.type === 'bar' && v.data.tl === name && v.data.intro);
  return { x: e.data.from + (e.data.to - e.data.from) * ease(k), intro: first ? 1 : 0 };
}
/** whether an event of this type has started and run to its end by t */
const over = (tl: Timeline, type: string, t: number) => { const e = tl.last(type, t); return !!e && t >= e.t0 + e.dur; };

/** how long the sperm swim on (tails waving, a little drift and turn) after the dish or the ten come into sight or
 *  after a click on a cell, on a sperm or on the egg: under the 5 s of WCAG 2.2.2 from each, then they lie still */
export const SWIM_FOR = 4.5;
/** the windows [from, to] of experiment time in which the sperm swim, as known at t: from the 'set' of the cells or
 *  the fertilization phase (the ten once they have swum in) and from each click after it ('observe', 'stir'), each
 *  ending SWIM_FOR after its start; all cut where the fertilization begins (one swims in, the others fade) */
export function swimSpans(tl: Timeline, t: number): [number, number][] {
  const set = tl.last<SetEv>('set', t), ph = set?.data.phase;
  if (!set || (ph !== PH.cells && ph !== PH.fertilize)) return [];
  const cut = ph === PH.fertilize ? (tl.last('fert', t)?.t0 ?? Infinity) : Infinity;
  const out: [number, number][] = [[set.t0 + (ph === PH.fertilize ? DUR.enter : 0), set.t0 + SWIM_FOR]];
  for (const e of tl.events) if ((e.type === 'observe' || e.type === 'stir') && e.t0 >= set.t0 && e.t0 <= t) out.push([e.t0, e.t0 + SWIM_FOR]);
  return out.map(([a, b]): [number, number] => [a, Math.min(b, cut)]).filter(([a, b]) => b > a);
}
/** whether the sperm swim at t (never under reduced motion): the stage draws on meanwhile */
export const swimming = (tl: Timeline, t: number) => !reducedMotion() && swimSpans(tl, t).some(([a, b]) => t >= a && t < b);
/** the sperm's own clock: how long they have swum by t. It stands still between the windows (they lie still where
 *  they were, nothing jumps when they start again) and is 0 under reduced motion */
export function swimClock(tl: Timeline, t: number): number {
  if (reducedMotion()) return 0;
  let c = 0, end = -Infinity;
  for (const [a, b] of swimSpans(tl, t).sort((p, q) => p[0] - q[0])) {
    const from = Math.max(a, end), to = Math.min(b, t);
    if (to > from) c += to - from;
    end = Math.max(end, b);
  }
  return c;
}
/** a sperm's swim at its clock c: a small drift (dx, dy), a turn and the frame of its waving tail; all 0 at c = 0 */
export function swimPose(c: number, i: number, drift: number, turn: number) {
  const w = 1.3 + 0.23 * (i % 4);
  return {
    dx: drift * Math.sin(c * w), dy: drift * Math.sin(c * (w + 0.4)) * Math.cos(c * 0.7 + i),
    turn: turn * Math.sin(c * (w + 0.9)), tail: Math.floor(c * 6 + i) % 3,
  };
}

/** where the sperm (or the egg) of the cells phase is at t: in the dish, on its way (a hop), on its pig's area */
export function cellAt(tl: Timeline, t: number, cell: 'sperm' | 'egg'): V3 {
  const from = cell === 'sperm' ? SPERM_FROM : EGG_FROM, to = cell === 'sperm' ? SPERM_TO : EGG_TO;
  const e = lastWhere<{ cell: string }>(tl, 'cell', t, (d) => d.cell === cell);
  const k = e ? ease(progress(e, t)) : 0, p = mix(from, to, k);
  return [p[0], p[1] + Math.sin(k * Math.PI) * 0.16, p[2]];
}

type DishSperm = { h: any; v: any[]; x: number; z: number; a: number };

export type PigPose = { p: V3; yaw: number; young: number; s: number };
/** the single piglet (the newborn, growing, then young adult) for the phases with the mother */
export function pigletPose(tl: Timeline, t: number): PigPose | null {
  const ph = phaseAt(tl, t);
  if (!withMother(ph)) return null;
  let p: V3 = KIT_AT, yaw = KIT_YAW, young = 1;
  if (ph === PH.growth) {
    const b = barAt(tl, 'growth', t), x = b.x;
    young = b.intro < 1 ? lerp(1, GROW_YOUNG[0], ease(b.intro)) : along(GROW_YOUNG, x);
    const i = clamp(Math.floor(x), 0, 2), k = ease(clamp(x - i));
    const a = GROW_AT[i], c = GROW_AT[i + 1];
    p = b.intro < 1 ? mix(KIT_AT, [GROW_AT[0][0], Y, GROW_AT[0][1]], ease(b.intro)) : [lerp(a[0], c[0], k), Y, lerp(a[1], c[1], k)];
    yaw = b.intro < 1 ? lerp(KIT_YAW, GROW_AT[0][2], ease(b.intro)) : lerp(a[2], c[2], k);
  } else if (ph === PH.adult) {
    const b = barAt(tl, 'adult', t);
    young = along(ADULT_YOUNG, b.x);
    const end = GROW_AT[3];
    const k = ease(b.intro);
    p = b.intro < 1 ? mix([end[0], Y, end[1]], ADULT_AT, k) : ADULT_AT;
    yaw = b.intro < 1 ? lerp(end[2], -0.15, k) : -0.15;
  }
  // a small hop when the piglet is clicked
  const c = tl.last('kitten', t), kc = c ? span(t - c.t0, 0, DUR.kitten) : 1;
  if (ph === PH.kitten && kc < 1) p = add(p, [0, Math.sin(kc * Math.PI) * 0.03, 0]);
  return { p, yaw, young, s: pigSize(young) };
}
/** a point of a pig's body (its own frame scaled and turned into place): the eyes, the ears, the legs, the body */
export type Region = 'eyes' | 'ears' | 'legs' | 'body' | 'head' | 'top';
export function pigPoint(pose: PigPose, r: Region): V3 {
  const y = pose.young, legL = 0.07 * (1 - y * 0.2), headS = 1 + y * 0.35;
  const local: Record<Region, V3> = {
    eyes: [0.25 + y * 0.02, legL + 0.17, 0.045 * headS], ears: [0.21, legL + 0.2, 0.065], legs: [0.12, 0.04, 0.07],
    body: [-0.02, legL + 0.11, 0.1], head: [0.22, legL + 0.14, 0], top: [0, legL + 0.26 + y * 0.04, 0],
  };
  const q = local[r], s = pose.s, c = Math.cos(pose.yaw), sn = Math.sin(pose.yaw);
  // rotation.y = yaw: (x, z) → (x cos + z sin, -x sin + z cos)
  return [pose.p[0] + (q[0] * c + q[2] * sn) * s, pose.p[1] + q[1] * s, pose.p[2] + (-q[0] * sn + q[2] * c) * s];
}
export const REGIONS: Region[] = ['eyes', 'ears', 'legs', 'body'];
export const motherPose = (): PigPose => ({ p: FEMALE_AT, yaw: FEMALE_YAW, young: 0, s: PIG_S });
export const malePose = (): PigPose => ({ p: MALE_AT, yaw: MALE_YAW, young: 0, s: PIG_S });
export const cmpPose = (i: number): PigPose => ({ p: CMP_AT[i], yaw: CMP_YAW, young: CMP_YOUNG[i], s: pigSize(CMP_YOUNG[i]) });
export const pigletBox = (pose: PigPose): Box => {
  const k = pose.s;
  return [[pose.p[0] - 0.3 * k, Y, pose.p[2] - 0.2 * k], [pose.p[0] + 0.3 * k, Y + 0.34 * k, pose.p[2] + 0.2 * k]];
};
/** whether the three piglets stand side by side (after the last mark of the growth bar and a pause) */
export const comparing = (tl: Timeline, t: number) => phaseAt(tl, t) === PH.growth && !!tl.last('compareOn', t);

// ---------------------------------------------------------------- the scene
const YOUNGS = [1, 0.9, 0.8, 0.7, 0.6, 0.45, 0.3, 0.15, 0.05];
const SPARKS = 10;

export class Scene8 {
  readonly group: any;
  private m: Models;
  private pigs: { male: any; maleGlow: any; female: any; femaleGlow: any };
  private rings: { male: any; female: any };
  private piglets: any[] = [];
  private cmp: any[] = [];
  private frames: any[] = [];
  private food: any;
  private cellsSet: { backdrop: any; mats: any[]; dish: any; sperm: any; dishSperm: DishSperm[]; egg: any };
  private inside: { backdrop: any; egg: any; eggGlow: any; sperm: any[][]; dot: any; stages: any[]; bubble: any; fetus: any[]; marks: Record<string, any> };
  private regionDots: any[] = [];
  private pads: any[] = [];
  private cards: any[] = [];
  private arrows: any[] = [];
  private sparks: any[] = [];

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, animals, cells, common } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[SPOT - 1];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;
    const put = (o: any, p: V3, s = 1) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(s); g.add(o); return o; };
    const hide = (o: any, p: V3 = [0, 0, 0], s = 1) => { put(o, p, s); o.visible = false; return o; };
    const ring = (r: number) => M.solid([M.part(new M.THREE.TorusGeometry(r, 0.012, 5, 28), '#ffd34d', { r: [Math.PI / 2, 0, 0] }, { amount: 0.3 })], 'bright', { cast: false });

    this.pigs = {
      male: hide(animals.pig({ sex: 'boar', seed: 3 }), MALE_AT, PIG_S),
      maleGlow: hide(animals.pig({ sex: 'boar', seed: 3, glow: true }), MALE_AT, PIG_S),
      female: hide(animals.pig({ sex: 'sow', seed: 7 }), FEMALE_AT, PIG_S),
      femaleGlow: hide(animals.pig({ sex: 'sow', seed: 7, glow: true }), FEMALE_AT, PIG_S),
    };
    this.rings = { male: hide(ring(0.36), add(MALE_AT, [0, 0.006, 0])), female: hide(ring(0.36), add(FEMALE_AT, [0, 0.006, 0])) };

    // the cells: the backdrop behind the table, the two mats, the dish with the sperm and the egg
    const mat = (colour: string) => M.solid([M.part(M.box(MAT.w, 0.008, MAT.d), colour, { p: [0, 0.004, 0] }, { amount: 0.3 })], 'solid', { cast: false });
    // each of the dish's sperm with its tail in three places, shown one after another while they swim
    const spermGroup = M.group(), dishSperm: DishSperm[] = [];
    for (const [x, z, a, ph] of [[0.02, -0.045, 0.35, 0], [0.03, 0.045, -0.3, 1.6], [0, 0.0, 0.08, 3]] as const) {
      const v = [0, 1, 2].map((k) => {
        const s = cells.sperm({ s: 0.85, phase: ph + k * 2.1 });
        s.rotation.set(-Math.PI / 2, 0, 0);
        s.visible = k === 0;
        return s;
      });
      const h = M.group(...v);
      h.rotation.y = a;
      h.position.set(x, 0, z);
      spermGroup.add(h);
      dishSperm.push({ h, v, x, z, a });
    }
    this.cellsSet = {
      backdrop: hide(cells.backdrop(3.6, 1.7), [0, Y - 0.25, -0.9]),
      mats: [hide(mat('#cfe0ef'), [MALE_AT[0], Y, 0.02]), hide(mat('#f6d3dc'), [FEMALE_AT[0], Y, 0.02])],
      dish: hide(common.dish(DISH_R), DISH_AT),
      sperm: hide(spermGroup, SPERM_FROM),
      dishSperm,
      egg: hide(cells.eggCell({ r: 0.05 }), EGG_FROM),
    };

    // inside the mother
    const egg = hide(cells.eggCell({ r: EGG_R }), EGG_AT), eggGlow = hide(cells.eggCell({ r: EGG_R, glow: true }), EGG_AT);
    const sperm = Array.from({ length: SPERM_N }, (_, i) => [0, 1, 2].map((v) => hide(cells.sperm({ s: 1, phase: v * 2.1 + i }))));
    const stages = EMBRYO_STAGES.map((s) => hide('n' in s ? cells.cellBall(s.n, EGG_R) : cells.embryo(s.grow), EGG_AT, 'n' in s ? 1 : 1.45));
    const bubble = hide(cells.bubble(M.group(), BUBBLE_R), EGG_AT);
    const fetus = FETUS_GROW.map((gr) => hide(cells.fetus(gr), EGG_AT));
    const marks: Record<string, any> = {};
    for (const p of ['head', 'body', 'legs', 'tail', 'ears'] as FetusPart[]) marks[p] = hide(common.bead('#ffe27a', 0.012), fetusPartAt(p));
    this.inside = {
      backdrop: hide(cells.backdrop(7, 4.4), [0, H - 2.2, -0.75]), egg, eggGlow, sperm,
      dot: hide(common.bead('#fff1b0', 0.014), EGG_AT), stages, bubble, fetus, marks,
    };

    // the piglet at its ages, the three for comparing with their size frames, its food
    // (a model's own size for its age is replaced by the scale set here: pigSize(young) holds both)
    this.piglets = YOUNGS.map((y, i) => hide(animals.pig({ sex: 'boar', young: y, seed: 11 + i }), KIT_AT, pigSize(y)));
    this.cmp = CMP_YOUNG.map((y, i) => hide(animals.pig({ sex: 'boar', young: y, seed: 21 + i }), CMP_AT[i], pigSize(y)));
    this.frames = CMP_YOUNG.map((y, i) => {
      const s = pigSize(y), L = 0.62 * s, Hh = 0.36 * s, W = 0.34 * s, e = 0.006, parts: any[] = [];
      for (const z of [-W / 2, W / 2]) {
        parts.push(M.part(M.box(L, e, e), '#ffd34d', { p: [0, 0, z] }), M.part(M.box(L, e, e), '#ffd34d', { p: [0, Hh, z] }));
        for (const x of [-L / 2, L / 2]) parts.push(M.part(M.box(e, Hh, e), '#ffd34d', { p: [x, Hh / 2, z] }));
      }
      for (const x of [-L / 2, L / 2]) for (const yy of [0, Hh]) parts.push(M.part(M.box(e, e, W), '#ffd34d', { p: [x, yy, 0] }));
      const f = hide(M.solid(parts, 'bright', { cast: false }), add(CMP_AT[i], [0, 0.002, 0]));
      f.rotation.y = CMP_YAW;
      return f;
    });
    this.food = hide(common.foodTray({ w: 0.2 }), FOOD_AT);
    this.regionDots = REGIONS.map(() => hide(ring(0.03)));

    // the sorting: pads, cards and arrows
    const cardText = TEXT.md.sort.cards;
    this.pads = cardText.map((_, i) => hide(common.pad(i + 1, { w: SLOT.w, d: SLOT.d }), slotAt(i)));
    this.cards = cardText.map((c, i) => hide(M.card(c, { num: i + 1, w: SLOT.w - 0.02, d: SLOT.d - 0.02 }), add(slotAt(i), [0, 0.012, 0])));
    // an arrow stands at its start (common.arrow places it): it grows out of there
    this.arrows = cardText.slice(0, 7).map((_, i) => {
      const a = slotAt(i), b = slotAt(i + 1), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
      const o = common.arrow([a[0] + ux * 0.29, a[2] + uz * 0.17], [b[0] - ux * 0.29, b[2] - uz * 0.17], M.COL.accent, Y + 0.014);
      g.add(o);
      o.visible = false;
      return o;
    });
    this.sparks = Array.from({ length: SPARKS }, () => hide(M.solid([M.part(M.ball(0.01, 0), '#fff1b0')], 'bright', { cast: false })));
  }

  show(t: number, tl: Timeline) {
    const ph = phaseAt(tl, t);
    this.showPigs(t, tl, ph);
    this.showCells(t, tl, ph);
    this.showInside(t, tl, ph);
    this.showPiglet(t, tl, ph);
    this.showSort(t, tl, ph);
  }

  private showPigs(t: number, tl: Timeline, ph: number) {
    const P = this.pigs;
    for (const who of ['male', 'female'] as const) {
      const base = P[who], glow = who === 'male' ? P.maleGlow : P.femaleGlow, at = who === 'male' ? MALE_AT : FEMALE_AT;
      const yaw = who === 'male' ? MALE_YAW : FEMALE_YAW;
      const placed = tl.events.find((e) => e.type === 'place' && e.data.who === who && e.t0 <= t);
      // the boar stays for the table and the cells; the sow also as the mother
      const shown = !!placed && (ph <= PH.cells || (who === 'female' && withMother(ph) && !comparing(tl, t)));
      base.visible = glow.visible = false;
      this.rings[who].visible = false;
      if (!shown) continue;
      const k = progress(placed, t), drop = ph <= PH.identify ? 1 - easeOut(span(k, 0, 0.7)) : 0;
      const bounce = ph <= PH.identify && k > 0.7 && k < 1 ? Math.sin(span(k, 0.7, 1) * Math.PI) * 0.015 : 0;
      const id = ph <= PH.cells ? lastWhere<{ who: string }>(tl, 'identify', t, (d) => d.who === who) : undefined;
      const ki = id ? span(t - id.t0, 0, DUR.identify) : 1;
      const o = id && ki < 1 ? glow : base;
      o.visible = true;
      o.position.set(at[0], at[1] + drop * 0.35 + bounce, at[2]);
      o.rotation.y = yaw;
      o.scale.setScalar(PIG_S * (id && ki < 1 ? 1 + 0.05 * Math.sin(ki * Math.PI) : 1));
      if (id) {
        const r = this.rings[who];
        r.visible = true;
        r.scale.setScalar(1 + 0.25 * (1 - easeOut(ki)));
      }
    }
  }

  private showCells(t: number, tl: Timeline, ph: number) {
    const C = this.cellsSet, on = ph === PH.cells;
    for (const o of [C.backdrop, ...C.mats, C.dish, C.sperm, C.egg]) o.visible = on;
    if (!on) return;
    const set = tl.last<SetEv>('set', t), k = set ? easeOut(span(t - set.t0, 0, DUR.set)) : 1;
    C.backdrop.scale.set(1, lerp(0.2, 1, k), 1);
    for (const o of [...C.mats, C.dish]) o.scale.setScalar(lerp(0.6, 1, k));
    const move = (o: any, cell: 'sperm' | 'egg') => {
      const p = cellAt(tl, t, cell);
      o.position.set(p[0], p[1], p[2]);
      const obs = lastWhere<{ cell: string }>(tl, 'observe', t, (d) => d.cell === cell), ko = obs ? span(t - obs.t0, 0, 0.6) : 1;
      o.scale.setScalar(k * (1 + 0.25 * Math.sin(ko * Math.PI)));
    };
    move(C.sperm, 'sperm');
    move(C.egg, 'egg');
    // the dish's sperm swim a moment: tails waving, a little turn and drift (their own clock, none under reduced motion)
    const c = swimClock(tl, t);
    C.dishSperm.forEach((d, j) => {
      const s = swimPose(c, j, 0.01, 0.3);
      d.v.forEach((o, k) => (o.visible = k === s.tail));
      d.h.rotation.y = d.a + s.turn;
      d.h.position.set(d.x + s.dx, 0, d.z + s.dy);
    });
  }

  private showInside(t: number, tl: Timeline, ph: number) {
    const I = this.inside, on = inside(ph);
    I.backdrop.visible = on;
    for (const o of [I.egg, I.eggGlow, I.dot, I.bubble, ...I.stages, ...I.fetus, ...Object.values(I.marks)]) o.visible = false;
    for (const v of I.sperm) for (const o of v) o.visible = false;
    for (const s of this.sparks) s.visible = false;
    if (!on) return;
    const set = tl.last<SetEv>('set', t);
    const fert = tl.last<{ i: number }>('fert', t), kf = fert ? t - fert.t0 : -1;
    if (ph === PH.fertilize || (ph === PH.zygote && !over(tl, 'fert', t))) {
      // the egg, the ten sperm: they swim in to their places when the view opens, swim there a moment, then lie still
      const enter = ph === PH.fertilize && set ? t - set.t0 : 99;
      const glowing = fert && kf >= FERT.touch, c = swimClock(tl, t);
      (glowing ? I.eggGlow : I.egg).visible = true;
      for (let i = 0; i < SPERM_N; i++) {
        const r = ringAt(i);
        let p = r.p, s = 1, moving = enter < DUR.enter, free = 1;
        const ke = easeOut(span(enter, 0, DUR.enter));
        if (ke < 1) p = mix([EGG_AT[0] + Math.cos(r.a) * 0.75, EGG_AT[1] + Math.sin(r.a) * 0.6, 0], r.p, ke);
        if (fert) {
          if (i === fert.data.i) {
            const kt = ease(span(kf, 0, FERT.touch)), ki = ease(span(kf, FERT.touch, FERT.inside));
            const edge: V3 = [EGG_AT[0] + Math.cos(r.a) * (EGG_R * 1.25 + 0.02), EGG_AT[1] + Math.sin(r.a) * (EGG_R * 1.25 + 0.02), 0];
            const inn: V3 = [EGG_AT[0] + Math.cos(r.a) * EGG_R * 0.75, EGG_AT[1] + Math.sin(r.a) * EGG_R * 0.75, 0];
            p = kf < FERT.touch ? mix(r.p, edge, kt) : mix(edge, inn, ki);
            moving = kf < FERT.inside;
            // the drift it had when it was let go goes as it swims straight to the egg
            free = 1 - kt;
            s = 1 - span(kf, FERT.inside, FERT.join);
          } else {
            const kd = span(kf, FERT.fade[0], FERT.fade[1]);
            p = mix(r.p, [EGG_AT[0] + Math.cos(r.a) * 0.9, EGG_AT[1] + Math.sin(r.a) * 0.75, 0], ease(kd));
            s = 1 - kd;
          }
        }
        if (s <= 0.01) continue;
        // in place they swim a moment (tails, a little drift and turn), then lie still where they are
        const sw = swimPose(c, i, 0.01 * free, 0.12 * free), o = I.sperm[i][moving ? Math.floor(t * 8 + i) % 3 : sw.tail];
        o.visible = true;
        o.position.set(p[0] + sw.dx, p[1] + sw.dy, p[2] + 0.02);
        o.rotation.set(0, 0, r.a + Math.PI + sw.turn);
        o.scale.setScalar(s);
      }
      // the sperm's nucleus goes to the egg's: the two join
      if (fert && kf >= FERT.inside && kf < FERT.join + 0.4) {
        const r = ringAt(fert.data.i), kj = ease(span(kf, FERT.inside, FERT.join));
        const from: V3 = [EGG_AT[0] + Math.cos(r.a) * EGG_R * 0.7, EGG_AT[1] + Math.sin(r.a) * EGG_R * 0.7, EGG_R * 0.3];
        const to: V3 = [EGG_AT[0] + EGG_R * 0.25, EGG_AT[1] + EGG_R * 0.3, EGG_R * 0.62];
        const p = mix(from, to, kj);
        I.dot.visible = true;
        I.dot.position.set(p[0], p[1], p[2] + 0.02);
        I.dot.scale.setScalar(1 + 1.5 * Math.sin(span(kf, FERT.join, FERT.join + 0.4) * Math.PI));
      }
      if (fert) this.burst(EGG_AT, span(kf, FERT.join, FERT.join + 1.0), EGG_R * 1.3);
      return;
    }
    if (ph === PH.zygote) {
      I.eggGlow.visible = true;
      const z = tl.last('zygote', t), kz = z ? span(t - z.t0, 0, DUR.zygote) : 1;
      I.eggGlow.scale.setScalar(1 + 0.08 * Math.sin(kz * Math.PI));
      return;
    }
    if (ph === PH.embryo) {
      const b = barAt(tl, 'embryo', t), i = embryoStage(b.x), st = I.stages[i];
      st.visible = true;
      const base = 'n' in EMBRYO_STAGES[i] ? 1 : 1.45;
      st.scale.setScalar(base * (1 + 0.04 * b.x) * (b.intro < 1 ? 1 + 0.06 * Math.sin(b.intro * Math.PI) : 1));
      return;
    }
    // the fetus in its bubble
    const b = barAt(tl, 'fetus', t), x = b.x, gi = Math.round(clamp(x, 0, 2));
    I.bubble.visible = true;
    const kin = b.intro < 1 ? easeOut(b.intro) : 1;
    I.bubble.scale.setScalar(lerp(0.4, 1, kin));
    if (b.intro < 0.5) {
      const st = I.stages[I.stages.length - 1];
      st.visible = true;
      st.scale.setScalar(1.45 * (1 - b.intro * 1.2));
    }
    const f = I.fetus[gi];
    f.visible = b.intro >= 0.4;
    f.scale.setScalar(fetusScale(x) * easeOut(span(b.intro, 0.4, 1)));
    for (const p of ['head', 'body', 'legs', 'tail', 'ears'] as FetusPart[]) {
      const e = lastWhere<{ part: string }>(tl, 'part', t, (d) => d.part === p);
      if (!e) continue;
      const o = I.marks[p], kp = span(t - e.t0, 0, DUR.part);
      o.visible = true;
      const q = fetusPartAt(p, x);
      o.position.set(q[0], q[1], q[2] + 0.06);
      o.scale.setScalar(1 + 0.8 * Math.sin(kp * Math.PI));
    }
  }

  /** a few bright balls spreading from p (k 0..1), then gone */
  private burst(p: V3, k: number, r: number) {
    if (k <= 0 || k >= 1) return;
    this.sparks.forEach((s, i) => {
      const a = (i / SPARKS) * Math.PI * 2, d = r + easeOut(k) * 0.12;
      s.visible = true;
      s.position.set(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, p[2] + 0.05);
      s.scale.setScalar(1 - k);
    });
  }

  private showPiglet(t: number, tl: Timeline, ph: number) {
    for (const o of [...this.piglets, ...this.cmp, ...this.frames, this.food, ...this.regionDots]) o.visible = false;
    const pose = pigletPose(tl, t);
    if (!pose) return;
    if (comparing(tl, t)) {
      const on = tl.last('compareOn', t)!, ko = easeOut(span(t - on.t0, 0, DUR.compareOn));
      this.cmp.forEach((o, i) => {
        const e = lastWhere<{ i: number }>(tl, 'compare', t, (d) => d.i === i), kc = e ? span(t - e.t0, 0, DUR.compare) : 1;
        o.visible = true;
        o.position.set(CMP_AT[i][0], CMP_AT[i][1] + (e ? Math.sin(kc * Math.PI) * 0.03 : 0), CMP_AT[i][2]);
        o.rotation.y = CMP_YAW;
        o.scale.setScalar(pigSize(CMP_YOUNG[i]) * ko * (e ? 1 + 0.08 * Math.sin(kc * Math.PI) : 1));
        this.frames[i].visible = !!e;
        if (e) this.frames[i].scale.setScalar(easeOut(kc * 1.6));
      });
      return;
    }
    // the prebuilt age nearest to the piglet's, sized to its exact age
    let best = 0;
    YOUNGS.forEach((y, i) => { if (Math.abs(y - pose.young) < Math.abs(YOUNGS[best] - pose.young)) best = i; });
    const o = this.piglets[best], set = tl.last<SetEv>('set', t);
    const born = ph === PH.kitten && set ? easeOut(span(t - set.t0, BIRTH.cut, BIRTH.cut + 0.6)) : 1;
    o.visible = true;
    o.position.set(pose.p[0], pose.p[1], pose.p[2]);
    o.rotation.y = pose.yaw;
    o.scale.setScalar(pose.s * lerp(0.7, 1, born));
    // its food tray from 2 weeks on
    if (ph === PH.growth) {
      const x = barAt(tl, 'growth', t).x;
      if (x >= 0.9) {
        this.food.visible = true;
        this.food.scale.setScalar(easeOut(span(x, 0.9, 1.2)));
      }
    }
    // the regions of the newborn under the magnifier: one after another
    const rg = ph === PH.kitten ? tl.last('regions', t) : undefined;
    if (rg) {
      const kr = t - rg.t0;
      REGIONS.forEach((r, i) => {
        if (kr < i * DUR.region) return;
        const d = this.regionDots[i], q = pigPoint(pose, r), kk = span(kr - i * DUR.region, 0, DUR.region);
        d.visible = true;
        d.position.set(q[0], q[1], q[2]);
        d.scale.setScalar(1 + 0.6 * (1 - easeOut(kk)));
      });
    }
  }

  private showSort(t: number, tl: Timeline, ph: number) {
    const on = ph >= PH.sort;
    for (const o of [...this.pads, ...this.cards, ...this.arrows]) o.visible = false;
    if (!on) return;
    const set = tl.last<SetEv>('set', t), k = set ? easeOut(span(t - set.t0, 0, DUR.set)) : 1;
    this.pads.forEach((p, i) => {
      p.visible = true;
      p.scale.setScalar(lerp(0.5, 1, easeOut(span(k * 1.4 - i * 0.05, 0, 1))));
    });
    this.cards.forEach((c, i) => {
      const e = lastWhere<{ card: number }>(tl, 'sort', t, (d) => d.card === i);
      if (!e) return;
      const kc = easeOut(progress(e, t)), p = slotAt(i);
      c.visible = true;
      c.position.set(p[0], p[1] + 0.012 + (1 - kc) * 0.25, p[2] + (1 - kc) * 0.2);
    });
    const fin = tl.last('finish', t);
    if (!fin) return;
    this.arrows.forEach((a, i) => {
      const ka = span(t - fin.t0, 0.3 + i * DUR.arrow, 0.3 + (i + 1) * DUR.arrow);
      if (ka <= 0) return;
      a.visible = true;
      a.scale.setScalar(pop(ka));
    });
  }
}

/** a short word for each phase (for the browser tests' notes) */
export const SET_NAMES = TEXT.md.steps;
