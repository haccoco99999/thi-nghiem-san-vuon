// Experiment 8 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp8.js) decides every move; this file
// turns its answers into events on the experiment clock, messages and the side panel's state. Strictly in order: the
// boar and the sow onto the table and ▶ BẮT ĐẦU QUAN SÁT; a click on each pig (identify); the sperm and the egg
// (a click names each one, then each goes to its pig's area); one of the ten sperm to the big egg (fertilization); the
// magnifier on the zygote and a click on it; the embryo's time bar (and the magnifier at Ngày 30); the fetus's time bar
// (its parts clicked, the magnifier near birth); the birth (a click on the piglet, the magnifier); the piglet's time bar
// and the three piglets compared; the adult's time bar; the eight stage cards on their places. ▶ TIẾP TỤC moves from a
// finished phase to the next. The magnifier only looks.
import { Lab, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext, StageHost } from '$lib/core/stage-host';
import { app as appState } from '$lib/core/app.svelte';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp8';
import * as L from '$lib/logic/exp8.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import { projectLocal, type Box } from '$lib/world/pick';
import type { V3 } from '$lib/models/kit';
import type { FetusPart } from '$lib/models/cells';
import {
  BIRTH, DUR, EGG_AT, EGG_BOX, EGG_FROM, EGG_TO, FEMALE_AREA_BOX, FEMALE_BOX, FERT, FETUS_BOX, MALE_AREA_BOX, MALE_BOX,
  NEAR_EGG_BOX, PH, SHOTS, SPERM_FROM, SPERM_TO, SPOT, Scene8, TABLE_BOX, barAt, cellBox, cmpPose, fetusPartAt, malePose,
  motherPose, phaseAt, pigPoint, pigletBox, pigletPose, ringAt, slotBox, spermBox, stepDur, swimming, type BarEv, type BarName, type ShotName,
} from './scene';
import { SOUNDS } from './sounds';
import { T8 } from './texts';
import { ICONS } from './icons';

const md = TEXT.md, app = TEXT.app;
type State = ReturnType<typeof L.initialState>;
export type View = ShotName;
export const TOOLS = ['male', 'female', 'lens'] as const;
export type Tool = (typeof TOOLS)[number];
export type LensTarget = 'male' | 'female' | 'sperm' | 'egg' | 'zygote' | 'embryo' | 'fetus' | 'kitten' | 'mother';
export type Cell = 'sperm' | 'egg';
/** the eight stage cards in the tray, in a mixed order (card i is md.sort.cards[i], the logic's card i) */
export const CARD_ORDER = [5, 2, 7, 0, 6, 1, 3, 4];
export const cardId = (i: number) => `card${i}`;
/** a tray card → its stage card (-1: not a stage card) */
export const cardOf = (id: string) => (/^card[0-7]$/.test(id) ? Number(id[4]) : -1);
/** a place's zone → the logic's slot (null: on no place) */
export const slotOf = (zone: string | null) => (zone && /^slot[0-7]$/.test(zone) ? Number(zone[4]) : null);
/** one of the ten sperm around the big egg → its number (-1: not one of them) */
export const swimmerOf = (id: string) => (/^swim\d$/.test(id) ? Number(id[4]) : -1);
export const swimmerId = (i: number) => `swim${i}`;
/** the time bars and the phase each belongs to */
export const BARS: Record<BarName, number> = { embryo: PH.embryo, fetus: PH.fetus, growth: PH.growth, adult: PH.adult };
export const barOf = (phase: number): BarName | null => (Object.keys(BARS) as BarName[]).find((b) => BARS[b] === phase) ?? null;
/** the fetus's parts the panel ticks (the ears may be clicked too) */
export const FETUS_PARTS: FetusPart[] = ['head', 'body', 'legs', 'tail', 'ears'];
/** the label of the round close-up */
export const LENS_LABEL: Record<LensTarget, string> = {
  male: md.labels.male, female: md.labels.female, sperm: md.labels.sperm, egg: md.labels.egg, zygote: T8.lensZygote,
  embryo: md.labels.embryo, fetus: T8.lensFetus, kitten: md.labels.kittenNew, mother: app.motherLabel,
};
/** the logic's progress (stepStates) as the progress bar's states */
export const toSteps = (s: State): StepState[] => L.stepStates(s) as StepState[];
/** the view of each phase */
export function viewOf(phase: number, compare = false): View {
  if (phase <= PH.identify) return 'start';
  if (phase === PH.cells) return 'cells';
  if (phase === PH.fertilize) return 'fert';
  if (phase <= PH.fetus) return 'inside';
  if (phase <= PH.adult) return compare ? 'compare' : 'table';
  return 'sort';
}
/** what each stage of the review says (the sentences of the run, read again) */
export const REVIEW: string[][] = [
  [md.right.intro, md.right.maleId, md.right.femaleId],
  [md.right.spermInfo, md.right.eggInfo, `${md.labels.sperm}: ${md.cellInfo.sperm}.`, `${md.labels.egg}: ${md.cellInfo.egg}.`],
  [md.right.fertilized],
  [md.right.zygote],
  md.markInfo.embryo.map((m, i) => `${md.marks.embryo[i]}: ${m.msg}`),
  [...md.markInfo.fetus.map((m, i) => `${md.marks.fetus[i]}: ${m.msg}`), md.right.fetusPart],
  [md.right.kittenBorn, md.right.kittenLens],
  [...md.markInfo.growth.map((m, i) => `${md.marks.growth[i]}: ${m.msg}`), md.right.compareAll],
  [...md.markInfo.adult.map((m, i) => `${md.marks.adult[i]}: ${m.msg}.`), md.right.adultAll],
];

const corners = ([lo, hi]: Box): V3[] => [lo[0], hi[0]].flatMap((x) => [lo[1], hi[1]].flatMap((y) => [lo[2], hi[2]].map((z): V3 => [x, y, z])));
const media = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
/** a short screen (a phone held sideways, a 200 % zoom) and an upright one (a phone, the panel in a bottom sheet) */
const SHORT = '(max-height: 30rem)', UPRIGHT = '(max-aspect-ratio: 1/1)';
/** on such a screen, while a time bar shows, the view also takes in this much below its area (world units), so the
 *  embryo, the fetus or the growing pig stands above the bar (as experiment 5's plant above its card): the time bar,
 *  and ▶ TIẾP TỤC under it, lie over the bottom of the picture (Controls), which the framing does not leave free
 *  (only the top bar, the tray and the panel) */
const BAR_ROOM: Partial<Record<View, number>> = { inside: 0.5, table: 0.75 };
/** the room below an area (world units): on an upright screen the three piglets also stand higher, above the toast
 *  of each one's sentence and ▶ TIẾP TỤC (there the width binds, so it only moves them up) */
const roomBelow = (name: View, bar: boolean) =>
  name === 'compare' ? (media(UPRIGHT) ? 0.5 : 0) : bar && media(`${SHORT}, ${UPRIGHT}`) ? (BAR_ROOM[name] ?? 0) : 0;
/** a named view of the table or of the inside (bar: a time bar lies over the bottom of the picture) */
export function shotFraming(name: View, bar = false): Framing {
  const s = SHOTS[name], [lo, hi] = s.area, room = roomBelow(name, bar);
  return { shot: localShot(SPOT, s), area: localPoints(SPOT, corners([[lo[0], lo[1] - room, lo[2]], hi])), margin: 0.04 };
}
/** the round close-up of the magnifier: what it looks at, from where */
type LensShot = { dist: number; elev: number; side?: number; fov?: number; d: number };
const LENS_TABLE: Record<'pig' | 'cell' | 'kitten', LensShot> = {
  pig: { dist: 1.1, elev: 0.3, d: 0.18 }, cell: { dist: 0.55, elev: 0.8, d: 0.085 }, kitten: { dist: 0.8, elev: 0.3, d: 0.12 },
};
const LENS_INSIDE: LensShot = { dist: 1.15, elev: 0.05, fov: 24, d: 0.16 };
export function lensFraming(target: LensTarget, at: V3, phase: number): Framing {
  const l = target === 'male' || target === 'female' || target === 'mother' ? LENS_TABLE.pig
    : target === 'kitten' ? LENS_TABLE.kitten
    : phase === PH.cells ? LENS_TABLE.cell
    : { ...LENS_INSIDE, d: target === 'fetus' ? 0.3 : LENS_INSIDE.d };
  const d = l.d;
  return {
    shot: localShot(SPOT, { target: at, dist: l.dist, elev: l.elev, side: l.side, fov: l.fov }),
    area: localPoints(SPOT, corners([[at[0] - d, at[1] - d * 0.7, at[2] - d], [at[0] + d, at[1] + d * 0.7, at[2] + d]])),
    margin: 0.12,
  };
}

export class Exp8Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view3: Scene8 | null = null;
  /** for the browser tests (moments().drawn): the experiment time of the last picture drawn */
  private drawnAt = -1;
  private unwatch: (() => void) | null = null;
  /** what the camera shows (a named view; the magnifier's close-up goes over it) */
  view = $state<View>('start');
  /** the round close-up of the magnifier: what it looks at, where, its label */
  lens = $state<{ target: LensTarget; at: V3; label: string } | null>(null);
  /** where each time bar's picture is now (the slider follows it) */
  bar = $state<Record<BarName, number>>({ embryo: 0, fetus: 0, growth: 0, adult: 0 });
  /** the last mark each bar has shown (its sentences stay in the panel) */
  shown = $state<Record<BarName, number>>({ embryo: -1, fetus: -1, growth: -1, adult: -1 });
  /** the three piglets stand side by side */
  compareOn = $state(false);
  /** the eight stage cards are in the tray */
  sortOpen = $state(false);
  /** the results have come */
  done = $state(false);
  /** how many boxes of the diagram are lit */
  diagramShown = $state(0);
  /** the read-only review after the end: null closed, -1 the list, 0 … 8 a stage */
  review = $state<number | null>(null);
  /** the regions of the newborn under the magnifier have been named */
  regionsShown = $state(0);
  private usedCards = $state<string[]>([]);
  /** when things run that no move may interrupt (experiment time) */
  private spans: [number, number][] = [];
  /** markLocked has been said during this drag of a slider */
  private lockSaid = false;
  /** named moments of the run, for the browser tests */
  private marks: Record<string, number> = {};

  constructor() {
    super(8, TEXT);
  }

  // ------------------------------------------------------------------ what the interface reads
  get logic() {
    void this.rev;
    const s = this.s;
    return {
      ...s, tl: { embryo: [...s.tl.embryo], fetus: [...s.tl.fetus], growth: [...s.tl.growth], adult: [...s.tl.adult] },
      fetusParts: { ...s.fetusParts }, compared: [...s.compared], sorted: [...s.sorted],
    };
  }
  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return toSteps(this.s);
  }
  get tray(): TrayCard[] {
    void this.rev;
    if (this.sortOpen) {
      return CARD_ORDER.map((i) => ({ id: cardId(i), label: md.sort.cards[i], icon: ICONS[`card${i}`], used: this.usedCards.includes(cardId(i)) }));
    }
    return TOOLS.map((id) => ({ id, label: md.tools[id], icon: ICONS[id], used: this.usedCards.includes(id) }));
  }
  get busy() {
    const t = this.tl.now;
    return this.spans.some(([a, b]) => t >= a && t < b);
  }
  /** the phase is over and ▶ TIẾP TỤC (or the zygote's own button) may be pressed */
  get canGoOn() {
    void this.rev;
    return this.s.phase > PH.place && L.canAdvance(this.s);
  }
  get task(): string {
    void this.rev;
    const s = this.s;
    if (s.complete) return md.finish.line;
    if (this.canGoOn) return `${md.msg.phaseDone} ${fmt(T8.thenPress, s.phase === PH.zygote ? md.buttons.embryo : app.next)}`;
    return this.msg(L.promptKey(s)) ?? '';
  }
  get scene(): string {
    void this.rev;
    const s = this.s, low = (w: string) => w.toLocaleLowerCase('vi'), things: string[] = [];
    const ph = s.phase;
    if (ph <= PH.cells) {
      if (s.malePlaced) things.push(low(md.labels.male));
      if (s.femalePlaced) things.push(low(md.labels.female));
      if (ph === PH.cells) things.push(T8.dish);
    } else if (ph <= PH.fetus) {
      things.push(T8.inside);
      if (ph === PH.fertilize) things.push(s.fertilized ? T8.zygoteWord : `${low(md.labels.egg)}, ${T8.tenSperm}`);
      else if (ph === PH.zygote) things.push(T8.zygoteWord);
      else if (ph === PH.embryo) things.push(fmt(T8.atMark, low(md.labels.embryo), md.marks.embryo[Math.max(0, this.shown.embryo)]));
      else things.push(fmt(T8.atMark, T8.bubble, md.marks.fetus[Math.max(0, this.shown.fetus)]));
    } else if (ph <= PH.adult) {
      if (this.compareOn && ph === PH.growth) things.push(T8.piglets);
      else {
        // the growing pig with the mark its bar shows: "heo con (1 tháng)", then "heo trưởng thành (1 năm)"
        const b = barOf(ph), i = b ? this.shown[b] : -1;
        const young = ph === PH.kitten ? low(md.labels.kittenNew) : ph === PH.adult && i >= md.marks.adult.length - 1 ? low(md.steps[8]) : T8.young;
        things.push(low(app.motherLabel), b && i >= 0 ? fmt(T8.atMark, young, md.marks[b][i]) : young);
      }
    } else things.push(T8.cards);
    if (!things.length) return SHARED.scene.empty;
    const list = fmt(SHARED.scene.onTable, things.join(', '));
    if (this.lens) return `${list} ${md.tools.lens}: ${low(this.lens.label)}.`;
    return list;
  }
  override label(item: string) {
    if (swimmerOf(item) >= 0) return T8.swimmer;
    if (item === 'sperm') return T8.spermBtn;
    if (item === 'egg') return T8.eggBtn;
    const c = cardOf(item);
    if (c >= 0) return md.sort.cards[c];
    return (md.tools as Record<string, string>)[item] ?? super.label(item);
  }
  override infoTitle(id: string) {
    return `${app.infoTitle}: ${(md.tools as Record<string, string>)[id] ?? ''}`;
  }

  // ------------------------------------------------------------------ zones
  zonesFor(item: string): Zone[] {
    void this.rev;
    const s = this.s, ph = s.phase;
    if (cardOf(item) >= 0) return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: `slot${i}`, name: fmt(T8.slot, app.slotNumber, i + 1), box: slotBox(i), label: 'bottom' as const }));
    if (item === 'male' || item === 'female') {
      return ph === PH.place && !(item === 'male' ? s.malePlaced : s.femalePlaced) ? [{ id: 'table', name: app.zone, box: TABLE_BOX, label: 'bottom' }] : [];
    }
    if (item === 'sperm' || item === 'egg') {
      return [
        { id: 'maleArea', name: app.maleArea, box: MALE_AREA_BOX, label: 'bottom' },
        { id: 'femaleArea', name: app.femaleArea, box: FEMALE_AREA_BOX, label: 'bottom' },
      ];
    }
    if (swimmerOf(item) >= 0) return [{ id: 'egg', name: T8.nearEgg, box: NEAR_EGG_BOX, rank: 1 }];
    if (item !== 'lens') return [];
    const z: Zone[] = [];
    if (ph <= PH.cells) {
      if (s.malePlaced) z.push({ id: 'male', name: T8.maleAt, box: MALE_BOX });
      if (s.femalePlaced) z.push({ id: 'female', name: T8.femaleAt, box: FEMALE_BOX });
      if (ph === PH.cells) {
        z.push({ id: 'sperm', name: T8.spermAt, box: cellBox(s.spermPlaced ? SPERM_TO : SPERM_FROM), rank: 2, label: 'bottom' });
        z.push({ id: 'egg', name: T8.eggAt, box: cellBox(s.eggPlaced ? EGG_TO : EGG_FROM), rank: 2, label: 'bottom' });
      }
    } else if (ph === PH.fertilize) {
      z.push({ id: 'egg', name: T8.bigEgg, box: EGG_BOX, rank: 1 });
      if (!s.fertilized) z.push({ id: 'sperm', name: T8.spermAt, box: spermBox(1), rank: 2 });
    } else if (ph === PH.zygote) z.push({ id: 'zygote', name: T8.zygote, box: EGG_BOX });
    else if (ph === PH.embryo) z.push({ id: 'embryo', name: T8.embryo, box: EGG_BOX });
    else if (ph === PH.fetus) z.push({ id: 'fetus', name: T8.fetus, box: FETUS_BOX });
    else if (ph <= PH.adult && !(ph === PH.growth && this.compareOn)) {
      const p = pigletPose(this.tl, this.tl.now);
      if (p) z.push({ id: 'kitten', name: T8.piglet, box: pigletBox(p), rank: 1 });
      z.push({ id: 'mother', name: T8.mother, box: FEMALE_BOX });
    }
    return z;
  }

  /** what can be clicked on the 3D view: the two pigs (identify), the big egg, the zygote, the fetus's parts, the
   *  newborn piglet, the three piglets for comparing */
  hotspots(): Hotspot[] {
    void this.rev;
    const s = this.s, ph = s.phase;
    if (this.lens || this.review !== null) return [];
    if (ph === PH.identify) {
      return [
        { id: 'pig-left', name: T8.leftPig, box: MALE_BOX, activate: () => this.identify('male') },
        { id: 'pig-right', name: T8.rightPig, box: FEMALE_BOX, activate: () => this.identify('female') },
      ];
    }
    if (ph === PH.fertilize && !s.fertilized && !this.busy) return [{ id: 'egg', name: T8.bigEgg, box: EGG_BOX, activate: () => this.clickEgg() }];
    if (ph === PH.zygote && phaseAt(this.tl, this.tl.now) === PH.zygote) return [{ id: 'zygote', name: T8.zygote, box: EGG_BOX, activate: () => this.clickZygote() }];
    if (ph === PH.fetus && L.marksDone(s, 'fetus')) {
      const near = (p: V3, d = 0.03): Box => [[p[0] - d, p[1] - d, p[2] - d], [p[0] + d, p[1] + d, p[2] + d]];
      return FETUS_PARTS.map((p) => ({ id: `part-${p}`, name: md.parts[p], box: near(fetusPartAt(p), p === 'body' ? 0.05 : 0.028), activate: () => this.choosePart(p) }));
    }
    if (ph === PH.kitten) {
      const p = pigletPose(this.tl, this.tl.now);
      if (p) return [{ id: 'kitten', name: T8.piglet, box: pigletBox(p), activate: () => this.clickKitten(true) }];
    }
    if (ph === PH.growth && this.compareOn) {
      return [0, 1, 2].map((i) => ({ id: `cmp${i}`, name: md.labels.compare[i], box: pigletBox(cmpPose(i)), activate: () => this.compare(i) }));
    }
    return [];
  }

  // ------------------------------------------------------------------ the camera
  framing(): Framing {
    return this.lens ? lensFraming(this.lens.target, this.lens.at, this.s.phase) : shotFraming(this.view, !!barOf(this.s.phase));
  }
  /** for the browser tests: where the object of a phase with a time bar is on the screen (client pixels): the embryo,
   *  the fetus's four parts, the young pig's body and head */
  private objectAt(): { x: number; y: number }[] {
    const h = this.host, v = this.ready ? h?.view() : null, ph = this.s.phase, t = this.tl.now;
    if (!h || !v || !barOf(ph) || this.lens) return [];
    let pts: V3[] = [];
    if (ph === PH.embryo) pts = [EGG_AT];
    else if (ph === PH.fetus) pts = (['head', 'body', 'legs', 'tail'] as FetusPart[]).map((p) => fetusPartAt(p, barAt(this.tl, 'fetus', t).x));
    else {
      const pose = pigletPose(this.tl, t);
      if (pose) pts = [pigPoint(pose, 'body'), pigPoint(pose, 'head')];
    }
    const r = h.el.getBoundingClientRect();
    return projectLocal(v.THREE, v.cam, this.n, pts).filter((q) => q.front).map((q) => ({ x: r.left + q.u * r.width, y: r.top + q.v * r.height }));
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
  override pick(item: string) {
    // a pig on the table: a tap on its card shows its information (nothing to place any more)
    if ((item === 'male' || item === 'female') && this.ready && (item === 'male' ? this.s.malePlaced : this.s.femalePlaced)) {
      this.picked = null;
      this.openInfo(item);
      return;
    }
    // the sperm and the egg in the cells phase: a click names the cell (and picks it while it still has to go); a
    // screen reader hears both, in one announcement
    if ((item === 'sperm' || item === 'egg') && this.ready) {
      if (this.picked === item) return this.unpick();
      const said = this.observe(item);
      if (item === 'sperm' ? this.s.spermPlaced : this.s.eggPlaced) {
        this.picked = null;
        return;
      }
      super.pick(item);
      if (said) appState.announce(`${said} ${fmt(SHARED.pick.picked, this.label(item))}`);
      return;
    }
    // one of the ten sperm picked: they swim a moment, as after a click on the egg
    if (swimmerOf(item) >= 0 && this.ready && this.picked !== item && this.s.phase === PH.fertilize && !this.s.fertilized) this.event('stir', {}, { dur: 0 });
    super.pick(item);
  }
  openInfo(id: string) {
    this.play('page');
    this.dialog = { kind: 'info', id };
  }

  protected dropped(item: string, zone: string | null): DropResult {
    const c = cardOf(item);
    if (c >= 0) return this.sortCard(c, zone);
    if (this.busy) return { ok: false, msg: app.busy };
    if (item === 'male' || item === 'female') return this.placePig(item, zone);
    if (item === 'lens') return this.magnify(zone);
    if (item === 'sperm' || item === 'egg') return this.placeCell(item, zone);
    const w = swimmerOf(item);
    if (w >= 0) return this.fertilize(w, zone);
    return { ok: false, msg: null };
  }

  private placePig(who: 'male' | 'female', zone: string | null): DropResult {
    const d = L.decideCat(this.s, who, zone === 'table' ? 'table' : null) as { ok: boolean; msg?: string | null; action?: string };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const r = L.applyCat(this.s, d.action);
    this.useCard(who);
    const ev = this.event('place', { who }, { dur: DUR.place, cues: [{ at: 0.5, sfx: 'thud' }, { at: 0.72, sfx: 'grunt', gain: 0.8 }] });
    this.mark(who, ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: r.ready ? md.right.bothPlaced : who === 'male' ? md.right.male : md.right.female };
  }

  /** ▶ BẮT ĐẦU QUAN SÁT: both pigs are on the table; they are to be identified */
  start() {
    if (!L.canStart(this.s)) {
      this.play('wrong');
      return this.say(app.startLocked);
    }
    L.advance(this.s);
    this.event('set', { phase: this.s.phase }, { dur: 0 });
    this.play('click');
    this.say(md.msg.identifyTask);
    this.changed();
  }

  /** a click on a pig while identifying them (null: on the 3D view but on neither pig) */
  identify(target: 'male' | 'female' | null) {
    const d = L.decideIdentify(this.s, target) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (!d.msg) return;
      this.play('wrong');
      return this.say(this.msg(d.msg));
    }
    L.applyIdentify(this.s, target);
    this.event('identify', { who: target }, { dur: DUR.identify, cues: [{ at: 0, sfx: 'glint' }, { at: 0.1, sfx: 'grunt', gain: 0.7, pan: target === 'male' ? -0.4 : 0.4 }] });
    this.say(`${target === 'male' ? md.labels.male : md.labels.female}. ${target === 'male' ? md.right.maleId : md.right.femaleId}`);
    this.changed();
  }

  /** a click on the sperm or on the egg in the cells phase: it is named */
  observe(cell: Cell): string | null {
    const r = L.observeCell(this.s, cell) as { ok: boolean };
    if (!r.ok) return null;
    this.event('observe', { cell }, { dur: 0.6, sound: 'glint' });
    const text = `${md.labels[cell]}: ${md.cellInfo[cell]}. ${cell === 'sperm' ? md.right.spermInfo : md.right.eggInfo}`;
    this.say(text);
    this.changed();
    return text;
  }
  private placeCell(cell: Cell, zone: string | null): DropResult {
    const area = zone === 'maleArea' ? 'male' : zone === 'femaleArea' ? 'female' : null;
    const d = L.decideCell(this.s, cell, area) as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    // a drag straight from the dish names the cell too ("Đúng! Đây là tế bào sinh dục đực."): seen, as after a click,
    // so a mouse or a finger that never clicks it still ends the phase
    L.observeCell(this.s, cell);
    const r = L.applyCell(this.s, cell);
    const ev = this.event('cell', { cell }, { dur: DUR.cell, cues: [{ at: 0, sfx: 'swim', dur: DUR.cell - 0.2 }, { at: DUR.cell - 0.1, sfx: 'tick' }] });
    this.mark(cell, ev.t0 + ev.dur + 0.05);
    const msg = cell === 'sperm' ? md.right.spermPlaced : md.right.eggPlaced;
    return { ok: true, msg: r.done ? `${msg} ${md.msg.phaseDone}` : msg };
  }

  /** a sperm let go by the big egg: it swims in, the egg glows, they join (the zygote), the others fade */
  private fertilize(i: number, zone: string | null): DropResult {
    const d = L.decideFertilize(this.s, zone === 'egg') as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const f = this.event('fert', { i }, {
      dur: DUR.fert, cues: [{ at: 0, sfx: 'swim', dur: FERT.touch }, { at: FERT.touch, sfx: 'join' }, { at: FERT.join, sfx: 'glint' }],
    });
    this.span(f.t0, f.t0 + f.dur);
    this.at(f.t0 + FERT.caption, () => this.showCaption(md.labels.zygoteTitle, 2.6));
    this.at(f.t0 + f.dur, () => {
      L.applyFertilize(this.s);
      this.say(`${md.right.fertilized} ${md.msg.phaseDone}`);
      this.changed();
    });
    this.mark('fert', f.t0 + FERT.join);
    this.mark('fertDone', f.t0 + f.dur + 0.05);
    return { ok: true, msg: null };
  }
  /** a click on the big egg before the fertilization */
  clickEgg() {
    const r = L.clickEgg(this.s) as { msg: string | null };
    if (!r.msg) return;
    this.play('wrong');
    this.event('stir', {}, { dur: 0 });
    this.say(this.msg(r.msg));
  }
  /** a click on the zygote (after the magnifier) */
  clickZygote() {
    if (!this.s.zygoteObserved) {
      this.play('wrong');
      return this.say(md.msg.zygoteLensTask);
    }
    if (!L.applyZygoteClick(this.s)) return;
    this.event('zygote', {}, { dur: DUR.zygote, sound: 'glint' });
    this.say(`${T8.zygote}. ${md.right.zygote} ${md.msg.phaseDone}`);
    this.changed();
  }

  private magnify(zone: string | null): DropResult {
    const target = zone as LensTarget | null;
    const logical = target === 'mother' ? 'female' : target;
    const d = L.decideLens(this.s, logical) as { ok: boolean; msg?: string | null };
    if (!d.ok || !target) return { ok: false, msg: this.msg(d.msg) };
    const early = L.lensEarly(this.s, logical) as string | null;
    const r = L.applyLens(this.s, logical) as { credit: string | null };
    this.lens = { target, at: this.lensAt(target), label: LENS_LABEL[target] };
    this.play('lens');
    this.look();
    this.mark('lens', this.tl.now + MOVE.glide + 0.1);
    if (early) return { ok: true, msg: this.msg(early) };
    if (r.credit === 'zygote') return { ok: true, msg: `${md.right.zygote} ${app.zygoteClickTask}` };
    if (r.credit === 'kitten') {
      this.showRegions();
      return { ok: true, msg: md.right.kittenLens };
    }
    if (r.credit === 'fetus') return { ok: true, msg: `${md.right.fetusPart} ${app.lensOn}` };
    return { ok: true, msg: app.lensOn };
  }
  private lensAt(target: LensTarget): V3 {
    const s = this.s, ph = s.phase, cells = ph === PH.cells;
    switch (target) {
      case 'male': return pigPoint(malePose(), 'body');
      case 'female': case 'mother': return pigPoint(motherPose(), 'body');
      case 'sperm': return cells ? (s.spermPlaced ? SPERM_TO : SPERM_FROM) : ringAt(1).p;
      case 'egg': return cells ? (s.eggPlaced ? EGG_TO : EGG_FROM) : EGG_AT;
      case 'kitten': { const p = pigletPose(this.tl, this.tl.now); return p ? pigPoint(p, 'head') : EGG_AT; }
      default: return EGG_AT;
    }
  }
  /** the newborn under the magnifier: its eyes, ears, legs and body light up one after another with their names */
  private showRegions() {
    const ev = this.event('regions', {}, { dur: DUR.region * 4, delay: MOVE.glide, cues: [0, 1, 2, 3].map((i) => ({ at: i * DUR.region, sfx: 'glint', gain: 0.7 })) });
    [0, 1, 2, 3].forEach((i) => this.at(ev.t0 + i * DUR.region, () => (this.regionsShown = i + 1)));
    this.mark('regions', ev.t0 + ev.dur + 0.05);
  }

  // ------------------------------------------------------------------ the phases
  /** ▶ TIẾP TỤC (▶ THEO DÕI HỢP TỬ PHÁT TRIỂN after the zygote): on to the next phase */
  next() {
    if (this.s.phase === PH.place) return this.start();
    if (this.busy) return this.say(app.busy);
    if (!L.advance(this.s)) return;
    const ph = this.s.phase;
    this.lens = null;
    this.play('click');
    if (ph === PH.kitten) {
      this.birth();
      return this.changed();
    }
    const set = this.event('set', { phase: ph }, { dur: ph === PH.fertilize ? DUR.enter : DUR.set, sound: ph === PH.fertilize ? undefined : 'page', cues: ph === PH.fertilize ? [{ at: 0, sfx: 'swim', dur: DUR.enter }] : [] });
    this.mark(`phase${ph}`, set.t0 + Math.max(set.dur, MOVE.glide) + 0.1);
    this.go(viewOf(ph));
    if (ph === PH.cells) this.say(md.right.intro);
    // inside the mother: the phase's task (the last message would still be the phase before's)
    if (ph === PH.fertilize || ph === PH.zygote) this.say(this.msg(L.promptKey(this.s)));
    if (ph === PH.sort) {
      this.sortOpen = true;
      this.say(md.msg.sortTask);
    }
    const b = barOf(ph);
    if (b) this.intro(b);
    this.changed();
  }

  /** the birth: the camera pulls back, the picture fades out and back in on the table with the sow and her piglet */
  private birth() {
    const f = this.event('fade', {}, { dur: DUR.birth, cues: [{ at: 0, sfx: 'swell', dur: 1.6 }, { at: BIRTH.in + 0.3, sfx: 'squeak' }] });
    this.event('set', { phase: PH.kitten }, { delay: BIRTH.cut });
    this.span(f.t0, f.t0 + f.dur);
    this.view = 'far';
    this.host?.go(shotFraming('far'), 'craneOut');
    this.at(f.t0 + BIRTH.cut, () => {
      this.view = 'table';
      this.host?.go(this.framing(), 'cut');
      this.changed();
    });
    this.at(f.t0 + f.dur, () => {
      this.say(md.right.kittenBorn);
      this.changed();
    });
    this.mark('born', f.t0 + f.dur + 0.05);
  }

  // ------------------------------------------------------------------ the time bars
  /** the first mark plays by itself when its phase begins */
  private intro(name: BarName) {
    const cues = name === 'fetus' ? [{ at: 0.8, sfx: 'beat' }] : name === 'embryo' ? [{ at: 0.6, sfx: 'divide', gain: 0.6 }] : [{ at: 0.5, sfx: 'grunt', gain: 0.6 }];
    const e = this.event<BarEv>('bar', { tl: name, from: 0, to: 0, intro: true }, { dur: DUR.intro, delay: MOVE.glide, cues });
    this.span(e.t0, e.t0 + e.dur);
    this.at(e.t0 + e.dur, () => this.reached(name, 0, e.id));
    this.mark(`${name}0`, e.t0 + e.dur + 0.05);
  }
  /** the picture has come to mark i: it is seen, and its sentences show (unless the bar was moved again since) */
  private reached(name: BarName, i: number, id: number) {
    const last = this.lastBar(name);
    if (!last || last.id !== id) return;
    const d = L.decideMark(this.s, name, i) as { ok: boolean; again?: boolean };
    if (!d.ok) return;
    const r = L.applyMark(this.s, name, i) as { done: boolean };
    this.shown = { ...this.shown, [name]: i };
    const info = md.markInfo[name][i];
    let said = name === 'adult' ? `${md.marks.adult[i]}: ${info.msg}.` : info.msg;
    if (r.done && !d.again) {
      if (name === 'embryo') said += ` ${md.msg.embryoLensTask}`;
      if (name === 'fetus') said += ` ${app.fetusPartsTask}`;
      if (name === 'adult') said += ` ${md.right.adultAll}`;
      if (name === 'growth') this.showCompare();
    }
    this.say(said);
    this.changed();
  }
  private lastBar(name: BarName) {
    for (let i = this.tl.events.length - 1; i >= 0; i--) {
      const e = this.tl.events[i];
      if (e.type === 'bar' && e.data.tl === name) return e;
    }
    return undefined;
  }
  /** a mark of a time bar clicked (or a slider let go near it): the picture goes there */
  gotoMark(name: BarName, i: number) {
    if (this.s.phase !== BARS[name]) return;
    const d = L.decideMark(this.s, name, i) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (!d.msg) return;
      this.play('wrong');
      return this.say(this.msg(d.msg));
    }
    if (this.busy) return this.say(app.busy);
    const x = barAt(this.tl, name, this.tl.now).x, dur = stepDur(i - x);
    const sfx = name === 'embryo' ? 'divide' : name === 'fetus' ? 'beat' : 'grunt';
    const e = this.event<BarEv>('bar', { tl: name, from: x, to: i }, { dur, cues: [{ at: dur * 0.6, sfx, gain: 0.7 }] });
    this.at(e.t0 + e.dur, () => this.reached(name, i, e.id));
    this.mark(`${name}${i}`, e.t0 + e.dur + 0.05);
    this.changed();
  }
  /** the slider dragged: the picture follows at once, but not past the last open mark */
  scrub(name: BarName, v: number) {
    if (this.s.phase !== BARS[name] || this.busy) return;
    const max = L.maxOpenMark(this.s, name) as number;
    if (v > max + 1e-6) {
      v = max;
      if (!this.lockSaid) {
        this.lockSaid = true;
        this.play('wrong');
        this.say(md.msg.markLocked);
      }
    }
    this.event<BarEv>('bar', { tl: name, from: v, to: v }, { dur: 0 });
    this.bar = { ...this.bar, [name]: v };
  }
  /** the slider let go: the picture goes to the nearest open mark */
  release(name: BarName, v: number) {
    this.lockSaid = false;
    if (this.s.phase !== BARS[name]) return;
    const max = L.maxOpenMark(this.s, name) as number;
    this.gotoMark(name, Math.max(0, Math.min(max, Math.round(v))));
  }

  // ------------------------------------------------------------------ the fetus, the piglet, the comparing
  /** a click on a part of the fetus */
  choosePart(part: FetusPart) {
    const d = L.decidePart(this.s, part) as { ok: boolean };
    if (!d.ok) return;
    const before = L.partsDone(this.s) as boolean;
    const r = L.applyPart(this.s, part) as { done: boolean };
    this.event('part', { part }, { dur: DUR.part, sound: 'glint' });
    const name = md.parts[part][0].toLocaleUpperCase('vi') + md.parts[part].slice(1);
    this.say(r.done && !before ? `${name}. ${md.right.fetusPart} ${this.s.fetusObserved ? '' : app.fetusLensTask}`.trim() : `${name}.`);
    this.changed();
  }
  /** a click on the newborn piglet (hit) or beside it */
  clickKitten(hit: boolean) {
    const d = L.decideKitten(this.s, hit) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (!d.msg) return;
      this.play('wrong');
      return this.say(this.msg(d.msg));
    }
    L.applyKitten(this.s);
    this.event('kitten', {}, { dur: DUR.kitten, sound: 'squeak' });
    this.say(`${md.labels.kittenNew}: ${md.newborn.join(', ')}. ${md.msg.kittenLensTask}`);
    this.changed();
  }
  /** after the last mark of the growth bar and a pause: three piglets side by side */
  private showCompare() {
    const ev = this.event('compareOn', {}, { dur: DUR.compareOn, delay: 1.2, sound: 'page' });
    this.span(this.tl.now, ev.t0 + ev.dur);
    this.at(ev.t0, () => {
      this.compareOn = true;
      this.go('compare');
      this.changed();
    });
    this.at(ev.t0 + ev.dur, () => {
      this.say(app.compareTask);
      this.changed();
    });
    this.mark('compare', ev.t0 + ev.dur + MOVE.glide + 0.1);
  }
  /** a click on one of the three piglets: it grows a little, gets its size frame and its sentence */
  compare(i: number) {
    if (!L.canCompare(this.s) || !this.compareOn) return;
    if (this.busy) return this.say(app.busy);
    const again = this.s.compared[i];
    const r = L.applyCompare(this.s, i) as { done: boolean };
    this.event('compare', { i }, { dur: DUR.compare, sound: 'glint' });
    const info = i === 2 ? md.right.compareInfo : app.compareInfo[i];
    this.say(r.done && !again ? `${info} ${md.right.compareAll}` : info);
    this.changed();
  }

  // ------------------------------------------------------------------ the sorting and the end
  private sortCard(card: number, zone: string | null): DropResult {
    const d = L.decideSort(this.s, card, slotOf(zone)) as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const r = L.applySort(this.s, card) as { done: boolean };
    this.useCard(cardId(card));
    this.event('sort', { card }, { dur: DUR.sort, cues: [{ at: DUR.sort * 0.85, sfx: 'card' }] });
    if (!r.done) return { ok: true, msg: null };
    this.finish();
    return { ok: true, msg: md.sort.right };
  }
  private finish() {
    const ev = this.event('finish', {}, {
      dur: DUR.finish, delay: DUR.sort, cues: [{ at: 0, sfx: 'finish' }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ at: 0.3 + i * DUR.arrow, sfx: 'tick', gain: 0.8 }))],
    });
    this.at(ev.t0 + ev.dur, () => {
      this.done = true;
      appState.announce(`${md.finish.title} ${md.finish.line}`);
      this.changed();
    });
    md.steps.forEach((_, i) => this.at(ev.t0 + ev.dur + 0.3 + i * 0.35, () => (this.diagramShown = i + 1)));
    this.mark('finish', ev.t0 + 0.6);
    this.mark('results', ev.t0 + ev.dur + 0.05);
    this.mark('diagram', ev.t0 + ev.dur + 0.3 + md.steps.length * 0.35 + 0.05);
  }
  /** XEM LẠI THÍ NGHIỆM: a read-only list of the stages (nothing in the experiment changes) */
  openReview(stage: number | null = -1) {
    if (!this.done) return;
    this.review = stage;
    this.play('page');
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
    this.view3 = new Scene8(ctx.kits);
    return this.view3.group;
  }
  protected update3D(t: number) {
    this.view3?.show(t, this.tl);
  }
  /** the sperm swim a moment after the dish or the egg comes into sight and after a click (the stage draws on) */
  protected override ambient(t: number) {
    return swimming(this.tl, t);
  }
  protected restart() {
    this.s = L.initialState();
    this.view = 'start';
    this.lens = null;
    this.bar = { embryo: 0, fetus: 0, growth: 0, adult: 0 };
    this.shown = { embryo: -1, fetus: -1, growth: -1, adult: -1 };
    this.compareOn = false;
    this.sortOpen = false;
    this.done = false;
    this.diagramShown = 0;
    this.review = null;
    this.regionsShown = 0;
    this.usedCards = [];
    this.spans = [];
    this.lockSaid = false;
    this.marks = {};
  }
  protected extraState() {
    return {
      logic: JSON.parse(JSON.stringify(this.s)), view: this.view, lens: this.lens?.target ?? null, bar: { ...this.bar }, shown: { ...this.shown },
      compareOn: this.compareOn, sortOpen: this.sortOpen, done: this.done, diagram: this.diagramShown, review: this.review,
      regions: this.regionsShown, used: [...this.usedCards], spans: this.spans.length, busy: this.busy, objectAt: this.objectAt(),
    };
  }
  override attach(host: StageHost) {
    super.attach(host);
    this.unwatch?.();
    this.unwatch = host.watch(() => {
      this.drawnAt = this.tl.at(host.now());
      // the slider follows the picture of its bar
      const b = barOf(this.s.phase);
      if (b) {
        const x = barAt(this.tl, b, this.drawnAt).x;
        if (Math.abs(x - this.bar[b]) > 1e-4) this.bar = { ...this.bar, [b]: x };
      }
    });
  }
  override destroy() {
    this.unwatch?.();
    this.unwatch = null;
    super.destroy();
  }
  /** for the browser tests: the named moments of the run, and drawn: the time of the last picture */
  override moments() {
    return { ...this.marks, drawn: this.drawnAt };
  }
}
