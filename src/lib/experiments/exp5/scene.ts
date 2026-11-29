// Experiment 5 in 3D (PART 2, EXPERIMENT 5): the tomato flower, a big teaching model on a stand on the observation
// table. Under the magnifier its head turns upright and its front half turns see-through (petals, sepals, the ovary
// wall, the three front anthers), so the stamens, the pistil and the 8 ovules show. The pollen stick takes pollen
// from an anther and leaves it on the stigma; a grain grows its tube down the style into the ovary, to an ovule, and
// the male cell goes down it to the female cell (a flash). Fast forward: the petals droop, brown and fall, the
// stamens and the style wither, the ovary swells into a small green fruit; then the tomato plant in its pot, the fruit
// grows, its ovules turn into seeds (seen through its skin), it ripens green → yellow → red, is picked, laid on the
// plate and cut in two, with one seed shown large beside the plate.
// Everything is built in the constructor and hidden; show(t, tl, look) sets the picture for experiment time t from
// the event log and a few fields of the lab, which it only reads (it can be called any number of times per frame).
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import { FLOWER } from '$lib/models/tomato';
import { SPOTS } from '$lib/world/garden';
import { progress, type Ev, type Timeline } from '$lib/core/clock';

const Y = TABLE_Y;
export const PARTS = ['stamen', 'filament', 'anther', 'pistil', 'stigma', 'style', 'ovary', 'ovule'] as const;
export type Part = (typeof PARTS)[number];

/** seconds of experiment time */
export const DUR = {
  place: 1.0, cut: 1.3, collect: 1.8, pollinate: 2.0, fall: 1.1, germ: 1.8, tube: 1.6, ovule: 1.1, meet: 4.4,
  restore: 1.2, lapse1: 6.5, toPlant: 2.2, lapse2: 5.0, seeds: 3.2, lapse3: 6.0, pick: 1.8, slice: 1.6,
};

/** the stand stands at the spot's middle; the pot, the plate and the large seed come later */
export const POT_AT: V3 = [0.05, Y, -0.12];
const POT = { r: 0.17, h: 0.26 };
const SOIL_Y = POT.h - 0.035;
/** the fruit the student follows, on the plant (the spot's frame), and its radius when grown */
export const FRUIT_AT: V3 = [POT_AT[0] + 0.12, Y + SOIL_Y + 0.33, POT_AT[2] + 0.1];
export const FRUIT_R = 0.05;
export const PLATE_AT: V3 = [-0.42, Y, 0.24];
export const SEED_AT: V3 = [-0.74, Y + 0.04, 0.3];
/** the two halves on the plate (their cut faces up) */
export const HALF_R = 0.056;
export const HALVES: V3[] = [[PLATE_AT[0] - 0.066, Y + 0.012 + HALF_R * 0.85, PLATE_AT[2]], [PLATE_AT[0] + 0.066, Y + 0.012 + HALF_R * 0.85, PLATE_AT[2]]];
/** on the right half's face: the flesh, a jelly chamber, a seed (for the labels) */
export const HALF_PTS = {
  flesh: [HALVES[1][0] + HALF_R * 0.84, HALVES[1][1] + 0.002, HALVES[1][2]] as V3,
  jelly: [HALVES[1][0] - HALF_R * 0.4, HALVES[1][1] + 0.002, HALVES[1][2] - HALF_R * 0.4 * 0.85] as V3,
  seed: [HALVES[1][0] + HALF_R * 0.33, HALVES[1][1] + 0.004, HALVES[1][2] + HALF_R * 0.4] as V3,
};

/** a point of the flower's head (its own frame) in the spot's frame, for a tilt of the head */
export function headPt(p: V3, tilt = 0): V3 {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return [p[0], Y + FLOWER.headY + p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}
/** a point of the ovary's group (it swells about its foot) in the head's frame */
const ovaryPt = (p: V3, k = 1): V3 => [p[0] * k, FLOWER.ovaryFoot + (p[1] - FLOWER.ovaryFoot) * k, p[2] * k];

/** where the pollen stick touches: an anther (the front one on the left), the stigma; the petal on the left */
const TOUCH = { anther: [-0.047, 0.205, 0.02] as V3, stigma: [-0.012, 0.298, 0.004] as V3, petal: [-0.17, 0.06, 0.06] as V3 };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a pop with a small overshoot: 0 → 1 */
const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k) + 0.25 * Math.sin(k * Math.PI) * k);
const seg = (k: number, a: number, b: number) => clamp((k - a) / (b - a));

/** the later of two events at time t (or the one there is) */
function latest(tl: Timeline, t: number, ...types: string[]): Ev<any> | undefined {
  let best: Ev<any> | undefined;
  for (const ty of types) {
    const e = tl.last<any>(ty, t);
    if (e && (!best || e.t0 >= best.t0)) best = e;
  }
  return best;
}
/** the head's tilt and whether its front half is see-through, at time t */
export function poseAt(tl: Timeline, t: number): { tilt: number; open: boolean } {
  const e = latest(tl, t, 'cut', 'restore');
  if (!e) return { tilt: FLOWER.tilt, open: false };
  const k = progress(e, t);
  return e.type === 'cut' ? { tilt: lerp(FLOWER.tilt, 0, easeInOut(k)), open: k > 0.45 } : { tilt: lerp(0, FLOWER.tilt, easeInOut(k)), open: k < 0.35 };
}
/** the flower was put back together (the fast forward began): the pollen, the tube and the cells are gone */
const restoredAt = (tl: Timeline, t: number) => latest(tl, t, 'cut', 'restore')?.type === 'restore';
/** how far the tube has grown down the style at time t (0: at the stigma, 1: in the ovary) */
export function tubeAt(tl: Timeline, t: number, live: number) {
  const e = tl.last<{ from: number; to: number }>('tube', t);
  const ev = e ? lerp(e.data.from, e.data.to, easeInOut(progress(e, t))) : 0;
  return Math.max(live, ev);
}

/** what show() reads of the lab (never writes) */
export type Look = {
  /** the part looked at last (lit until the next one), or null */
  lit: Part | null;
  /** the ovary wall turns clearer once the ovary was looked at */
  clear: boolean;
  /** the ovule the tube went to (-1: none yet) */
  ovule: number;
  /** the pointer's drag: how far down the style, and the tip's place in the ovary (head frame), or null */
  liveTube: number;
  liveTip: V3 | null;
  /** the flower is closed again while the pollen stick works: its front half solid, the anthers glowing softly and a
   *  ring of light round the stigma (where the pollen goes) */
  closed: boolean;
};

/** the pollen tube at time t, in the head's frame: its three pieces (the grain to the style, down the style, inside
 *  the ovary to the ovule) and its tip; null before the grain germinates and after the flower closes again */
export function tubePath(tl: Timeline, t: number, look: Look): { parts: ([V3, V3] | null)[]; tip: V3 } | null {
  const germ = tl.last('germ', t);
  if (!germ || restoredAt(tl, t)) return null;
  const F = FLOWER, parts: ([V3, V3] | null)[] = [null, null, null];
  const g = seg(progress(germ, t), 0.25, 1);
  let tip = lerp3(F.grain, F.styleIn, g);
  parts[0] = [F.grain, tip];
  const k = tubeAt(tl, t, look.liveTube);
  if (g >= 1 && k > 0) {
    tip = lerp3(F.styleIn, F.entry, k);
    parts[1] = [F.styleIn, tip];
  }
  if (k >= 1) {
    const ov = tl.last<{ from: V3 }>('ovule', t);
    const end = ov && look.ovule >= 0 ? lerp3(ov.data.from, ovaryPt(F.ovules[look.ovule]), easeInOut(progress(ov, t))) : look.liveTip;
    if (end) {
      parts[2] = [F.entry, end];
      tip = end;
    }
  }
  return { parts, tip };
}
/** the meeting of the cells (fractions of DUR.meet): the female cell shows, the male one goes down the tube into the
 *  ovule (MOVE), the two join (JOIN), everything holds still about 2 s, then the flash and THỤ TINH ĐÃ XẢY RA (FLASH) */
export const MEET = { show: 0.08, move: [0.03, 0.25], join: [0.25, 0.35], flash: 0.8 } as const;
/** where the male cell is at time t (head frame), or null when it is not there: it waits at the tube's mouth in the
 *  ovary from the moment the tube sets off for its ovule */
export function malePath(tl: Timeline, t: number, ovule: number): V3 | null {
  const F = FLOWER, ov = tl.last('ovule', t), meet = tl.last('meet', t), km = meet ? progress(meet, t) : 0;
  if (!ov || ovule < 0 || restoredAt(tl, t) || km >= MEET.join[1]) return null;
  const at = ovaryPt(F.ovules[ovule]), female: V3 = [at[0], at[1], at[2] + 0.006];
  return km <= MEET.move[1] ? lerp3([F.entry[0], F.entry[1] - 0.004, F.entry[2] + 0.004], at, easeInOut(seg(km, MEET.move[0], MEET.move[1]))) : lerp3(at, female, seg(km, MEET.join[0], MEET.join[1]));
}
/** where the female cell is (head frame), or null before the male cell comes */
export function femalePath(tl: Timeline, t: number, ovule: number): V3 | null {
  const meet = tl.last('meet', t);
  if (!meet || ovule < 0 || restoredAt(tl, t)) return null;
  const at = ovaryPt(FLOWER.ovules[ovule]);
  return [at[0], at[1], at[2] + 0.006];
}

export class Scene5 {
  readonly group: any;
  private m: Models;
  private rig: any;
  private stick: any;
  private stickLoaded: any;
  private falling: any;
  private pot: any;
  private plant: any;
  private fruit: any;
  private stages: any[] = [];
  private skinSee: any;
  private inside: any;
  private ovulesIn: any[] = [];
  private seedsIn: any[] = [];
  private plate: any;
  private whole: any;
  private halves: any[] = [];
  private bigSeed: any;

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, common, tomato } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[4];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;
    const hide = (o: any, to: any = g) => { o.visible = false; to.add(o); return o; };

    this.rig = tomato.flowerRig();
    this.rig.root.position.set(0, Y, 0);
    hide(this.rig.root);
    this.stick = hide(common.pollenStick(false));
    this.stickLoaded = hide(common.pollenStick(true));
    this.falling = hide(M.solid([[-0.006, 0, 0.002], [0.005, -0.012, -0.003], [0.001, -0.026, 0.004]].map((p, i) => M.part(M.ball(0.004, 0), M.COL.anther, { p: p as V3 }, { seed: i })), 'glow'));

    // the plant in its pot (cut open in front: the roots in the soil), with green and red fruits of older flowers, the
    // fruit the student follows (green → yellow → orange → red), and its inside
    const P = common.pot({ r: POT.r, h: POT.h, soil: 'soil', cut: true });
    this.pot = hide(P.group);
    this.pot.position.set(...POT_AT);
    this.plant = tomato.tomatoPlant({
      fruits: [
        { p: [-0.12, 0.3, 0.07], ripe: 1, r: 0.04 }, { p: [-0.07, 0.25, 0.13], ripe: 0.92, r: 0.036 },
        { p: [-0.09, 0.5, 0.06], ripe: 0, r: 0.032 }, { p: [0.05, 0.58, -0.09], ripe: 0.05, r: 0.028 }, { p: [0.11, 0.55, 0.03], ripe: 0, r: 0.03 },
      ],
      roots: { len: SOIL_Y - 0.06, width: 0.11 },
    });
    this.plant.position.y = SOIL_Y;
    const ped = [[0.012, 0.42, 0.01], [0.07, 0.42, 0.06], [0.12, 0.33 + FRUIT_R * 0.9, 0.1]] as V3[];
    this.plant.add(M.solid([M.part(M.tube(ped, 0.004, 5), M.COL.forest)]));
    this.pot.add(this.plant);
    this.fruit = hide(M.group());
    this.fruit.position.set(...FRUIT_AT);
    for (const ripe of [0, 0.45, 0.72, 1]) {
      const f = tomato.tomatoFruit({ r: FRUIT_R, ripe });
      this.fruit.add(f);
      this.stages.push(f);
    }
    this.skinSee = M.ghost([M.part(new M.THREE.SphereGeometry(FRUIT_R, 12, 8), M.COL.tomatoGreen, { s: [1, 0.85, 1] }, { amount: 0.5 })], 0.22);
    this.inside = M.group();
    this.inside.add(M.solid([M.part(M.ball(FRUIT_R * 0.28, 1), '#dcebb0', { s: [1, 1.6, 1] }, { amount: 0.4 })]));
    tomato.fruitSeedAt(FRUIT_R).forEach((p, i) => {
      const o = M.solid([M.part(M.ball(0.0042, 1), '#f6f1df', { p }, { seed: i })], 'glow');
      const s = M.solid([tomato.seedPart(p, 0.0068, i)], 'glow');
      this.inside.add(o, s);
      this.ovulesIn.push(o);
      this.seedsIn.push(s);
    });
    this.fruit.add(this.skinSee, this.inside);

    // the plate, the whole ripe fruit on it, its two halves (cut faces up) and one seed shown large
    this.plate = hide(common.plate(0.17));
    this.plate.position.set(...PLATE_AT);
    this.whole = hide(tomato.tomatoFruit({ r: HALF_R, ripe: 1 }));
    for (let i = 0; i < 2; i++) this.halves.push(hide(tomato.tomatoHalf(HALF_R)));
    // one seed seen big: flat, smooth and pale (a lit one, not a stone), its flat side to the camera above the plate
    this.bigSeed = hide(M.solid([M.part(M.ball(0.05, 2), '#f8f0d2', { s: [1.35, 1, 0.3] }, { seed: 7, amount: 0.15 })], 'glow'));
    this.bigSeed.position.set(...SEED_AT);
    this.bigSeed.rotation.set(-0.7, 0.25, 0.4);
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline, look: Look) {
    const r = this.rig, F = FLOWER;
    // the stand: it lands, and goes away when the plant comes
    const place = tl.last('place', t), toPlant = tl.last('toPlant', t);
    let standS = place ? pop(progress(place, t)) : 0;
    if (toPlant) standS *= 1 - easeInOut(seg(progress(toPlant, t), 0, 0.4));
    r.root.visible = standS > 0.001;
    r.root.scale.setScalar(Math.max(0.001, standS));
    if (place) r.root.position.y = Y + 0.25 * (1 - easeOut(seg(progress(place, t), 0, 0.7)));
    const pose = poseAt(tl, t), open = pose.open && !look.closed;
    r.head.rotation.x = pose.tilt;
    r.head.rotation.z = 0;

    // fast forward on the stand: the petals droop, brown and fall; the stamens and the style wither; the ovary swells
    const l1 = tl.last('lapse1', t), k1 = l1 ? progress(l1, t) : 0;
    const restored = restoredAt(tl, t);
    r.petals.forEach((p: any, i: number) => {
      const k = clamp(k1 - i * 0.03);
      p.inner.rotation.z = lerp(0.25, -0.95, easeInOut(seg(k, 0, 0.45)));
      const gone = k >= 0.82, brown = k > 0.3;
      p.yellow.visible = !gone && !brown && !(open && p.front);
      p.see.visible = !gone && !brown && open && p.front;
      p.brown.visible = !gone && brown;
      const f = seg(k, 0.52, 0.82);
      p.pivot.position.y = -0.45 * f * f;
      p.pivot.scale.setScalar(1 - 0.4 * f);
    });
    r.sepals.front.visible = !open;
    r.sepals.see.visible = open;
    const wither = seg(k1, 0.15, 0.7);
    r.stamens.visible = k1 < 0.72;
    r.stamens.scale.set(1 - 0.3 * wither, 1 - 0.65 * wither, 1 - 0.3 * wither);
    r.top.visible = k1 < 0.8;
    r.top.scale.set(1, 1 - 0.6 * seg(k1, 0.25, 0.78), 1);
    const swell = lerp(1, 2.0, easeInOut(seg(k1, 0.15, 1)));
    r.ovary.scale.setScalar(swell);

    // the parts: the front half see-through, the part looked at last lit
    const lit = open ? look.lit : null;
    const sp = r.stamenParts;
    sp.front.visible = !open;
    sp.see.visible = open;
    sp.halo.visible = r.ring.visible = look.closed && !restored;
    const lights = (p: Part | null, ...names: Part[]) => !!p && names.includes(p);
    sp.antherLit.visible = lights(lit, 'stamen', 'anther');
    sp.anther.visible = !sp.antherLit.visible;
    sp.filamentLit.visible = lights(lit, 'stamen', 'filament');
    sp.filament.visible = !sp.filamentLit.visible;
    const op = r.ovaryParts;
    op.front.visible = !open;
    op.see.visible = open && !look.clear;
    op.clear.visible = open && look.clear;
    op.backLit.visible = lights(lit, 'pistil', 'ovary');
    op.back.visible = !op.backLit.visible;
    op.core.visible = open;
    // the ovules: all alike; lit when looked at; once the tube chose one, it glows and the others fade
    const ovEv = tl.last('ovule', t), chosen = ovEv && look.ovule >= 0 ? look.ovule : -1;
    r.ovules.lit.visible = open && chosen < 0 && lit === 'ovule';
    r.ovules.all.visible = open && chosen < 0 && !r.ovules.lit.visible;
    r.ovules.faded.visible = open && chosen >= 0;
    r.ovules.one.visible = open && chosen >= 0;
    if (chosen >= 0) {
      const q = ovaryPt(F.ovules[chosen]);
      r.ovules.one.position.set(q[0], q[1] - F.ovaryFoot, q[2]);
    }

    // pollen on the stigma; the grain swells and grows its tube
    const poll = tl.last('pollinate', t), germ = tl.last('germ', t);
    const pollOn = !!poll && progress(poll, t) >= 0.5 && !restored;
    r.grains.visible = pollOn;
    r.grain.visible = pollOn;
    r.grain.scale.setScalar(germ ? 1 + 0.3 * easeOut(seg(progress(germ, t), 0, 0.4)) : 1);
    const tp = tubePath(tl, t, look), tm = this.m.tomato;
    const pl = r.pistil, tubeOn = !!tp;
    pl.styleSee.visible = tubeOn;
    pl.styleLit.visible = !tubeOn && lights(lit, 'pistil', 'style');
    pl.style.visible = !tubeOn && !pl.styleLit.visible;
    pl.stigmaLit.visible = lights(lit, 'pistil', 'stigma');
    pl.stigma.visible = !pl.stigmaLit.visible;

    r.tubes.forEach((m: any, i: number) => {
      const p = tp?.parts[i];
      if (p) tm.span(m, p[0], p[1]);
      else m.visible = false;
    });
    r.tip.visible = !!tp;
    if (tp) r.tip.position.set(...tp.tip);

    // the male cell waits at the tube's mouth in the ovary, then goes down it into the ovule and meets the female cell
    const meet = tl.last('meet', t), km = meet ? progress(meet, t) : 0;
    const femaleAt = femalePath(tl, t, look.ovule);
    r.female.visible = !!femaleAt;
    if (femaleAt) r.female.position.set(...femaleAt);
    r.female.scale.setScalar(Math.max(0.001, pop(seg(km, 0, MEET.show)) * (1 + 0.45 * easeOut(seg(km, MEET.join[0], MEET.join[1] + 0.05)))));
    const mAt = malePath(tl, t, look.ovule);
    r.male.visible = !!mAt;
    if (mAt) r.male.position.set(...mAt);
    r.male.scale.setScalar(1 - 0.5 * seg(km, MEET.join[0], MEET.join[1]));
    const fl = seg(km, MEET.flash, 1);
    r.flash.visible = !!femaleAt && fl > 0 && fl < 1;
    if (femaleAt) r.flash.position.set(...femaleAt);
    r.flash.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * fl) * 1.6));

    // the pollen stick: it comes in from the left, touches, and goes
    this.stick.visible = this.stickLoaded.visible = this.falling.visible = false;
    const st = latest(tl, t, 'collect', 'pollinate', 'fall');
    if (st && progress(st, t) < 1) {
      const k = progress(st, t), to = st.type === 'collect' ? TOUCH.anther : st.type === 'pollinate' ? TOUCH.stigma : TOUCH.petal;
      const loaded = st.type === 'collect' ? k >= 0.5 : st.type === 'pollinate' ? k < 0.5 : k < 0.45;
      const m = loaded ? this.stickLoaded : this.stick;
      const tip = headPt(to, pose.tilt), away: V3 = [tip[0] - 0.32, tip[1] + 0.16, tip[2] + 0.18];
      const inn = easeInOut(seg(k, 0, 0.38)), out = easeInOut(seg(k, 0.62, 1)), wob = Math.sin(seg(k, 0.38, 0.62) * Math.PI * 3) * 0.006;
      const at = lerp3(lerp3(away, tip, inn), away, out);
      const a = -0.42;
      m.visible = true;
      m.rotation.set(0, 0, a);
      m.position.set(at[0] - 0.165 * Math.cos(a) + 0.008 * Math.sin(a), at[1] - 0.165 * Math.sin(a) - 0.008 * Math.cos(a) + wob, at[2]);
      if (st.type === 'fall' && k > 0.4) {
        const f = seg(k, 0.4, 1);
        this.falling.visible = true;
        this.falling.position.set(tip[0], tip[1] - 0.3 * f * f, tip[2]);
      }
      // the touch on the anthers shakes the flower a little, and a few grains fall from them
      if (st.type === 'collect') {
        const sh = seg(k, 0.38, 0.62), f = seg(k, 0.42, 0.8);
        r.head.rotation.z = Math.sin(sh * Math.PI * 4) * Math.sin(sh * Math.PI) * 0.03;
        this.falling.visible = f > 0 && f < 1;
        this.falling.position.set(tip[0] + 0.004, tip[1] - 0.012 - 0.16 * f * f, tip[2] + 0.006);
      }
    }

    // the plant comes; the fruit grows, shows its seeds, ripens, is picked, laid on the plate and cut
    const kp = toPlant ? progress(toPlant, t) : 0, plantS = pop(seg(kp, 0.3, 1));
    this.pot.visible = plantS > 0.001;
    this.pot.scale.setScalar(Math.max(0.001, plantS));
    const l2 = tl.last('lapse2', t), l3 = tl.last('lapse3', t), seeds = tl.last('seeds', t), pick = tl.last('pick', t), slice = tl.last('slice', t);
    const k2 = l2 ? progress(l2, t) : 0, k3 = l3 ? progress(l3, t) : 0;
    const size = l3 ? lerp(1, 1.1, k3) : l2 ? lerp(0.55, 1, easeInOut(k2)) : 0.55;
    const stage = !l3 ? 0 : k3 < 0.35 ? 0 : k3 < 0.58 ? 1 : k3 < 0.8 ? 2 : 3;
    const kPick = pick ? progress(pick, t) : 0;
    this.fruit.visible = plantS > 0.001 && kPick < 1;
    this.fruit.scale.setScalar(Math.max(0.001, size * plantS));
    const ks = seeds ? progress(seeds, t) : 0, seeThrough = !!seeds && ks > 0.12 && k3 < 0.1;
    this.stages.forEach((s, i) => (s.visible = i === stage && !seeThrough));
    this.skinSee.visible = seeThrough;
    this.inside.visible = seeThrough;
    this.ovulesIn.forEach((o, i) => o.scale.setScalar(Math.max(0.001, 1 - seg(ks, 0.3 + i * 0.02, 0.6 + i * 0.02))));
    this.seedsIn.forEach((o, i) => o.scale.setScalar(Math.max(0.001, pop(seg(ks, 0.42 + i * 0.02, 0.8 + i * 0.02)))));
    if (pick && kPick < 1) {
      const to: V3 = [PLATE_AT[0], Y + 0.012 + HALF_R * 0.85, PLATE_AT[2]], k = easeInOut(kPick);
      const p = lerp3(FRUIT_AT, to, k);
      this.fruit.position.set(p[0], p[1] + Math.sin(Math.PI * k) * 0.25, p[2]);
      this.fruit.scale.setScalar(lerp(size, HALF_R / FRUIT_R, k));
    } else this.fruit.position.set(...lerp3(POT_AT, FRUIT_AT, plantS));
    this.plate.visible = !!pick;
    this.plate.scale.setScalar(Math.max(0.001, pop(seg(kPick, 0, 0.3))));
    const kc = slice ? progress(slice, t) : 0;
    this.whole.visible = kPick >= 1 && kc < 0.3;
    this.whole.position.set(PLATE_AT[0], Y + 0.012 + HALF_R * 0.85, PLATE_AT[2]);
    this.halves.forEach((h, i) => {
      h.visible = !!slice && kc >= 0.3;
      const k = easeInOut(seg(kc, 0.3, 1)), side = i ? 1 : -1;
      h.position.set(lerp(PLATE_AT[0], HALVES[i][0], k), lerp(Y + 0.012 + HALF_R * 0.85, HALVES[i][1], k) + Math.sin(Math.PI * k) * 0.03, HALVES[i][2]);
      h.rotation.set(lerp(0, -Math.PI / 2, k), side * lerp(Math.PI / 2, 0, k), 0);
    });
    this.bigSeed.visible = !!slice && kc >= 0.75;
    this.bigSeed.scale.setScalar(Math.max(0.001, pop(seg(kc, 0.75, 1))));
  }
}
