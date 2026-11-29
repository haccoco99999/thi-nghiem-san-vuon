// Experiment 7 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp7.js) decides every move; this file
// turns its answers into events on the experiment clock, messages and the side panel's state. Strictly in order: the
// two butterflies into the garden, the male to the female (mating, then the fertilization card and ▶ TIẾP TỤC), the
// female onto the big leaf (she lays her eggs under it), ▶ CHUYỂN SANG GIAI ĐOẠN NỞ (day 3, day 7: a caterpillar comes
// out), the leaf card to the caterpillar (a long part: it eats, moults three times, walks to the branch and turns into
// a pupa), [ MẶT CẮT 3D ] (the four forming parts can be clicked), ▶ TUA NHANH THỜI GIAN VŨ HÓA (a long part: the
// butterfly comes out and flies to the flower), and the four stage cards on their pads. The magnifier and the ruler
// only look and measure.
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext, StageHost } from '$lib/core/stage-host';
import { app as appState } from '$lib/core/app.svelte';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp7';
import * as L from '$lib/logic/exp7.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import type { V3 } from '$lib/models/kit';
import {
  AREA, CLUSTER, DUR, EGGS_BOX, EMERGE, FEMALE_BOX, FERT, GROW, HATCH, LAY, LEAF_BOX, MATE, PUPA_BOX, PUPA_MID,
  PART_NAMES, Scene7, bodyBox, bodyMid, larvaBody, leafPt, padBox, partAt, shotFor, type Fit, type PartName, type ShotName,
} from './scene';
import { BITES_U } from '$lib/models/garden';
import { SOUNDS } from './sounds';
import { T7 } from './texts';
import { ICONS } from './icons';

const md = TEXT.md, app = TEXT.app;
type State = ReturnType<typeof L.initialState>;
export type View = ShotName;
export type LensTarget = 'eggs' | 'larva' | 'pupa';
export const TOOLS = ['male', 'female', 'lens', 'leaf', 'ruler'] as const;
export type Tool = (typeof TOOLS)[number];
/** the four stage cards in the tray, in a mixed order (stage i is md.sort.cards[i], the logic's card i) */
export const STAGE_ORDER = [2, 0, 3, 1];
export const stageId = (i: number) => `stage${i}`;
/** a tray card → its stage (-1: not a stage card) */
export const stageOf = (id: string) => (/^stage[0-3]$/.test(id) ? Number(id[5]) : -1);
/** a pad's zone → the logic's slot (null: on no pad) */
export const slotOf = (zone: string | null) => (zone && /^slot[0-3]$/.test(zone) ? Number(zone[4]) : null);
/** a butterfly's zone → the logic's zone ('area' the garden, 'leaf' the big leaf) */
export const butterflyZone = (zone: string | null): 'area' | 'leaf' | null => (zone === 'area' || zone === 'leaf' ? zone : null);
/** the magnifier's zone → what it looks at */
export const lensTarget = (zone: string | null): LensTarget | null => (zone === 'eggs' || zone === 'larva' || zone === 'pupa' ? zone : null);
/** the label of the round close-up */
export const LENS_LABEL: Record<LensTarget, string> = { eggs: md.labels.eggsLens, larva: md.labels.larva, pupa: md.labels.pupa };
/** the logic's progress (stepStates) as the progress bar's states */
export const toSteps = (s: State): StepState[] => L.stepStates(s) as StepState[];

const corners = ([lo, hi]: Box): V3[] => [lo[0], hi[0]].flatMap((x) => [lo[1], hi[1]].flatMap((y) => [lo[2], hi[2]].map((z): V3 => [x, y, z])));
/** a named view of the garden corner */
export function shotFraming(name: ShotName, fit: Fit = 'full'): Framing {
  const s = shotFor(name, fit);
  return { shot: localShot(7, s), area: localPoints(7, corners(s.area)), margin: 0.04 };
}
/** the round close-up of the magnifier: what it looks at, from where */
const LENS_SHOT: Record<LensTarget, { dist: number; elev: number; side?: number; d: number }> = {
  eggs: { dist: 0.5, elev: -0.25, side: -0.25, d: 0.06 },
  larva: { dist: 0.6, elev: 0.75, side: -0.2, d: 0.1 },
  pupa: { dist: 0.6, elev: 0.12, d: 0.1 },
};
export function lensFraming(target: LensTarget, at: V3): Framing {
  const l = LENS_SHOT[target], d = l.d;
  return {
    shot: localShot(7, { target: at, dist: l.dist, elev: l.elev, side: l.side }),
    area: localPoints(7, corners([[at[0] - d, at[1] - d * 0.6, at[2] - d], [at[0] + d, at[1] + d * 0.6, at[2] + d]])),
    margin: 0.12,
  };
}
/** where the fresh leaf lands when the caterpillar is at bite i: on the big leaf, a little toward the tip */
export const foodAt = (i: number): V3 => leafPt(Math.min(0.85, BITES_U[i] + 0.14), -0.2, 0.004);
/** the bite the caterpillar eats (or goes to) at growth time k */
export function biteAt(k: number) {
  let i = 0;
  while (i < GROW.bites.length - 1 && k >= GROW.bites[i + 1] - 1.0) i++;
  return i;
}

export class Exp7Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view3: Scene7 | null = null;
  /** for the browser tests (moments().drawn): the experiment time of the last picture drawn */
  private drawnAt = -1;
  private unwatch: (() => void) | null = null;
  /** what the camera shows (a named view; the magnifier's close-up goes over it) */
  view = $state<View>('start');
  /** the round close-up of the magnifier: what it looks at, where, its label */
  lens = $state<{ target: LensTarget; at: V3; label: string } | null>(null);
  /** the fertilization card's labels: 0 none, 1 the sperm and the egg, 2 THỤ TINH, 3 the fertilized egg */
  fert = $state(0);
  /** the ruler lies along the caterpillar (its reading shows over the 3D view) */
  rulerOn = $state(false);
  /** the last length the ruler read (mm; null: not measured yet) */
  lastMm = $state<number | null>(null);
  /** the female has laid her eggs and flown away (▶ CHUYỂN SANG GIAI ĐOẠN NỞ shows) */
  layDone = $state(false);
  /** the four stage cards are in the tray */
  sortOpen = $state(false);
  /** a stage card went to a wrong pad: the panel shows the order as a hint */
  hint = $state(false);
  /** the results have come */
  done = $state(false);
  /** how many boxes of the diagram are lit */
  diagramShown = $state(0);
  private usedCards = $state<string[]>([]);
  /** when things run that no move may interrupt (experiment time) */
  private spans: [number, number][] = [];
  /** when both butterflies have landed */
  private landedAt = 0;
  /** named moments of the run, for the browser tests */
  private marks: Record<string, number> = {};

  constructor() {
    super(7, TEXT);
  }

  // ------------------------------------------------------------------ what the interface reads
  get logic() {
    void this.rev;
    return { ...this.s, parts: { ...this.s.parts }, sorted: [...this.s.sorted] };
  }
  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return toSteps(this.s);
  }
  get tray(): TrayCard[] {
    void this.rev;
    if (this.sortOpen) {
      return STAGE_ORDER.map((i) => ({ id: stageId(i), label: md.sort.cards[i], icon: ICONS[`stage${i}`], used: this.usedCards.includes(stageId(i)) }));
    }
    return TOOLS.map((id) => ({ id, label: md.tools[id], icon: ICONS[id], used: this.usedCards.includes(id) }));
  }
  /** the caterpillar's length now (mm, what the ruler reads) */
  get mm() {
    void this.rev;
    return L.larvaLengthMm(this.s) as number;
  }
  get busy() {
    const t = this.tl.now;
    return this.spans.some(([a, b]) => t >= a && t < b);
  }
  get task(): string {
    void this.rev;
    const s = this.s;
    if (s.complete) return md.finish.line;
    if (this.sortOpen) return md.msg.sortTask;
    if (s.adult) return app.nectar;
    if (s.metamorphosis) return md.right.emerging;
    if (s.cutawayObserved) return `${app.tapDots} ${fmt(T7.thenPress, md.buttons.emerge)}`;
    if (s.cutaway) return md.right.pupaStill;
    if (s.pupaFormed) return app.cutTask;
    if (s.larvaFed) return app.keepGoing;
    if (s.larvaAppeared) return md.msg.feedTask;
    if (s.hatching) return md.right.eggsGrow;
    if (s.eggLaid) return this.layDone ? app.hatchTask : md.right.layStart;
    if (s.continued) return md.msg.layTask;
    if (s.fertilized) return `${md.right.fert} ${fmt(T7.thenPress, md.buttons.go)}`;
    if (s.mated) return md.right.mate;
    return this.msg(L.promptKey(s)) ?? '';
  }
  get scene(): string {
    void this.rev;
    const s = this.s, low = (w: string) => w.toLocaleLowerCase('vi'), things: string[] = [T7.corner];
    const t = this.tl.now, flown = !!this.tl.last('lay', t) && this.layDone;
    if (s.malePlaced && !flown) things.push(low(md.labels.male));
    if (s.femalePlaced && !flown) things.push(low(md.labels.female));
    if (s.eggLaid) things.push(s.larvaAppeared ? T7.shells : low(md.labels.eggs));
    if (s.larvaAppeared && !s.pupaFormed) things.push(low(md.labels.larva));
    if (s.pupaFormed) things.push(s.adult ? T7.emptyCase : low(md.labels.pupa));
    if (s.adult) things.push(low(md.labels.adult));
    const list = fmt(SHARED.scene.onTable, things.join(', '));
    if (this.long && this.caption) return `${fmt(SHARED.scene.fastForward, this.caption)} ${list}`;
    if (this.lens) return `${list} ${md.tools.lens}: ${low(this.lens.label)}.`;
    return list;
  }
  override label(item: string) {
    if (item === 'maleFly') return T7.maleFly;
    const st = stageOf(item);
    if (st >= 0) return md.sort.cards[st];
    return (md.tools as Record<string, string>)[item] ?? super.label(item);
  }

  // ------------------------------------------------------------------ zones
  /** the caterpillar's zone now (null: there is none, or it has turned into a pupa) */
  private larvaZone(): Zone | null {
    const b = this.s.larvaAppeared && !this.s.pupaFormed ? larvaBody(this.tl, this.tl.now) : null;
    return b ? { id: 'larva', name: T7.larva, box: bodyBox(b, 0.06), rank: 2 } : null;
  }
  zonesFor(item: string): Zone[] {
    void this.rev;
    const s = this.s;
    if (stageOf(item) >= 0) return [0, 1, 2, 3].map((i) => ({ id: `slot${i}`, name: md.sort.slots[i], box: padBox(i), label: 'bottom' as const }));
    const zones: Zone[] = [{ id: 'area', name: app.zone, box: AREA, label: 'bottom' }];
    const leaf: Zone = { id: 'leaf', name: T7.leaf, box: LEAF_BOX, rank: 1 };
    if (item === 'male' || item === 'maleFly') {
      if (L.bothPlaced(s) && !s.mated) zones.push({ id: 'female', name: T7.female, box: FEMALE_BOX, rank: 2 });
    } else if (item === 'female') {
      // first into the garden (the leaf is part of it: one place to choose, as the task says), later onto the leaf
      if (s.continued && !s.eggLaid) zones.push(leaf);
    } else if (item === 'lens') {
      zones.push(leaf);
      if (s.eggLaid) zones.push({ id: 'eggs', name: T7.eggs, box: EGGS_BOX, rank: 2 });
      const z = this.larvaZone();
      if (z) zones.push(z);
      if (s.pupaFormed) zones.push({ id: 'pupa', name: T7.pupa, box: PUPA_BOX, rank: 2 });
    } else if (item === 'leaf' || item === 'ruler') {
      const z = this.larvaZone();
      if (z) zones.push(z);
    }
    return zones;
  }

  /** the four forming parts inside the see-through pupa (a click lights one; they are not needed to go on) */
  hotspots(): Hotspot[] {
    void this.rev;
    const s = this.s;
    if (!s.cutawayObserved || s.metamorphosis || this.lens) return [];
    const near = (p: V3, d = 0.012): Box => [[p[0] - d, p[1] - d, p[2] - d], [p[0] + d, p[1] + d, p[2] + d]];
    return PART_NAMES.map((p) => ({ id: `part-${p}`, name: md.parts[p], box: near(partAt(p)), activate: () => this.choosePart(p) }));
  }

  // ------------------------------------------------------------------ the camera
  framing(): Framing {
    return this.lens ? lensFraming(this.lens.target, this.lens.at) : shotFraming(this.view, this.fit());
  }
  /** the room the screen leaves over the picture now (the stage's size) */
  private fit(): Fit {
    const el = this.host?.el, w = el?.clientWidth ?? 0, h = el?.clientHeight ?? 0;
    return !w || !h ? 'full' : w <= h ? 'tall' : h < 480 ? 'low' : 'full';
  }
  private look() {
    this.host?.go(this.framing(), 'glide');
  }
  private go(view: View) {
    this.view = view;
    this.lens = null;
    this.look();
  }
  /** the round close-up goes away */
  closeLens() {
    if (!this.lens) return;
    this.lens = null;
    this.play('click');
    this.look();
    this.changed();
  }

  // ------------------------------------------------------------------ the moves
  protected dropped(item: string, zone: string | null): DropResult {
    const st = stageOf(item);
    if (st >= 0) return this.sortCard(st, zone);
    if (this.busy) return { ok: false, msg: app.busy };
    if (item === 'maleFly' || (item === 'male' && this.s.malePlaced)) return this.mate(zone);
    if (item === 'male' || item === 'female') return this.butterfly(item, zone);
    if (item === 'lens') return this.magnify(zone);
    if (item === 'leaf') return this.feed(zone);
    if (item === 'ruler') return this.measure(zone);
    return { ok: false, msg: null };
  }

  private butterfly(sex: 'male' | 'female', zone: string | null): DropResult {
    const d = L.decideButterfly(this.s, sex, butterflyZone(zone)) as { ok: boolean; msg?: string | null; action?: string };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    if (d.action === 'layEggs') return this.layEggs();
    const r = L.applyButterfly(this.s, d.action);
    this.useCard(sex);
    const ev = this.event(sex === 'male' ? 'arriveMale' : 'arriveFemale', {}, {
      dur: DUR.arrive, cues: [{ at: 0, sfx: 'flutter', dur: DUR.arrive - 0.15 }, { at: DUR.arrive - 0.08, sfx: 'land' }],
    });
    this.landedAt = Math.max(this.landedAt, ev.t0 + ev.dur);
    this.mark(sex, ev.t0 + ev.dur + 0.05);
    if (!r.ready) return { ok: true, msg: sex === 'male' ? md.right.male : null };
    this.at(this.landedAt, () => {
      this.go('pair');
      this.changed();
    });
    this.mark('pair', this.landedAt + MOVE.glide + 0.1);
    return { ok: true, msg: md.right.pair };
  }

  private mate(zone: string | null): DropResult {
    if (L.bothPlaced(this.s) && !this.s.mated && this.tl.now < this.landedAt) return { ok: false, msg: app.busy };
    const d = L.decideMating(this.s, zone === 'female') as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (d.msg) {
        const b = this.event('back', {}, { dur: DUR.back, cues: [{ at: 0, sfx: 'flutter', dur: DUR.back - 0.1 }, { at: DUR.back - 0.06, sfx: 'land' }] });
        this.span(b.t0, b.t0 + b.dur);
        this.mark('back', b.t0 + b.dur + 0.05);
      }
      return { ok: false, msg: this.msg(d.msg) };
    }
    L.applyMating(this.s);
    this.lens = null;
    this.long = true;
    const m = this.event('mate', {}, {
      dur: DUR.mate, cues: [{ at: 0, sfx: 'flutter', dur: MATE.fly }, { at: MATE.fly, sfx: 'land' }, { at: MATE.turn, sfx: 'join', gain: 0.5 }],
    });
    const f = this.event('fert', {}, {
      dur: DUR.fert, delay: DUR.mate, cues: [{ at: 0, sfx: 'card' }, { at: FERT.swim, sfx: 'join' }, { at: FERT.join, sfx: 'shimmer' }],
    });
    this.span(m.t0, f.t0 + f.dur);
    this.at(f.t0, () => this.go('fert'));
    this.at(f.t0 + FERT.rise, () => {
      this.fert = 1;
      appState.announce(`${md.fert.sperm}. ${md.fert.egg}.`);
    });
    this.at(f.t0 + FERT.swim, () => {
      this.fert = 2;
      appState.announce(md.fert.step);
    });
    this.at(f.t0 + FERT.join, () => {
      this.fert = 3;
      appState.announce(md.labels.zygote);
    });
    this.at(f.t0 + f.dur, () => {
      L.applyFertilization(this.s);
      this.long = false;
      this.say(md.right.fert);
      this.changed();
    });
    this.mark('mating', m.t0 + MATE.turn + 0.4);
    this.mark('fert', f.t0 + FERT.glow);
    this.mark('fertDone', f.t0 + f.dur + 0.05);
    return { ok: true, msg: md.right.mate };
  }

  /** ▶ TIẾP TỤC after the fertilization: the card folds away; the female is to be put on the leaf */
  goOn() {
    if (this.long || !L.applyContinue(this.s)) return;
    this.fert = 0;
    this.event('cont', {}, { dur: DUR.cont, sound: 'card' });
    this.usedCards = this.usedCards.filter((c) => c !== 'female');
    this.go('leaf');
    this.play('click');
    this.say(md.right.afterFert);
    this.changed();
  }

  private layEggs(): DropResult {
    L.applyButterfly(this.s, 'layEggs');
    this.lens = null;
    const ev = this.event('lay', {}, {
      dur: DUR.lay,
      cues: [{ at: 0, sfx: 'flutter', dur: LAY.at }, ...LAY.eggs.map((at) => ({ at, sfx: 'lay' })), { at: LAY.away, sfx: 'flutter', dur: DUR.lay - LAY.away - 0.2 }],
    });
    this.span(ev.t0, ev.t0 + ev.dur);
    this.at(ev.t0 + ev.dur, () => {
      this.layDone = true;
      this.useCard('female');
      this.say(md.right.laid);
      this.changed();
    });
    this.mark('laying', ev.t0 + LAY.eggs[2] + 0.1);
    this.mark('laid', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: md.right.layStart };
  }

  private magnify(zone: string | null): DropResult {
    const target = lensTarget(zone);
    const d = L.decideLens(this.s, target) as { ok: boolean; msg?: string | null; action?: string; target?: LensTarget };
    if (!d.ok || !d.target) return { ok: false, msg: this.msg(d.msg) };
    L.applyLens(this.s, d.action);
    const b = d.target === 'larva' ? larvaBody(this.tl, this.tl.now) : null;
    const at: V3 = d.target === 'eggs' ? [CLUSTER[0], CLUSTER[1] - 0.012, CLUSTER[2]] : d.target === 'pupa' ? PUPA_MID : b ? bodyMid(b) : leafPt(0.5, 0.2);
    this.lens = { target: d.target, at, label: LENS_LABEL[d.target] };
    this.play('lens');
    this.look();
    if (d.action === 'lensEggs') {
      this.mark('eggsLens', this.tl.now + MOVE.glide + 0.1);
      return { ok: true, msg: md.right.eggsLens };
    }
    if (d.action === 'lensPupa') this.after(MOVE.glide, () => this.toDay(18));
    return { ok: true, msg: app.lensOn };
  }

  /** ▶ CHUYỂN SANG GIAI ĐOẠN NỞ: the eggs darken (day 3), a caterpillar comes out (day 7) and crawls onto the leaf */
  hatch() {
    if (this.busy) return this.say(app.busy);
    if (!this.layDone || !L.startHatching(this.s)) return;
    const h = this.event('hatch', {}, { dur: DUR.hatch, cues: [{ at: HATCH.crack, sfx: 'crack' }, { at: HATCH.crack + 0.35, sfx: 'crack', gain: 0.6 }] });
    this.span(h.t0, h.t0 + h.dur);
    this.go('leaf');
    this.play('click');
    this.at(h.t0 + HATCH.day3, () => this.toDay(3, md.right.eggsGrow));
    this.at(h.t0 + HATCH.day7, () => this.toDay(7));
    this.at(h.t0 + h.dur, () => {
      this.go('eat');
      this.say(md.right.larva);
      this.changed();
    });
    this.mark('day3', h.t0 + HATCH.day3 + 0.1);
    this.mark('hatched', h.t0 + h.dur + MOVE.glide + 0.1);
    this.changed();
  }
  private toDay(day: number, msg?: string) {
    if (!L.arriveDay(this.s, day)) return;
    this.showCaption(md.days[L.DAYS.indexOf(day)], 2.2);
    if (msg) this.say(msg);
    this.changed();
  }

  private feed(zone: string | null): DropResult {
    const d = L.decideLeaf(this.s, zone === 'larva') as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const r = L.applyFeed(this.s);
    this.useCard('leaf');
    const g = this.tl.last('grow', this.tl.now);
    this.event('food', { at: foodAt(g ? biteAt(this.tl.now - g.t0) : 0) }, { dur: DUR.food, cues: [{ at: DUR.food * 0.85, sfx: 'land', gain: 0.7 }] });
    if (r.first) this.grow();
    return { ok: true, msg: md.right.eating };
  }

  /** after the first meal (a long part): bites, three moults, big enough, the walk to the branch, the pupa */
  private grow() {
    this.long = true;
    const cues: Cue[] = [];
    for (const b of GROW.bites) for (const x of [-0.3, -0.1, 0.1, 0.35, 0.6]) cues.push({ at: b + x, sfx: 'munch', gain: 0.8 });
    for (const m of GROW.moults) cues.push({ at: m, sfx: 'moult' });
    cues.push({ at: GROW.grown, sfx: 'moult', gain: 0.6 }, { at: GROW.pupa[0] + 0.3, sfx: 'shimmer' });
    const g = this.event('grow', {}, { dur: DUR.grow, cues });
    this.go('eat');
    GROW.moults.forEach((m, j) => {
      this.at(g.t0 + m + 0.1, () => {
        L.applyMolt(this.s);
        this.say(this.rulerOn ? `${md.right.length} ${this.remeasure()}` : md.right.length);
        this.changed();
      });
      this.mark(`moult${j + 1}`, g.t0 + m + 0.6);
    });
    this.at(g.t0 + GROW.grown, () => {
      L.applyGrown(this.s);
      appState.announce(this.rulerOn ? `${md.growth[2]} ${this.remeasure()}` : md.growth[2]);
      this.changed();
    });
    this.span(g.t0 + GROW.walk[0], g.t0 + DUR.grow);
    this.at(g.t0 + GROW.walk[0], () => {
      if (this.rulerOn) this.rulerAway();
      this.go('pupa');
      this.changed();
    });
    this.at(g.t0 + DUR.grow, () => {
      L.applyPupation(this.s);
      this.long = false;
      this.showCaption(md.days[3], 2.2);
      this.say(md.right.pupa);
      this.changed();
    });
    this.mark('eating', g.t0 + GROW.bites[0] + 0.2);
    this.mark('grown', g.t0 + GROW.grown + 1.0);
    this.mark('walk', g.t0 + (GROW.walk[0] + GROW.walk[1]) / 2);
    this.mark('hang', g.t0 + GROW.hang[1]);
    this.mark('pupa', g.t0 + DUR.grow + 0.1);
  }

  private measure(zone: string | null): DropResult {
    const d = L.decideRuler(this.s, zone === 'larva') as { ok: boolean; msg?: string | null; mm?: number };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    this.useCard('ruler');
    const mm = d.mm ?? this.mm;
    this.lastMm = mm;
    if (!this.rulerOn) {
      this.rulerOn = true;
      this.event('ruler', { on: true }, { dur: DUR.ruler, sound: 'card' });
    }
    return { ok: true, msg: fmt(T7.measured, mm) };
  }
  /** the caterpillar grew while the ruler lies along it: the panel's reading follows, and the new length is said */
  private remeasure() {
    this.lastMm = this.mm;
    return fmt(T7.measured, this.mm);
  }
  /** the ruler is put away (its reading was clicked, or the caterpillar sets off for the branch) */
  rulerAway() {
    if (!this.rulerOn) return;
    this.rulerOn = false;
    this.event('ruler', { on: false }, { dur: DUR.ruler });
    this.play('click');
    this.changed();
  }

  /** [ MẶT CẮT 3D ]: the pupa's case turns see-through (day 18): the forming parts show */
  cut() {
    if (this.busy) return this.say(app.busy);
    if (!L.openCutaway(this.s)) return;
    const c = this.event('cut', {}, { dur: DUR.cut, sound: 'shimmer' });
    this.span(c.t0, c.t0 + c.dur);
    this.go('cut');
    this.say(md.right.pupaStill);
    this.at(c.t0 + c.dur, () => {
      L.observeCutaway(this.s);
      this.toDay(18);
      this.changed();
    });
    this.mark('cut', c.t0 + c.dur + MOVE.glide);
    this.changed();
  }
  /** a click on a forming part (null: on the 3D view but on no part) */
  choosePart(part: PartName | null) {
    const d = L.decidePart(this.s, part) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (!d.msg) return;
      this.play('wrong');
      return this.say(this.msg(d.msg));
    }
    L.applyPart(this.s, part);
    this.event('part', { part }, { dur: DUR.part, sound: 'glint' });
    this.say(md.parts[part!]);
    this.changed();
  }

  /** ▶ TUA NHANH THỜI GIAN VŨ HÓA (a long part): the butterfly comes out, dries its wings and flies to the flower */
  emerge() {
    if (!this.s.cutawayObserved) {
      this.play('wrong');
      return this.say(md.msg.locked);
    }
    if (this.busy) return this.say(app.busy);
    if (!L.startMetamorphosis(this.s)) return;
    this.long = true;
    const E = EMERGE;
    const e = this.event('emerge', {}, {
      dur: DUR.emerge,
      cues: [
        { at: 0, sfx: 'shimmer', gain: 0.6 }, { at: E.clear, sfx: 'shimmer', gain: 0.5 }, { at: E.crack - 0.6, sfx: 'emerge', dur: 2.4 },
        { at: E.crack, sfx: 'crack' }, { at: E.grow[0], sfx: 'emerge', dur: E.grow[1] - E.grow[0] }, { at: E.dry[0] + 1, sfx: 'flutter', dur: 0.6, gain: 0.6 },
        { at: E.fly[0], sfx: 'flutter', dur: E.fly[1] - E.fly[0] - 0.2 }, { at: E.fly[1] - 0.1, sfx: 'land' }, { at: E.nectar + 0.4, sfx: 'nectar' },
      ],
    });
    this.span(e.t0, e.t0 + e.dur);
    this.go('out');
    this.say(md.right.emerging);
    this.at(e.t0 + E.fly[0], () => {
      L.applyAdult(this.s);
      this.showCaption(md.days[5], 2.2);
      this.say(md.right.adult);
      this.go('emerge');
      this.changed();
    });
    this.at(e.t0 + E.nectar, () => this.say(app.nectar));
    this.at(e.t0 + e.dur, () => {
      this.long = false;
      this.startSorting();
    });
    this.mark('emerging', e.t0 + E.out[1]);
    this.mark('wings', e.t0 + E.dry[1] - 0.5);
    this.mark('adult', e.t0 + E.nectar + 0.5);
    this.mark('sorting', e.t0 + e.dur + MOVE.glide + 0.1);
    this.changed();
  }

  private startSorting() {
    this.sortOpen = true;
    this.event('sorting', {}, { dur: DUR.sorting, sound: 'page' });
    this.go('sort');
    this.say(md.msg.sortTask);
    this.changed();
  }
  private sortCard(card: number, zone: string | null): DropResult {
    const d = L.decideSort(this.s, card, slotOf(zone)) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (d.msg) this.hint = true;
      return { ok: false, msg: this.msg(d.msg) };
    }
    const r = L.applySort(this.s, card);
    this.useCard(stageId(card));
    this.event('sort', { card }, { dur: DUR.sort, cues: [{ at: DUR.sort * 0.85, sfx: 'card' }] });
    if (!r.done) return { ok: true, msg: null };
    this.finish();
    return { ok: true, msg: md.sort.right };
  }

  // ------------------------------------------------------------------ the end
  private finish() {
    const ev = this.event('finish', {}, { dur: DUR.finish, delay: DUR.sort, cues: [{ at: 0, sfx: 'finish' }] });
    this.at(ev.t0, () => {
      this.done = true;
      appState.announce(`${md.finish.title}. ${md.finish.line}`);
      this.changed();
    });
    md.diagram.forEach((_, i) => this.at(ev.t0 + 0.3 + i * 0.4, () => (this.diagramShown = i + 1)));
    this.mark('finish', ev.t0 + 0.6);
    this.mark('results', ev.t0 + ev.dur + 0.05);
  }

  // ------------------------------------------------------------------ helpers
  private span(a: number, b: number) {
    this.spans.push([a, b]);
    this.at(b, () => this.changed());
  }
  private useCard(id: string) {
    if (!this.usedCards.includes(id)) this.usedCards = [...this.usedCards, id];
  }
  private mark(name: string, t: number) {
    this.marks[name] = t;
  }

  protected build3D(ctx: BuildContext) {
    this.view3 = new Scene7(ctx.kits);
    return this.view3.group;
  }
  protected update3D(t: number) {
    this.view3?.show(t, this.tl);
  }
  protected restart() {
    this.s = L.initialState();
    this.view = 'start';
    this.lens = null;
    this.fert = 0;
    this.rulerOn = false;
    this.lastMm = null;
    this.layDone = false;
    this.sortOpen = false;
    this.hint = false;
    this.done = false;
    this.diagramShown = 0;
    this.usedCards = [];
    this.spans = [];
    this.landedAt = 0;
    this.marks = {};
  }
  protected extraState() {
    return {
      logic: JSON.parse(JSON.stringify(this.s)), view: this.view, lens: this.lens?.target ?? null, fert: this.fert, rulerOn: this.rulerOn,
      layDone: this.layDone, sortOpen: this.sortOpen, hint: this.hint, done: this.done, diagram: this.diagramShown, used: [...this.usedCards],
      spans: this.spans.length,
    };
  }
  override attach(host: StageHost) {
    super.attach(host);
    this.unwatch?.();
    let fit = this.fit();
    this.unwatch = host.watch(() => {
      this.drawnAt = this.tl.at(host.now());
      // the phone turned or the window resized: the views framed for the room there is are framed again
      if (fit === (fit = this.fit()) || this.lens || (this.view !== 'cut' && this.view !== 'fert')) return;
      this.look();
    });
  }
  override destroy() {
    this.unwatch?.();
    this.unwatch = null;
    super.destroy();
  }
  /** for the browser tests: the named moments of the run, and drawn: the time of the last picture (a busy software
   *  GPU lags behind the virtual clock, and the stage skips frames while it does) */
  override moments() {
    return { ...this.marks, drawn: this.drawnAt };
  }
}
