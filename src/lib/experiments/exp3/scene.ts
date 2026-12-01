// Experiment 3 in 3D (PART 2, EXPERIMENT 3): the two cages on the lab table (cage 1 with its food tray, water bowl
// and lit lamp; cage 2 with what the student adds: tray, bowl, lamp, lid), the two chicks, and the seven days, in
// which chick B behaves as the logic's profileAt() says (walking, pecking, panting, stretching its neck, spreading
// its wings, shivering, fluffing, huddling, drooping, lying down, sleepy eyes, chirping, growing, turning pale) and
// cage 2 shows envAt() (mist and drops on the glass, the dark, warm air or frost). Everything is built at the start
// (and again at a reset) and hidden; show(t) sets the picture for experiment time t from the event log only, so it
// can be called any number of times per frame.
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { Kits } from '$lib/kit';
import { SPOTS } from '$lib/world/garden';
import { progress, type Timeline } from '$lib/core/clock';
import { reducedMotion } from '$lib/core/motion';
import * as L from '$lib/logic/exp3.js';
import { airBox, CAGE, CHICK, cageDrops, cageFrame, cageWalls, chickModel, drip, frostBits, lampModel, lidModel, ribbon, type Chick } from './models';

export type Outcome = ReturnType<typeof L.evaluate>;
export type Profile = Record<(typeof L.KEYS)[number], number>;
export type Env = ReturnType<typeof L.envAt>;
export type CageN = 1 | 2;
export type Who = 'A' | 'B';
export type Tool = 'food' | 'water' | 'lamp' | 'lid';

const Y = TABLE_Y;
export const CAGE_X: Record<CageN, number> = { 1: -0.6, 2: 0.6 };
/** seconds of experiment time */
export const DUR = { cage: 0.7, chick: 0.8, food: 0.8, water: 0.8, lamp: 0.9, lid: 0.7, lidOff: 0.7, day: 2, end: 0.6 };
/** a cage, a chick or the lid lands at this share of its animation (the sounds are timed on it) */
export const AT = { land: 0.7, tool: 0.75 } as const;
export const DAYS: number = L.DAYS;
/** where the tools stand in a cage (the cage's frame: its floor's centre at y = 0) */
const PLACE = { food: [-0.22, CAGE.floor, -0.16], water: [0.24, CAGE.floor, -0.17], lamp: [-0.28, CAGE.floor, 0.12] } as const;
const LAMP = { yaw: 0.4, s: 0.95 };
const COLOURS: Record<CageN, string> = { 1: '#3f7d62', 2: '#e08a4f' };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a fall with one small bounce: 1 up high, 0 down */
export const fall = (k: number) => (k < AT.land ? 1 - (k / AT.land) ** 2 : 0.06 * Math.sin(((k - AT.land) / (1 - AT.land)) * Math.PI));
/** facing the direction (dx, dz): a chick model looks along +x */
const yawOf = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** a chick's round in its cage: from home to the food tray (pecking), home, to the bowl (drinking), home */
type Act = 'look' | 'eat' | 'drink';
const HOME: [number, number] = [0.02, 0.07];
const STOPS: { pos: [number, number]; dwell: number; walk: number; act: Act; face: number }[] = [
  { pos: HOME, dwell: 1.4, walk: 1.1, act: 'look', face: -0.5 },
  { pos: [-0.09, -0.05], dwell: 2.0, walk: 1.1, act: 'eat', face: yawOf(-0.13, -0.11) },
  { pos: HOME, dwell: 0.8, walk: 1.1, act: 'look', face: -0.2 },
  { pos: [0.13, -0.07], dwell: 1.8, walk: 1.0, act: 'drink', face: yawOf(0.11, -0.1) },
];
const ROUND = STOPS.map((s, i) => {
  const next = STOPS[(i + 1) % STOPS.length], dx = next.pos[0] - s.pos[0], dz = next.pos[1] - s.pos[1];
  return { ...s, next, dir: yawOf(dx, dz), stride: Math.hypot(dx, dz) / 2 };
});
const ROUND_T = ROUND.reduce((s, r) => s + r.walk + r.dwell, 0);
type Where = { x: number; z: number; yaw: number; act: Act | null; k: number; attention: number; phase: number; stride: number; gait: number };
/** where a chick is on its round at time u (seconds since it landed) */
export function roundAt(u: number): Where {
  let r = ((u % ROUND_T) + ROUND_T) % ROUND_T, i = 0;
  while (i < ROUND.length - 1 && r >= ROUND[i].dwell + ROUND[i].walk) {
    r -= ROUND[i].dwell + ROUND[i].walk;
    i++;
  }
  const s = ROUND[i];
  if (r < s.dwell) {
    const prep = Math.min(0.82, s.dwell * 0.8), pivot = smooth(1 - (s.dwell - r) / prep);
    return { x: s.pos[0], z: s.pos[1], yaw: lerp(s.face, s.dir, pivot), act: s.act, k: r / s.dwell,
      attention: smooth(r / 0.18) * (1 - pivot), phase: pivot, stride: 0.025, gait: 0.55 * Math.sin(Math.PI * pivot) ** 2 };
  }
  const k = clamp((r - s.dwell) / s.walk), e = smooth(k);
  return { x: lerp(s.pos[0], s.next.pos[0], e), z: lerp(s.pos[1], s.next.pos[1], e),
    yaw: lerp(s.dir, s.next.face, smooth((k - 0.5) * 2)), act: null, k, attention: 0,
    phase: 2 * e, stride: s.stride, gait: smooth(k / 0.18) * smooth((1 - k) / 0.18) };
}

/** the weight a healthy chick reaches in seven days (cage 1's: 75 g), worked out once */
const HEALTHY_WEIGHT: number = L.healthyOutcome().weight;
/** a chick's weight (g) on day d (0..7): cage 1 grows to 75 g; cage 2 to WEIGHT_AFTER of its level */
export function weightAt(outcome: Outcome | null, d: number) {
  const to = outcome ? (outcome.weight ?? L.START_WEIGHT) : HEALTHY_WEIGHT;
  return lerp(L.START_WEIGHT, to, L.progressAt(clamp(d, 0, DAYS)));
}
/** how big a chick is drawn at a weight: 65 g is 1; growth shows a little more than the real 15 % */
export const sizeOf = (w: number) => 1 + (w - L.START_WEIGHT) * 0.012;

/** the chicks (and the drips, the warm air) stay lively this long after the last thing that happened, then they
 *  rest and the picture can be still (the stage sleeps: a phone's battery, a software renderer) */
export const LIVELY = 8;
type Span = { t0: number; dur: number };
/** until when the scene is lively at time t: LIVELY seconds after the end of the last event begun by then */
export function livelyUntil(events: readonly Span[], t: number) {
  let end = -Infinity;
  for (const e of events) if (e.t0 <= t) end = Math.max(end, e.t0 + e.dur + LIVELY);
  return end;
}
/** Active seconds since `since`. Exp3 queues its events in start order, so overlapping windows need one scan. */
export function livelyClock(events: readonly Span[], t: number, since = 0) {
  let total = 0, end = since;
  for (const e of events) {
    if (e.t0 >= t) break;
    const stop = Math.min(t, e.t0 + e.dur + LIVELY);
    if (stop > end) { total += stop - Math.max(end, e.t0); end = stop; }
  }
  return total;
}

/** Settle both feet before the stage sleeps; a new event wakes them without a pop. */
function livelyStrength(events: readonly Span[], t: number) {
  let strength = 0;
  for (const e of events) {
    if (e.t0 > t) break;
    strength = Math.max(strength, smooth((t - e.t0) / 0.3) * smooth((e.t0 + e.dur + LIVELY - t) / 0.45));
    if (strength === 1) break;
  }
  return strength;
}

/** how cage 2's air looks (envAt of a day, or a first breath of mist while the lid is on): the glass's opacity, how
 *  far its colour goes from a pale fog to a dusky slate (no lamp: the fogged glass is not lit up), how many drops stand
 *  on it and whether they run down, the dark, warm and cold veils, frost, how many warm ribbons rise */
export function airLook(env: Pick<Env, 'mist' | 'night' | 'tempKind' | 'temp'>) {
  const hot = env.tempKind === 'hot' ? env.temp : 0, cold = env.tempKind === 'cold' ? env.temp : 0;
  return {
    glass: 0.1 + 0.42 * env.mist + 0.1 * env.night,
    dusk: 0.75 * env.night,
    drops: [0.3, 0.55, 0.8].filter((m) => env.mist > m).length,
    drips: env.mist > 0.5,
    dark: 0.7 * env.night,
    warm: 0.3 * hot,
    cool: 0.18 * cold,
    frost: cold > 0.5,
    ribbons: hot > 0.6 ? 4 : hot > 0.05 ? 2 : 0,
  };
}

type CageParts = { group: any; walls: any; tools: Partial<Record<Tool, any>>; lamp?: ReturnType<typeof lampModel> };

export class Scene3 {
  readonly group: any;
  private m: Models;
  private cages = {} as Record<CageN, CageParts>;
  readonly chicks: Readonly<Record<Who, Chick>>;
  /** cage 2's weather: drops on the glass (three sets, more as the mist thickens), drips, the dark, warm or cool air */
  private drops: any[] = [];
  private drips: any[] = [];
  private dark: any;
  private warm: any;
  private cool: any;
  private frost: any;
  private ribbons: any[] = [];
  private paleColour: any;
  private fogColour: any;
  private duskColour: any;

  constructor(kits: Kits) {
    const m = (this.m = createModels(kits));
    const { M, common } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[2];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;

    for (const n of [1, 2] as CageN[]) {
      const walls = cageWalls(m, n === 2);
      const c = M.group(cageFrame(m, COLOURS[n], n), walls);
      c.position.set(CAGE_X[n], Y, 0);
      c.visible = false;
      g.add(c);
      this.cages[n] = { group: c, walls, tools: {} };
      // cage 1 always has its food, water and a lit lamp; cage 2 gets them from the student
      const food = M.at(common.foodTray({ w: 0.16 }), [...PLACE.food]);
      const water = M.at(common.waterBowl({ r: 0.06 }), [...PLACE.water]);
      const lamp = lampModel(m);
      M.at(lamp.group, [...PLACE.lamp], LAMP.yaw, LAMP.s);
      c.add(food, water, lamp.group);
      this.cages[n].lamp = lamp;
      if (n === 2) {
        const lid = lidModel(m, COLOURS[2]);
        c.add(lid);
        this.cages[2].tools = { food, water, lamp: lamp.group, lid };
        for (const o of [food, water, lamp.group, lid]) o.visible = false;
      }
    }
    const c2 = this.cages[2].group;
    this.drops = [0.35, 0.35, 0.3].map((share, i) => cageDrops(m, share, i));
    this.drips = [0, 1, 2, 3].map(() => drip(m));
    this.dark = airBox(m, '#1d2733');
    this.warm = airBox(m, '#ffb36b');
    this.cool = airBox(m, '#a9d4f2');
    this.frost = frostBits(m);
    this.ribbons = [0, 1, 2, 3].map((i) => ribbon(m, i));
    for (const o of [...this.drops, ...this.drips, this.dark, this.warm, this.cool, this.frost, ...this.ribbons]) {
      o.visible = false;
      c2.add(o);
    }

    this.chicks = { A: chickModel(m, 1, false), B: chickModel(m, 3, true) };
    this.cages[1].group.add(this.chicks.A.root);
    c2.add(this.chicks.B.root);
    for (const c of Object.values(this.chicks)) {
      c.root.visible = false;
      c.root.traverse(o => { o.castShadow = false; });
      c.shadow.visible = true;
    }
    this.paleColour = new M.THREE.Color();
    this.fogColour = new M.THREE.Color('#f4f7f8');
    this.duskColour = new M.THREE.Color('#2b3641');
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline) {
    const still = reducedMotion();
    // the clock of the lively motion (walking, breathing, drips …): it stands while nothing happens
    const u = still ? 0 : livelyClock(tl.events, t);
    const strength = still ? 0 : livelyStrength(tl.events, t);
    // the cages drop onto the table with a small bounce
    for (const n of [1, 2] as CageN[]) {
      const ev = tl.last('cage' + n, t), c = this.cages[n].group;
      c.visible = !!ev;
      if (!ev) continue;
      const k = progress(ev, t);
      c.position.y = Y + 0.6 * fall(k);
      c.scale.setScalar(lerp(0.94, 1, easeOut(k)));
    }
    // cage 1's lamp is always lit
    this.light(this.cages[1].lamp!, 1);

    // the tools come down into cage 2 through its open top, one after the other; the lamp lights once it stands
    const C2 = this.cages[2];
    for (const tool of ['food', 'water', 'lamp'] as Tool[]) {
      const ev = tl.last(tool, t), o = C2.tools[tool];
      o.visible = !!ev;
      if (!ev) continue;
      const k = progress(ev, t), land = clamp(k / AT.tool);
      o.position.y = CAGE.floor + 0.62 * (1 - easeOut(land)) + (k > AT.tool ? 0.012 * Math.sin(((k - AT.tool) / (1 - AT.tool)) * Math.PI) : 0);
    }
    const lampEv = tl.last('lamp', t);
    // it lights at the click of its switch (sounds.ts: 0.22 s after it stands)
    this.light(C2.lamp!, lampEv ? clamp((t - lampEv.t0 - AT.tool * DUR.lamp - 0.22) / 0.12) : 0);

    // the lid: it comes down onto the top (sealed); clicked before the start, it lifts away again
    const on = tl.last('lid', t), off = tl.last('lidOff', t), lid = C2.tools.lid;
    let sealedAt = Infinity;
    if (on && (!off || off.t0 < on.t0)) {
      const k = progress(on, t);
      lid.visible = true;
      lid.position.y = CAGE.h + 0.4 * fall(k);
      sealedAt = on.t0 + AT.land * on.dur;
    } else if (off) {
      const k = progress(off, t);
      lid.visible = k < 1;
      lid.position.y = CAGE.h + 0.5 * easeInOut(k);
    } else lid.visible = false;

    // the seven days: chick B as profileAt() says, cage 2 as envAt() says; chick A healthy, growing
    const run = tl.last('days', t), out: Outcome | undefined = run?.data.outcome;
    const day = run ? clamp((t - run.t0) / DUR.day, 0, DAYS) : 0;
    const env: Env = run && out ? L.envAt(out, day) : { mist: 0, night: 0, tempKind: null, temp: 0 };
    // sealed while setting up: a first breath of mist on the glass
    const air = airLook({ ...env, mist: run ? env.mist : t >= sealedAt ? 0.2 * clamp((t - sealedAt) / 2.5) : 0 });
    C2.walls.material.opacity = air.glass;
    C2.walls.material.color.copy(this.fogColour).lerp(this.duskColour, air.dusk);
    this.drops.forEach((d, i) => (d.visible = i < air.drops));
    this.drips.forEach((d, i) => {
      d.visible = air.drips && !still;
      if (!d.visible) return;
      const k = (u * 0.11 + i * 0.29) % 1, x = -0.3 + i * 0.19 + 0.02 * Math.sin(i * 7);
      d.position.set(x, CAGE.h - 0.06 - k * CAGE.h * 0.55, CAGE.d / 2 - 0.01);
    });
    this.dark.material.opacity = air.dark;
    this.dark.visible = air.dark > 0.005;
    this.warm.material.opacity = air.warm;
    this.warm.visible = air.warm > 0.0016;
    this.cool.material.opacity = air.cool;
    this.cool.visible = air.cool > 0.0018;
    this.frost.visible = air.frost;
    const n = air.ribbons;
    this.ribbons.forEach((r, i) => {
      r.visible = n === 4 || (n === 2 && (i === 1 || i === 2));
      if (!r.visible) return;
      const v = still ? 0.5 : (u / 1.3 + i * 0.37) % 1, k = Math.sin(Math.PI * v);
      r.position.set(-0.2 + i * 0.13, CAGE.floor + 0.12 + 0.25 * v, i % 2 ? 0.08 : -0.05);
      r.scale.set(k, 0.7 + 0.3 * k, 1);
    });

    // the chicks hop in, then go round their cage
    const healthy = L.BASE as Profile;
    for (const w of ['A', 'B'] as Who[]) {
      const ev = tl.last('chick' + w, t), c = this.chicks[w];
      c.root.visible = !!ev;
      if (!ev) continue;
      const k = progress(ev, t), landed = ev.t0 + ev.dur;
      const p = w === 'B' && run && out ? (L.profileAt(out, day) as unknown as Profile) : healthy;
      const weight = w === 'A' ? weightAt(null, day) : run && out ? weightAt(out, day) : L.START_WEIGHT;
      const round = still ? 0 : livelyClock(tl.events, t, landed);
      this.pose(c, p, round, round + (w === 'B' ? 0.71 : 0), strength, sizeOf(weight), k);
      if (w === 'B') this.pale(c, p.pale);
    }
  }

  /** a lamp's bulb, beam and pool of light (k 0 off … 1 on) */
  private light(l: ReturnType<typeof lampModel>, k: number) {
    l.on.visible = k > 0.5;
    l.off.visible = k <= 0.5;
    l.beam.visible = l.pool.visible = k > 0.01;
    l.beam.material.opacity = 0.14 * k;
    l.pool.material.opacity = 0.2 * k;
  }

  /** chick B's feathers lose their yellow (pale 0..1) */
  private pale(c: Chick, pale: number) {
    this.paleColour.setRGB(0.05, 0.16, 0.42).multiplyScalar(clamp(pale) * 1.5);
    c.feather.emissive.copy(this.paleColour);
  }

  /** u drives the route; t offsets the two birds' breathing and glances without changing their landing times. */
  private pose(c: Chick, p: Profile, u: number, t: number, strength: number, size: number, arrival: number) {
    const lie = clamp(p.lie), up = 1 - lie, act = clamp(p.activity) * up;
    const at = roundAt(u);
    const hop = 1 - clamp(arrival / AT.land) ** 2;
    const cushion = Math.sin(Math.PI * clamp((arrival - AT.land) / (1 - AT.land)));
    // the round: as far from home as it is active
    const x = lerp(HOME[0], at.x, act), z = lerp(HOME[1], at.z, act);
    const gait = at.gait * act * strength, wave = Math.sin(at.phase * 2 * Math.PI);
    const bob = 0.004 * gait * wave ** 2, shiver = strength * p.shiver * up * Math.sin(t * 27);
    c.root.position.set(x, CAGE.floor + 0.45 * hop, z);
    c.root.rotation.y = lerp(STOPS[0].face, at.yaw, up);
    c.root.scale.setScalar(size);
    c.shadow.position.y = 0.001 - 0.45 * hop / size;
    c.shadow.material.opacity = 0.32 * (1 - hop);

    // breathing (fast and deep when panting), fluffed feathers, crouching when cold, resting on the floor when lying
    const breath = strength * up * lerp(0.012 * Math.sin(t * 3.5), 0.036 * Math.sin(t * 12), p.pant);
    const fl = 0.16 * p.fluff;
    c.body.scale.set(1 + fl + breath * 0.5, 1 + fl * 0.8 + breath, 1 + fl * 1.1 + breath * 0.5);
    c.body.position.y = CHICK.bodyY + bob - 0.014 * (cushion + p.huddle * up) - 0.03 * lie;
    c.body.rotation.x = 0.22 * lie + 0.05 * gait * wave + 0.032 * shiver;
    for (let i = 0; i < c.legs.length; i++) {
      const leg = c.legs[i], phase = (at.phase + 0.25 + i * 0.5) % 1;
      // In stance the foot travels back exactly as far as the body travels forward. Only the returning foot lifts.
      const swing = smooth(phase * 2), lift = phase < 0.5 ? Math.sin(phase * 2 * Math.PI) ** 2 : 0;
      leg.position.x = gait * at.stride * (swing - phase - 0.25) / size;
      leg.position.y = gait * 0.014 * lift;
      leg.rotation.z = gait * 0.16 * lift;
      leg.scale.y = Math.max(0.05, 1 - 0.28 * cushion - 0.55 * p.huddle - 0.95 * lie);
      leg.visible = lie < 0.85;
    }

    // the head: pecking at the tray (or at the empty floor when looking for food), dipping into the bowl, stretched
    // up for air, tucked in when cold, drooping when weak, down on the floor when lying
    const engage = at.attention * strength;
    const eat = at.act === 'eat' ? engage * Math.max(0, Math.sin(at.k * Math.PI * 7)) ** 2 : 0;
    const drink = at.act === 'drink' ? engage * Math.sin(Math.min(1, at.k * 1.6) * Math.PI) ** 2 : 0;
    const search = strength * p.seekFood * Math.max(0, Math.sin(t * 6.5)) ** 4;
    const dip = clamp((eat + search) * up * Math.max(act, 0.4));
    const sip = drink * up * act;
    const neck = p.neck * up;
    c.head.position.set(
      CHICK.neck[0] + 0.005 * gait * wave + 0.015 * neck - 0.012 * p.huddle + 0.03 * dip + 0.02 * sip + 0.035 * lie,
      CHICK.neck[1] + bob * 0.4 - 0.01 * cushion + 0.03 * neck - 0.028 * p.huddle * up - 0.07 * dip - 0.055 * sip - 0.09 * lie,
      0,
    );
    c.head.rotation.z = 0.35 * neck - 0.3 * p.weak * up - 1.0 * dip - 0.6 * sip - 0.35 * lie;
    // looking round: more often when it calls for water
    const look = (at.act === 'look' ? 0.45 * engage : 0) + strength * 0.5 * p.seekWater;
    c.head.rotation.y = look * up * Math.sin(t * 1.9) * act;
    // the beak: open and fluttering when panting, opening in bursts when chirping
    const pant = p.pant * up * (0.4 + strength * 0.12 * Math.sin(t * 12));
    const call = strength * p.chirp * up * smooth(Math.sin(t * 1.4)) * Math.max(0, Math.sin(t * 14)) * 0.5;
    c.jaw.rotation.z = -Math.max(pant, call);
    // the wings: spread out in the heat (beating a little), held tight in the cold
    const spread = 0.06 + p.wings * up * (0.9 + strength * 0.06 * Math.sin(t * 5));
    c.wings[0].rotation.x = spread;
    c.wings[1].rotation.x = -spread;
    // the eyes: a blink now and then, half shut when sleepy, shut when lying
    const blink = 1 - 0.85 * strength * smooth(1 - Math.abs((t % 2.8) - 2.1) / 0.09);
    c.eyes.scale.y = Math.max(0.12, (1 - 0.7 * p.sleepy) * blink);
    c.eyes.visible = lie < 0.5;
    c.shut.visible = lie >= 0.5;
  }
}
