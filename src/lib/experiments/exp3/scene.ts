// Experiment 3 in 3D (PART 2, EXPERIMENT 3): the two cages on the lab table (cage 1 with its food tray, water bowl
// and lit lamp; cage 2 with what the student adds: tray, bowl, lamp, lid), the two chicks, and the seven days, in
// which chick B behaves as the logic's profileAt() says (walking, pecking, panting, stretching its neck, spreading
// its wings, shivering, fluffing, huddling, drooping, lying down, sleepy eyes, chirping, growing, turning pale) and
// cage 2 shows envAt() (mist and drops on the glass, the dark, warm air or frost). Everything is built at the start
// (and again at a reset) and hidden; show(t) sets the picture for experiment time t from the event log only, so it
// can be called any number of times per frame.
import { createModels, TABLE_Y, type Models } from '$lib/models';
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
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a fall with one small bounce: 1 up high, 0 down */
export const fall = (k: number) => (k < AT.land ? 1 - (k / AT.land) ** 2 : 0.06 * Math.sin(((k - AT.land) / (1 - AT.land)) * Math.PI));
/** the shortest turn from angle a to b, k of the way */
const turn = (a: number, b: number, k: number) => {
  let d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d < -Math.PI) d += 2 * Math.PI;
  return a + d * k;
};
/** facing the direction (dx, dz): a chick model looks along +x */
const yawOf = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** a chick's round in its cage: from home to the food tray (pecking), home, to the bowl (drinking), home */
type Act = 'look' | 'eat' | 'drink';
const HOME: [number, number] = [0.02, 0.07];
const ROUND: { to: [number, number]; walk: number; dwell: number; act: Act; face: number }[] = [
  { to: HOME, walk: 0, dwell: 1.4, act: 'look', face: -0.5 },
  { to: [-0.09, -0.05], walk: 1.1, dwell: 2.0, act: 'eat', face: yawOf(-0.13, -0.11) },
  { to: HOME, walk: 1.1, dwell: 0.8, act: 'look', face: -0.2 },
  { to: [0.13, -0.07], walk: 1.1, dwell: 1.8, act: 'drink', face: yawOf(0.11, -0.1) },
  { to: HOME, walk: 1.0, dwell: 0, act: 'look', face: -0.5 },
];
const ROUND_T = ROUND.reduce((s, r) => s + r.walk + r.dwell, 0);
type Where = { x: number; z: number; yaw: number; act: Act | null; k: number; walking: boolean };
/** where a chick is on its round at time u (seconds since it landed) */
export function roundAt(u: number): Where {
  let r = ((u % ROUND_T) + ROUND_T) % ROUND_T, from = ROUND[ROUND.length - 1];
  for (const s of ROUND) {
    if (r < s.walk) {
      const k = r / s.walk, e = easeInOut(k), dir = yawOf(s.to[0] - from.to[0], s.to[1] - from.to[1]);
      const yaw = k < 0.2 ? turn(from.face, dir, k / 0.2) : dir;
      return { x: lerp(from.to[0], s.to[0], e), z: lerp(from.to[1], s.to[1], e), yaw, act: null, k, walking: true };
    }
    r -= s.walk;
    if (r < s.dwell) {
      const dir = s.walk ? yawOf(s.to[0] - from.to[0], s.to[1] - from.to[1]) : from.face;
      return { x: s.to[0], z: s.to[1], yaw: turn(dir, s.face, clamp(r / 0.3)), act: s.act, k: r / s.dwell, walking: false };
    }
    r -= s.dwell;
    from = s;
  }
  return { x: HOME[0], z: HOME[1], yaw: -0.5, act: 'look', k: 0, walking: false };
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
/** the clock of the lively motion: it runs only while the scene is lively and stands between, so the chicks go on
 *  from where they stopped (no jump when something happens again) */
export function livelyClock(events: readonly Span[], t: number) {
  const spans = events.filter((e) => e.t0 <= t).map((e) => [e.t0, e.t0 + e.dur + LIVELY]).sort((a, b) => a[0] - b[0]);
  let total = 0, a = -Infinity, b = -Infinity;
  for (const [s, e] of spans) {
    if (s > b) {
      if (b > a) total += Math.min(b, t) - a;
      a = s;
      b = e;
    } else b = Math.max(b, e);
  }
  if (b > a) total += Math.min(b, t) - a;
  return total;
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
  private chicks = {} as Record<Who, Chick>;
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
  private lively = false;

  constructor(kits: any) {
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

    this.chicks.A = chickModel(m, 1, false);
    this.chicks.B = chickModel(m, 3, true);
    this.cages[1].group.add(this.chicks.A.root);
    c2.add(this.chicks.B.root);
    for (const w of ['A', 'B'] as Who[]) this.chicks[w].root.visible = false;
    this.paleColour = new M.THREE.Color();
    this.fogColour = new M.THREE.Color('#f4f7f8');
    this.duskColour = new M.THREE.Color('#2b3641');
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline) {
    const still = reducedMotion();
    // the clock of the lively motion (walking, breathing, drips …): it stands while nothing happens
    const u = still ? 0 : livelyClock(tl.events, t);
    // resting (the picture is about to stand still): the eyes open, not caught in a blink
    this.lively = !still && t < livelyUntil(tl.events, t);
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
      const round = still ? 0 : Math.max(0, u - livelyClock(tl.events, landed));
      this.pose(c, p, round, u, still, sizeOf(weight), k < 1 ? fall(k) : 0);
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

  /** a chick at time u of its round (t: the clock for breathing and the like; still: reduced motion), as profile p
   *  says; hop 0..1 above the floor while it comes in */
  private pose(c: Chick, p: Profile, u: number, t: number, still: boolean, size: number, hop: number) {
    const lie = clamp(p.lie), up = 1 - lie, act = clamp(p.activity) * up;
    const at = roundAt(u);
    // the round: as far from home as it is active
    const x = lerp(HOME[0], at.x, act), z = lerp(HOME[1], at.z, act);
    const shiver = still ? 0 : p.shiver * up * Math.sin(t * 57) * 0.005;
    const bob = at.walking && !still ? Math.abs(Math.sin(u * 13)) * 0.008 * act : 0;
    c.root.position.set(x + shiver, CAGE.floor + 0.45 * hop + bob, z);
    c.root.rotation.y = hop > 0 ? -0.5 : lerp(-0.5, at.yaw, Math.max(act, 0.15));
    c.root.scale.setScalar(size);

    // breathing (fast and deep when panting), fluffed feathers, crouching when cold, resting on the floor when lying
    const rate = 3.5 + 11 * p.pant, breath = still ? 0 : Math.sin(t * rate) * (0.012 + 0.03 * p.pant);
    const fl = 0.16 * p.fluff;
    c.body.scale.set(1 + fl + breath * 0.5, 1 + fl * 0.8 + breath, 1 + fl * 1.1 + breath * 0.5);
    c.body.position.y = CHICK.bodyY - 0.014 * p.huddle * up - 0.03 * lie;
    c.body.rotation.x = 0.22 * lie;
    c.legs.scale.y = Math.max(0.05, 1 - 0.55 * p.huddle - 0.95 * lie);
    c.legs.visible = lie < 0.85;

    // the head: pecking at the tray (or at the empty floor when looking for food), dipping into the bowl, stretched
    // up for air, tucked in when cold, drooping when weak, down on the floor when lying
    const eat = at.act === 'eat' ? Math.max(0, Math.sin(at.k * Math.PI * 7)) ** 2 : 0;
    const drink = at.act === 'drink' ? Math.sin(Math.min(1, at.k * 1.6) * Math.PI) : 0;
    const search = still ? 0 : p.seekFood * Math.max(0, Math.sin(t * 6.5)) ** 4;
    const dip = clamp((eat + search) * up * Math.max(act, 0.4));
    const sip = drink * up * act;
    const neck = p.neck * up;
    c.head.position.set(
      CHICK.neck[0] + 0.015 * neck - 0.012 * p.huddle + 0.03 * dip + 0.02 * sip + 0.035 * lie,
      CHICK.neck[1] + 0.03 * neck - 0.028 * p.huddle * up - 0.07 * dip - 0.055 * sip - 0.09 * lie,
      0,
    );
    c.head.rotation.z = 0.35 * neck - 0.3 * p.weak * up - 1.0 * dip - 0.6 * sip - 0.35 * lie;
    // looking round: more often when it calls for water
    const look = still ? 0 : (at.act === 'look' ? 0.45 : 0) + 0.5 * p.seekWater;
    c.head.rotation.y = look * up * Math.sin(t * 1.9) * act;
    // the beak: open and fluttering when panting, opening in bursts when chirping
    const pant = p.pant * up * (0.4 + (still ? 0 : 0.15 * Math.sin(t * 17)));
    const call = still ? 0 : p.chirp * up * (Math.sin(t * 1.4) > 0.2 ? Math.max(0, Math.sin(t * 14)) : 0) * 0.5;
    c.jaw.rotation.z = -Math.max(pant, call);
    // the wings: spread out in the heat (beating a little), held tight in the cold
    const spread = 0.06 + 0.9 * p.wings * up + (still ? 0 : 0.06 * p.wings * up * Math.sin(t * 5));
    c.wings[0].rotation.x = spread;
    c.wings[1].rotation.x = -spread;
    // the eyes: a blink now and then, half shut when sleepy, shut when lying
    const blink = still || !this.lively ? 1 : (t * 0.37) % 1 < 0.035 ? 0.15 : 1;
    c.eyes.scale.y = Math.max(0.12, (1 - 0.7 * p.sleepy) * blink);
    c.eyes.visible = lie < 0.5;
    c.shut.visible = lie >= 0.5;
  }
}
