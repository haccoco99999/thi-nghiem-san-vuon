// Experiment 4 in 3D (PART 2, EXPERIMENT 4): the white lab rat on the observation table. It lands and sniffs; for the
// gas exchange it turns side-on and its skin turns see-through (airway, lungs, stomach, bladder inside), with O₂ and
// CO₂ molecules floating around it; one O₂ travels in through the nose and the airway to the lungs, one CO₂ travels
// out. For water, food and waste it walks to the food tray and eats, to the bowl and drinks; time passes (the light
// dims and brightens three times), it walks back and rests, and leaves droppings and a small puddle behind it. At the
// end it hops and six streams of beads run at once; the replay runs them one after another.
// Everything is built in the constructor and hidden; show(t, tl) sets the picture for experiment time t from the
// event log only (pure: it can be called any number of times per frame).
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import { SPOTS } from '$lib/world/garden';
import { progress, type Ev, type Timeline } from '$lib/core/clock';
import { AIRWAY, RAT_PTS, RAT_S, beads, createRat, droppings, puddle, shade, type Rat } from './models';

const Y = TABLE_Y;
export type Pose = { x: number; z: number; yaw: number };
export type Gas = 'o2' | 'co2';
/** the six exchanges, in the replay's order (PART 2: O₂ in, CO₂ out, water in, food in, waste out, urine out) */
export const FLOWS = ['o2', 'co2', 'water', 'food', 'waste', 'urine'] as const;
export type Flow = (typeof FLOWS)[number];
/** the draggable molecules: the O₂ and the CO₂ floating in the air, the CO₂ that appears in the lungs */
export type MolId = 'o2' | 'co2air' | 'co2';

/** where things stand on the table (the spot's own frame) */
export const HOME: Pose = { x: -0.12, z: 0.0, yaw: -0.3 };
/** side-on for the gas exchange: the rat's nose to the right of the picture */
export const SIDE: Pose = { x: HOME.x, z: HOME.z, yaw: 0 };
export const FOOD_AT: V3 = [0.52, Y, 0.17];
export const BOWL_AT: V3 = [0.5, Y, -0.2];
const NOSE_X = RAT_PTS.nose[0] * RAT_S;
/** eating and drinking: the nose just over the edge of the tray (0.22 wide) and of the bowl (radius 0.08) */
export const EAT: Pose = { x: FOOD_AT[0] - 0.11 + 0.035 - NOSE_X, z: FOOD_AT[2], yaw: 0 };
export const DRINK: Pose = { x: BOWL_AT[0] - 0.08 + 0.035 - NOSE_X, z: BOWL_AT[2], yaw: 0 };
/** behind the resting rat: the droppings and the puddle */
export const DROP_AT: V3 = [-0.54, Y, 0.07];
export const PUDDLE_AT: V3 = [-0.45, Y, 0.25];

/** seconds of experiment time */
export const DUR = {
  place: 1.0, view: 0.9, o2: 2.8, co2: 2.2, float: 0.7, tool: 0.6, eat: 3.0, drink: 2.4,
  later: 4.8, flowLine: 1.8, waste: 0.6, urine: 0.9, hop: 1.4, finish: 9, seg: 3.6,
};
/** walking speed (table units per second) and the turn at each end */
const SPEED = 0.32;
export const walkDur = (a: Pose, b: Pose) => Math.max(0.5, Math.hypot(b.x - a.x, b.z - a.z) / SPEED + 0.35);

// the gas view: the rat side-on at SIDE; molecules in the air around it
const ratAt = (pose: Pose, p: V3): V3 => {
  const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw), x = p[0] * RAT_S, z = p[2] * RAT_S;
  return [pose.x + x * c + z * s, Y + p[1] * RAT_S, pose.z - x * s + z * c];
};
export const NOSE = ratAt(SIDE, RAT_PTS.nose);
/** the lung on the camera's side (the O₂ ends there, the CO₂ starts there) */
export const LUNG = ratAt(SIDE, [RAT_PTS.lungs[0], RAT_PTS.lungs[1], RAT_PTS.lungs[2] + 0.012]);
/** the draggable molecules' places */
export const MOL_AT: Record<MolId, V3> = {
  o2: [NOSE[0] + 0.24, NOSE[1] + 0.13, 0.05],
  co2air: [-0.5, Y + 0.27, 0.04],
  co2: [LUNG[0], LUNG[1], LUNG[2] + 0.02],
};
/** where the CO₂ goes out to (it stays in the air) */
const CO2_OUT: V3 = [NOSE[0] + 0.22, Y + 0.32, 0.02];
/** the molecules that only float (decoration): kind and place */
const DECOR: { kind: 'O2' | 'CO2'; at: V3 }[] = [
  { kind: 'O2', at: [0.62, Y + 0.12, -0.06] },
  { kind: 'O2', at: [-0.26, Y + 0.36, -0.05] },
  { kind: 'CO2', at: [0.14, Y + 0.38, -0.08] },
  { kind: 'O2', at: [-0.66, Y + 0.16, -0.02] },
];
/** the rat's body as a box (the gas view's drop zone and the hotspot), for a pose */
export function ratBox(pose: Pose): [V3, V3] {
  const pts = [[-0.24, 0, -0.08], [0.29, 0, -0.08], [-0.24, 0, 0.08], [0.29, 0, 0.08]].map((p) => ratAt(pose, p as V3));
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]);
  return [[Math.min(...xs), Y, Math.min(...zs)], [Math.max(...xs), Y + 0.19 * RAT_S, Math.max(...zs)]];
}

// the six streams at the end (and in the replay): from, to, and how high the path arcs
const MOUTH = ratAt(HOME, RAT_PTS.mouth), NOSE_HOME = ratAt(HOME, RAT_PTS.nose), REAR = ratAt(HOME, RAT_PTS.rear);
export const STREAMS: Record<Flow, { from: V3; to: V3; lift: number; colour: string }> = {
  o2: { from: [NOSE_HOME[0] + 0.34, NOSE_HOME[1] + 0.3, NOSE_HOME[2] + 0.06], to: NOSE_HOME, lift: 0.04, colour: '#e9684a' },
  co2: { from: NOSE_HOME, to: [NOSE_HOME[0] + 0.12, NOSE_HOME[1] + 0.42, NOSE_HOME[2] - 0.12], lift: 0.05, colour: '#3e4a55' },
  water: { from: [BOWL_AT[0], Y + 0.05, BOWL_AT[2]], to: MOUTH, lift: 0.16, colour: '#5aa9d6' },
  food: { from: [FOOD_AT[0], Y + 0.05, FOOD_AT[2]], to: MOUTH, lift: 0.16, colour: '#d9a441' },
  waste: { from: REAR, to: [DROP_AT[0], Y + 0.02, DROP_AT[2]], lift: 0.1, colour: '#7a5a40' },
  urine: { from: REAR, to: [PUDDLE_AT[0], Y + 0.01, PUDDLE_AT[2]], lift: 0.1, colour: '#e3c64e' },
};
const BEADS = 7;
const bez = (a: V3, b: V3, lift: number, f: number): V3 => {
  const c: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + lift, (a[2] + b[2]) / 2], u = 1 - f;
  return [0, 1, 2].map((i) => u * u * a[i] + 2 * u * f * c[i] + f * f * b[i]) as V3;
};
/** where each stream's short label goes: above the middle of its path; the urine's hangs under the puddle (over it,
 *  it would touch the waste's) */
export const streamLabelAt = (f: Flow): V3 => {
  if (f === 'urine') return LABEL_AT.urine;
  const s = STREAMS[f], p = bez(s.from, s.to, s.lift, 0.5);
  return [p[0], p[1] + 0.05, p[2]];
};
/** where the droppings' and the puddle's labels go: the first stands on its point, the second hangs from the front
 *  edge of the puddle */
export const LABEL_AT = { waste: [DROP_AT[0], Y + 0.08, DROP_AT[2]] as V3, urine: [PUDDLE_AT[0], Y, PUDDLE_AT[2] + 0.05] as V3 };
/** over the rat (the replay's sentence) */
export const OVER_RAT: V3 = [HOME.x + 0.05, Y + 0.42, HOME.z];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a pop with a small overshoot: 0 → 1 */
const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k) + 0.3 * Math.sin(k * Math.PI) * k);
const angLerp = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** a point along a polyline, f from 0 to 1 */
function along(pts: V3[], f: number): V3 {
  const len: number[] = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const L = len[len.length - 1] * clamp(f);
  for (let i = 1; i < pts.length; i++) if (L <= len[i]) return lerp3(pts[i - 1], pts[i], (L - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]));
  return pts[pts.length - 1];
}
/** the O₂'s way in and the CO₂'s way out */
const AIR_IN: V3[] = [MOL_AT.o2, [NOSE[0] + 0.05, NOSE[1] + 0.01, 0], ...AIRWAY.map((p) => ratAt(SIDE, p)), LUNG];
const AIR_OUT: V3[] = [MOL_AT.co2, ...[...AIRWAY].reverse().map((p) => ratAt(SIDE, p)), [NOSE[0] + 0.06, NOSE[1] + 0.03, 0.01], CO2_OUT];

/** the rat's pose at time t: the walks move it, the gas view turns it side-on */
export function poseAt(tl: Timeline, t: number): Pose {
  const w = tl.last<{ from: Pose; to: Pose }>('walk', t);
  let p: Pose = HOME;
  if (w) {
    const k = progress(w, t), { from, to } = w.data;
    const dir = Math.hypot(to.x - from.x, to.z - from.z) > 0.01 ? Math.atan2(-(to.z - from.z), to.x - from.x) : to.yaw;
    const turnIn = clamp(k / 0.22), turnOut = clamp((k - 0.78) / 0.22), move = easeInOut(clamp((k - 0.12) / 0.76));
    const yaw = k < 0.5 ? angLerp(from.yaw, dir, easeInOut(turnIn)) : angLerp(dir, to.yaw, easeInOut(turnOut));
    p = { x: lerp(from.x, to.x, move), z: lerp(from.z, to.z, move), yaw };
  }
  const v = tl.last<{ see: boolean }>('view', t);
  if (v) {
    const k = easeInOut(progress(v, t)), side = v.data.see ? k : 1 - k;
    if (side > 0) p = { x: p.x, z: p.z, yaw: angLerp(p.yaw, SIDE.yaw, side) };
  }
  return p;
}
/** how see-through the rat is at time t (0: white fur, 1: see-through) */
export function seeAt(tl: Timeline, t: number) {
  const v = tl.last<{ see: boolean }>('view', t);
  if (!v) return 0;
  const k = clamp((progress(v, t) - 0.35) / 0.65);
  return v.data.see ? k : 1 - clamp(progress(v, t) / 0.6);
}
/** whether a molecule (MolId) floats in its place at time t, and how big it is (it pops in and out) */
export function molAt(tl: Timeline, t: number, id: MolId): { at: V3; s: number } {
  const see = seeAt(tl, t), o2 = tl.last('o2', t), co2 = tl.last('co2', t);
  let s = see;
  if (id === 'o2' && o2) {
    // the one that went in is replaced by a new one floating in, once the first is in the lungs
    s *= clamp((t - (o2.t0 + o2.dur * 0.85)) / (o2.dur * 0.15));
  }
  if (id === 'co2') s *= !o2 ? 0 : co2 ? 0 : clamp((t - (o2.t0 + o2.dur * 0.82)) / (o2.dur * 0.18));
  const f = lastFloat(tl, t, id);
  const at = MOL_AT[id];
  if (!f) return { at, s };
  const k = progress(f, t), d = (1 - easeOut(k)) * 0.08;
  return { at: [at[0] + d * 0.4, at[1] + d + 0.012 * Math.sin(k * Math.PI * 3) * (1 - k), at[2]], s };
}
function lastFloat(tl: Timeline, t: number, id: MolId): Ev<{ id: MolId }> | undefined {
  for (let i = tl.events.length - 1; i >= 0; i--) {
    const e = tl.events[i];
    if (e.type === 'float' && e.t0 <= t && e.data.id === id) return e as Ev<{ id: MolId }>;
  }
  return undefined;
}

export class Scene4 {
  readonly group: any;
  private m: Models;
  private rat: Rat;
  private mols = {} as Record<MolId, any>;
  private decor: any[] = [];
  private movers = {} as Record<Gas, any>;
  private trays: any[] = [];
  private bowls: any[] = [];
  private drops: any;
  private pool: any;
  private shade: any;
  private beads: any;
  private tmp: { m4: any; q: any; v: any; s: any; c: any };

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, common } = m;
    const { THREE } = M;
    const g = (this.group = M.group());
    const sp = SPOTS[3];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;

    this.rat = createRat(m);
    g.add(this.rat.root);
    const hide = (o: any) => { o.visible = false; g.add(o); return o; };
    for (const id of ['o2', 'co2air', 'co2'] as MolId[]) this.mols[id] = hide(common.molecule(id === 'o2' ? 'O2' : 'CO2', 0.9));
    this.decor = DECOR.map((d) => hide(common.molecule(d.kind, 0.75)));
    this.movers = { o2: hide(common.molecule('O2', 0.9)), co2: hide(common.molecule('CO2', 0.9)) };
    this.trays = [1, 0.72, 0.45].map((level) => hide(common.foodTray({ level })));
    this.bowls = [0.85, 0.72, 0.6].map((level) => hide(common.waterBowl({ level })));
    this.drops = hide(droppings(m));
    this.pool = hide(puddle(m));
    this.shade = hide(shade(m));
    this.beads = hide(beads(m, FLOWS.length * BEADS));
    this.tmp = { m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), c: new THREE.Color() };
  }

  show(t: number, tl: Timeline) {
    this.showRat(t, tl);
    this.showGas(t, tl);
    this.showTools(t, tl);
    this.showWaste(t, tl);
    this.showLater(t, tl);
    this.showStreams(t, tl);
  }

  private showRat(t: number, tl: Timeline) {
    const r = this.rat, place = tl.last('place', t);
    r.root.visible = !!place;
    if (!place) return;
    const pose = poseAt(tl, t), kp = progress(place, t);
    // it lands with a small bounce, then sniffs (the head turns left and right)
    const drop = kp < 0.55 ? 0.3 * (1 - (kp / 0.55) ** 2) : 0.02 * Math.sin(((kp - 0.55) / 0.45) * Math.PI);
    let y = Y + Math.max(0, drop), headYaw = kp > 0.55 && kp < 1 ? 0.35 * Math.sin(((kp - 0.55) / 0.45) * Math.PI * 2) : 0, headPitch = 0;
    let bodyPitch = 0, squash = 1;
    // walking: a small bob and the feet stepping
    const w = tl.last('walk', t), kw = w ? progress(w, t) : 1, walking = kw > 0.1 && kw < 0.9;
    const stepPh = w ? (t - w.t0) * 9 : 0;
    if (walking) y += 0.006 * Math.abs(Math.sin(stepPh));
    r.feet.forEach((f: any, i: number) => (f.position.y = 0.007 + (walking ? 0.008 * Math.max(0, Math.sin(stepPh + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0))) : 0)));
    // eating and drinking: the head nods down to the tray or the bowl
    for (const type of ['eat', 'drink']) {
      const e = tl.last(type, t), k = progress(e, t);
      if (e && k > 0 && k < 1) {
        const down = clamp(k / 0.15) * clamp((1 - k) / 0.15);
        headPitch = -(0.32 + 0.1 * Math.sin((t - e.t0) * (type === 'eat' ? 11 : 15))) * down;
        bodyPitch = -0.08 * down;
      }
    }
    // resting after the walk home: a little lower, the head down
    const rest = tl.last('rest', t);
    if (rest && !tl.last('finish', t)) {
      const k = easeInOut(progress(rest, t));
      squash = 1 - 0.07 * k;
      headPitch += -0.12 * k;
    }
    // the end: three small hops
    const fin = tl.last('finish', t);
    if (fin) {
      const k = clamp((t - fin.t0) / DUR.hop);
      if (k < 1) y += 0.07 * Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k * 0.3);
    }
    r.root.position.set(pose.x, y, pose.z);
    r.root.rotation.y = pose.yaw;
    r.body.rotation.z = bodyPitch;
    r.body.scale.set(1, squash, 1);
    r.head.rotation.set(0, headYaw, headPitch);

    // see-through: the skin fades, the organs show; the lungs fill as the O₂ arrives and empty as the CO₂ leaves
    const see = seeAt(tl, t);
    r.skin.opacity = 1 - 0.72 * see;
    r.skin.depthWrite = see < 0.02;
    r.organs.visible = see > 0.02;
    const o2 = tl.last('o2', t), co2 = tl.last('co2', t);
    const fill = (o2 ? clamp((progress(o2, t) - 0.75) / 0.25) : 0) * (co2 ? 1 - clamp(progress(co2, t) / 0.4) : 1);
    r.lungs.scale.setScalar(1 + 0.12 * Math.sin(fill * Math.PI));
  }

  private showGas(t: number, tl: Timeline) {
    for (const id of ['o2', 'co2air', 'co2'] as MolId[]) {
      const { at, s } = molAt(tl, t, id), o = this.mols[id];
      o.visible = s > 0.01;
      o.position.set(...at);
      o.scale.setScalar(Math.max(0.001, s));
      o.rotation.set(0, 0, id === 'co2' ? 0 : 0.5);
    }
    const see = seeAt(tl, t);
    this.decor.forEach((o, i) => {
      o.visible = see > 0.01;
      o.position.set(...DECOR[i].at);
      o.scale.setScalar(Math.max(0.001, see));
      o.rotation.set(0.4 * i, 0.7 * i, 0.3 + i);
    });
    // the O₂ that travels in: into the nose, down the airway, into the lungs (where it fades)
    const o2 = tl.last('o2', t), k2 = progress(o2, t), m2 = this.movers.o2;
    m2.visible = !!o2 && k2 > 0 && k2 < 1 && see > 0.5;
    if (m2.visible) {
      m2.position.set(...along(AIR_IN, easeInOut(clamp(k2 / 0.9))));
      m2.scale.setScalar(k2 < 0.85 ? 1 : 1 - (k2 - 0.85) / 0.15);
      m2.rotation.set(0, 0, k2 * 4);
    }
    // the CO₂ that travels out: up the airway, out of the nose, into the air (where it stays)
    const co2 = tl.last('co2', t), kc = progress(co2, t), mc = this.movers.co2;
    mc.visible = !!co2 && kc > 0 && see > 0.01;
    if (mc.visible) {
      mc.position.set(...along(AIR_OUT, easeInOut(kc)));
      mc.scale.setScalar(see);
      mc.rotation.set(0, 0, kc * 3);
    }
  }

  private showTools(t: number, tl: Timeline) {
    // the food tray lands next to the rat; the grain goes down while it eats
    const food = tl.last('food', t), eat = tl.last('eat', t), ke = progress(eat, t);
    const fl = !eat || ke < 0.35 ? 0 : ke < 0.75 ? 1 : 2;
    this.trays.forEach((o, i) => {
      o.visible = !!food && i === fl;
      if (o.visible) this.land(o, FOOD_AT, progress(food, t), -0.12);
    });
    const water = tl.last('water', t), drink = tl.last('drink', t), kd = progress(drink, t);
    const wl = !drink || kd < 0.4 ? 0 : kd < 0.8 ? 1 : 2;
    this.bowls.forEach((o, i) => {
      o.visible = !!water && i === wl;
      if (o.visible) this.land(o, BOWL_AT, progress(water, t), 0);
    });
  }
  private land(o: any, at: V3, k: number, yaw: number) {
    const d = k < 0.7 ? 0.25 * (1 - (k / 0.7) ** 2) : 0.012 * Math.sin(((k - 0.7) / 0.3) * Math.PI);
    o.position.set(at[0], at[1] + Math.max(0, d), at[2]);
    o.rotation.y = yaw;
  }

  private showWaste(t: number, tl: Timeline) {
    const w = tl.last('waste', t);
    this.drops.visible = !!w;
    if (w) {
      this.drops.position.set(...DROP_AT);
      this.drops.scale.setScalar(Math.max(0.001, pop(progress(w, t))));
    }
    const u = tl.last('urine', t);
    this.pool.visible = !!u;
    if (u) {
      const k = easeOut(progress(u, t));
      this.pool.position.set(...PUDDLE_AT);
      this.pool.scale.set(Math.max(0.001, k), 1, Math.max(0.001, k));
    }
  }

  /** "MỘT KHOẢNG THỜI GIAN SAU...": the light dims and brightens three times */
  private showLater(t: number, tl: Timeline) {
    const l = tl.last('later', t), k = progress(l, t);
    const dim = l && k > 0 && k < 1 ? 0.55 * Math.sin(k * Math.PI * 3) ** 2 : 0;
    this.shade.visible = dim > 0.005;
    this.shade.material.opacity = dim;
    this.shade.position.set(0, Y, 0);
  }

  /** the six streams at once at the end; one after another in the replay */
  private showStreams(t: number, tl: Timeline) {
    const fin = tl.last('finish', t), rep = tl.last<{ gen: number }>('replay', t);
    const on: Partial<Record<Flow, number>> = {};
    if (rep && t < rep.t0 + rep.dur) {
      const i = Math.floor((t - rep.t0) / DUR.seg);
      if (i >= 0 && i < FLOWS.length) on[FLOWS[i]] = t - rep.t0 - i * DUR.seg;
    } else if (fin && t < fin.t0 + fin.dur) {
      const e = t - fin.t0 - 0.4;
      if (e > 0) for (const f of FLOWS) on[f] = e;
    }
    const b = this.beads, { m4, q, v, s, c } = this.tmp;
    let any = false;
    FLOWS.forEach((f, j) => {
      const st = STREAMS[f], e = on[f];
      c.set(st.colour);
      for (let i = 0; i < BEADS; i++) {
        const idx = j * BEADS + i;
        let sc = 0;
        if (e != null) {
          // each bead runs the path in 1.6 s, one after another; they fade in and out at the ends
          const ph = e / 1.6 - i / BEADS;
          if (ph > 0) {
            const fr = ph % 1;
            sc = Math.sin(fr * Math.PI) ** 0.5;
            v.set(...bez(st.from, st.to, st.lift, fr));
          }
        }
        if (sc > 0) any = true;
        s.setScalar(Math.max(0.0001, sc));
        m4.compose(sc > 0 ? v : v.set(0, -10, 0), q, s);
        b.setMatrixAt(idx, m4);
        b.setColorAt(idx, c);
      }
    });
    b.visible = any;
    b.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  }
}
