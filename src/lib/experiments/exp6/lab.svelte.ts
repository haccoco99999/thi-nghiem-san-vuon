// Experiment 6 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp6.js) decides every drop; this file
// turns its answers into events on the experiment clock (scene.ts draws them), messages and the side panel's state.
// Index 0..3 is both a pot and its sample: 0 mung bean seed, 1 sweet potato root, 2 potato, 3 kalanchoe leaf.
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext } from '$lib/core/stage-host';
import { app as appState } from '$lib/core/app.svelte';
import { fill } from '$lib/core/messages';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp6';
import * as L from '$lib/logic/exp6.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import { AT, DUR, GROW_RUN, POT_X, RUN, Scene6, placeBox, plantAt, plantBox, potBox, soilAt } from './scene';
import { SOUNDS } from './sounds';
import { ICONS } from './icons';
import { T6 } from './texts';

const md = TEXT.md, app = TEXT.app;
const Y = TABLE_Y;
const N = 4;
const IDX = [0, 1, 2, 3] as const;
export type Lapse = 'idle' | 'run1' | 'at14' | 'run2' | 'done';
export type Item = { kind: 'pot' | 'sample' | 'card'; i: number } | { kind: 'can'; i?: undefined } | { kind: 'lens'; i?: undefined };
/** the stages of the growing up, in order (md.stages) */
export const STAGES = ['young', 'growing', 'mature'] as const;

/** a tray item's id → what it is: pot0..3, sample0..3, card0..3 (HẠT, RỄ, THÂN, LÁ), can, lens */
export function itemOf(id: string): Item | null {
  if (id === 'can') return { kind: 'can' };
  if (id === 'lens') return { kind: 'lens' };
  const m = /^(pot|sample|card)([0-3])$/.exec(id);
  return m ? { kind: m[1] as 'pot' | 'sample' | 'card', i: +m[2] } : null;
}
/** a zone's id → the index the logic calls its target: place0..3 (a pot's labelled place), in0..3 (a pot on the
 *  table), plant0..3 (a pot's plant); anything else (the bench, no zone) is null */
export function targetOf(zone: string | null, kind: 'place' | 'in' | 'plant'): number | null {
  const m = zone ? new RegExp(`^${kind}([0-3])$`).exec(zone) : null;
  return m ? +m[1] : null;
}
/** the logic's progress (stepStates) as the progress bar's states */
export const toSteps = (s: ReturnType<typeof L.initialState>): StepState[] => L.stepStates(s) as StepState[];
/** the sentence when the cards are all on their plants: the four ways, or all of the pots used */
export const classAllText = (used: number) => (used === N ? md.right.classAll : app.classAllSome);
/** the back button of the close-up of a pot: QUAY LẠI QUAN SÁT 4 CHẬU, or CÁC CHẬU when fewer are used */
export const backText = (used: number) => (used === N ? md.back : app.backSome);
/** the visible name of a place, a pot or its plant over the 3D view: the pot's number, as printed big on its paper
 *  pad (the full name is the zone's accessible name). "Chậu 1" was too wide: at 844x390 with the text-spacing
 *  override, four of them in a row under the picked card's banner covered each other and the side panel */
const short = (i: number) => String(i + 1);

/** the table top, as a drop zone (the spot's own frame) */
const BENCH: Box = [[-1.3, Y - 0.02, -0.75], [1.3, Y + 0.55, 0.75]];
/** a box of the spot's frame from x0..x1, z0..z1, from the table up to h */
const area = (x0: number, x1: number, z0: number, z1: number, h: number): V3[] =>
  localPoints(6, [x0, x1].flatMap((x) => [z0, z1].flatMap((z): V3[] => [[x, Y, z], [x, Y + h, z]])));
/** the four places and their pots, from the front and a little above */
const tableFraming = (): Framing => ({ shot: localShot(6, { target: [-0.04, Y + 0.15, 0.08], dist: 3.3, elev: 0.55 }), area: area(-1.14, 1.14, -0.2, 0.38, 0.35), margin: 0.04 });
/** the days and the growing up: the pots and their plants, lower and closer */
const runFraming = (): Framing => ({ shot: localShot(6, { target: [0, Y + 0.22, 0.04], dist: 3.0, elev: 0.45 }), area: area(-1.1, 1.1, -0.18, 0.3, 0.55), margin: 0.04 });
/** the end: the grown plants and the flags over them */
const resultsFraming = (): Framing => ({ shot: localShot(6, { target: [0.1, Y + 0.38, 0], dist: 3.4, elev: 0.35 }), area: area(-1.1, 1.3, -0.18, 0.3, 0.82), margin: 0.04 });
/** a pot clicked: the camera comes close to it and its plant */
const zoomFraming = (i: number): Framing => {
  const x = POT_X[i];
  return { shot: localShot(6, { target: plantAt(i), dist: 1.25, elev: 0.4 }), area: area(x - 0.2, x + 0.2, -0.16, 0.18, 0.52), margin: 0.06 };
};
/** the magnifier on a pot: close over its soil */
const magFraming = (i: number): Framing => {
  const p = soilAt(i), d = 0.1;
  return { shot: localShot(6, { target: p, dist: 0.62, elev: 0.85 }), area: localPoints(6, [[p[0] - d, p[1] - 0.03, p[2] - d], [p[0] + d, p[1] + 0.06, p[2] + d]]), margin: 0.1 };
};
/** where each pot's sounds sit, left to right */
const PAN = POT_X.map((x) => x * 0.45);

/** the days going by: a page at each day of md.days, soft ticks between, and the pots that grow opening up */
const TICK = 0.25;
function dayCues(active: boolean[]): Cue[] {
  const out: Cue[] = [];
  const days = md.days.length - 1;
  for (let i = 0; i < Math.round((days * DUR.day) / TICK); i++) out.push({ at: i * TICK, sfx: (i * TICK) % DUR.day === 0 ? 'page' : 'tick', gain: 0.8 });
  out.push({ at: days * DUR.day, sfx: 'page' });
  for (let d = 1; d <= days; d++) IDX.forEach((i, k) => active[i] && out.push({ at: d * DUR.day + 0.05 + 0.07 * k, sfx: 'sprout', pan: PAN[i], gain: 0.8 }));
  return out;
}
/** the growing up: a slow swell, a page and the plants opening at each stage */
function growCues(active: boolean[]): Cue[] {
  const out: Cue[] = [{ at: 0, sfx: 'grow', dur: GROW_RUN }];
  STAGES.forEach((_, s) => {
    out.push({ at: s * DUR.stage, sfx: 'page' });
    if (s > 0) IDX.forEach((i, k) => active[i] && out.push({ at: s * DUR.stage + 0.05 + 0.07 * k, sfx: 'sprout', pan: PAN[i], gain: 0.9 }));
  });
  return out;
}

export class Exp6Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view: Scene6 | null = null;
  /** the cards whose job is done (their animation has ended): they show a ✓ */
  private usedCards = $state<string[]>([]);
  /** when each pot lands and each sample is in (experiment time): what goes in a pot waits for them */
  private potEnd = [0, 0, 0, 0];
  private sampleEnd = [0, 0, 0, 0];
  /** when the can's last visit ends: the next one waits for it */
  private toolEnd = 0;
  /** what the camera looks at: the table, the pots while they grow, the grown plants with their flags */
  private shot = $state<'table' | 'run' | 'results'>('table');
  /** the magnifier's round close-up of a pot, and its label (md.lens) */
  mag = $state<{ pot: number; label: string } | null>(null);
  /** the pot the camera came close to (a growing pot clicked), or null */
  zoomed = $state<number | null>(null);

  constructor() {
    super(6, TEXT);
  }

  // ------------------------------------------------------------------ what the interface reads
  /** the logic state as plain data (a copy, so nothing outside can change it) */
  get logic() {
    void this.rev;
    return JSON.parse(JSON.stringify(this.s)) as ReturnType<typeof L.initialState>;
  }
  get started() {
    void this.rev;
    return this.s.started;
  }
  get lapse(): Lapse {
    void this.rev;
    return this.s.lapse as Lapse;
  }
  get canStart() {
    void this.rev;
    return L.canStart(this.s);
  }
  get canGrow() {
    void this.rev;
    return L.canGrow(this.s);
  }
  get complete() {
    void this.rev;
    return this.s.complete;
  }
  /** NGÀY 14 has come: the plantlets have formed (the cards HẠT, RỄ, THÂN, LÁ take the tray's place) */
  get formed() {
    void this.rev;
    return L.plantletsFormed(this.s);
  }
  /** the pots that grow (they were ready when BẮT ĐẦU QUAN SÁT was pressed), as indices */
  get used(): number[] {
    void this.rev;
    return L.cards(this.s) as number[];
  }
  /** the days of md.days on the time card: 'done' | 'active' | 'todo' */
  get days(): ('done' | 'active' | 'todo')[] {
    void this.rev;
    return L.dayStates(this.s) as ('done' | 'active' | 'todo')[];
  }
  /** the stage of the growing up the picture has reached (-1: not yet): 0 CÂY CON, 1 CÂY LỚN DẦN, 2 CÂY TRƯỞNG THÀNH */
  stage = $state(-1);

  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return toSteps(this.s);
  }
  get tray(): TrayCard[] {
    void this.rev;
    const s = this.s;
    // from NGÀY 14 the tray holds the cards HẠT, RỄ, THÂN, LÁ of the pots used
    if (L.plantletsFormed(s)) return this.used.map((i) => ({ id: 'card' + i, label: md.classify.cards[i], icon: ICONS['card' + i], used: s.classified[i] }));
    const card = (id: string, label: string): TrayCard => ({ id, label, icon: ICONS[id], used: this.usedCards.includes(id) });
    return [
      ...IDX.map((i) => card('pot' + i, md.pots[i])),
      ...IDX.map((i) => card('sample' + i, md.samples[i])),
      card('can', md.tools.can),
      card('lens', md.tools.lens),
    ];
  }
  get task(): string {
    void this.rev;
    const s = this.s;
    if (s.complete) return md.result.sentence;
    const key = L.promptKey(s);
    if (key) return this.msg(key) ?? '';
    return app.tapPot;
  }
  /** what the picture shows, for screen readers: an open close-up first (what its chip names), the days or the stage
   *  while they run, then each pot on the table with its sample and its water; from NGÀY 14 on, each pot used with
   *  the plant it has grown (the stage reached), the card put in it and, at the end, the paper tag over it */
  get scene(): string {
    void this.rev;
    const s = this.s, low = (w: string) => w.toLocaleLowerCase('vi');
    const formed = L.plantletsFormed(s);
    // the plants of the pots used: CÂY CON at NGÀY 14, then the stage the growing up has reached
    const plant = low(md.stages[STAGES[Math.max(0, this.stage)]]);
    const things: string[] = [];
    for (const i of IDX) {
      if (!s.pots[i]) continue;
      if (formed && s.active[i]) {
        const has = [plant];
        if (s.classified[i]) has.push(fmt(T6.cardIn, md.classify.cards[i]));
        if (s.complete) has.push(fmt(T6.tagOver, md.compare[i]));
        things.push(fmt(T6.withSample, md.pots[i], has.join(', ')));
        continue;
      }
      let t: string = md.pots[i];
      if (s.samples[i]) t = fmt(T6.withSample, t, low(md.samples[i]));
      if (s.watered[i]) t += `, ${T6.watered}`;
      things.push(t);
    }
    const out = [things.length ? fmt(SHARED.scene.onTable, things.join('; ')) : SHARED.scene.empty];
    if (this.long && this.caption) out.unshift(fmt(SHARED.scene.fastForward, this.caption));
    if (this.mag) out.unshift(`${md.tools.lens}: ${low(this.mag.label)}.`);
    else if (this.zoomed !== null) out.unshift(`${fmt(T6.zoomPot, md.zoom[this.zoomed])}.`);
    return out.join(' ');
  }

  /** any item's name, also of a card no longer in the tray (one picked or dragged as the tray changed) */
  override label(item: string) {
    const it = itemOf(item);
    if (!it) return item;
    if (it.kind === 'pot') return md.pots[it.i];
    if (it.kind === 'sample') return md.samples[it.i];
    if (it.kind === 'card') return md.classify.cards[it.i];
    return md.tools[it.kind];
  }

  // ------------------------------------------------------------------ zones and hotspots
  zonesFor(item: string): Zone[] {
    void this.rev;
    const s = this.s, it = itemOf(item);
    const zones: Zone[] = [{ id: 'bench', name: SHARED.zones.bench, box: BENCH, label: 'bottom' }];
    if (!it) return zones;
    // each place shows its pot's number only: its name starts with that number (WCAG 2.5.3)
    const named = (i: number, name: string) => ({ name: fmt(T6.zoneName, short(i), name), short: short(i) });
    if (it.kind === 'pot') {
      for (const i of IDX) if (!s.pots[i]) zones.push({ id: 'place' + i, ...named(i, md.places[i]), box: placeBox(i), rank: 1 });
    } else if (it.kind === 'card') {
      for (const i of this.used) zones.push({ id: 'plant' + i, ...named(i, fmt(T6.plantIn, md.pots[i])), box: plantBox(i), rank: 1 });
    } else {
      for (const i of IDX) if (s.pots[i]) zones.push({ id: 'in' + i, ...named(i, md.pots[i]), box: potBox(i), rank: 1 });
    }
    return zones;
  }
  /** once the pots grow, a click on one brings the camera close to it */
  hotspots(): Hotspot[] {
    void this.rev;
    if (!this.s.started || this.zoomed !== null || this.mag) return [];
    return this.used.map((i) => ({ id: 'zoom' + i, name: fmt(T6.zoomPot, md.pots[i]), box: plantBox(i), activate: () => this.zoom(i) }));
  }

  // ------------------------------------------------------------------ the camera
  framing(): Framing {
    if (this.mag) return magFraming(this.mag.pot);
    if (this.zoomed !== null) return zoomFraming(this.zoomed);
    return this.shot === 'results' ? resultsFraming() : this.shot === 'run' ? runFraming() : tableFraming();
  }
  private look(shot?: 'table' | 'run' | 'results') {
    if (shot) this.shot = shot;
    this.host?.go(this.framing(), 'glide');
  }
  /** a growing pot clicked: the camera comes close to it (md.zoom names it) */
  zoom(i: number) {
    if (!this.s.active[i]) return;
    this.mag = null;
    this.zoomed = i;
    this.play('click');
    appState.announce(md.zoom[i]);
    this.look();
    this.changed();
  }
  /** QUAY LẠI QUAN SÁT 4 CHẬU: back to all the pots */
  back() {
    if (this.zoomed === null) return;
    this.zoomed = null;
    this.play('click');
    this.look();
    this.changed();
  }
  /** the round close-up goes away (a click on it) */
  closeMag() {
    if (!this.mag) return;
    this.mag = null;
    this.play('click');
    this.look();
    this.changed();
  }
  /** the close-ups end without a sound (something else happens on the table) */
  private wideAgain() {
    if (!this.mag && this.zoomed === null) return;
    this.mag = null;
    this.zoomed = null;
    this.look();
  }

  // ------------------------------------------------------------------ the moves
  protected dropped(item: string, zone: string | null): DropResult {
    const it = itemOf(item);
    if (!it) return { ok: false };
    if (it.kind === 'pot') return this.dropPot(it.i, targetOf(zone, 'place'));
    if (it.kind === 'sample') return this.dropSample(it.i, targetOf(zone, 'in'));
    if (it.kind === 'can') return this.dropCan(targetOf(zone, 'in'));
    if (it.kind === 'lens') return this.dropLens(targetOf(zone, 'in'));
    return this.dropCard(it.i, targetOf(zone, 'plant'));
  }
  private dropPot(i: number, target: number | null): DropResult {
    const d = L.decidePot(this.s, i, target) as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    L.applyPot(this.s, i);
    this.wideAgain();
    const cues: Cue[] = [{ at: AT.land * DUR.pot, sfx: 'claypot', pan: PAN[i] }, { at: DUR.pot, sfx: 'claypot', pan: PAN[i], gain: 0.25 }];
    const ev = this.event('pot' + i, { i }, { dur: DUR.pot, cues, done: () => this.markUsed('pot' + i) });
    this.potEnd[i] = ev.t0 + ev.dur;
    return { ok: true, msg: md.right.pot };
  }
  private dropSample(i: number, target: number | null): DropResult {
    const d = L.decideSample(this.s, i, target) as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const r = L.applySample(this.s, i);
    this.wideAgain();
    const delay = Math.max(0, this.potEnd[i] - this.tl.now);
    const ev = this.event('sample' + i, { i }, { dur: DUR.sample, delay, cues: [{ at: AT.land * DUR.sample, sfx: 'plop', pan: PAN[i] }], done: () => this.markUsed('sample' + i) });
    this.sampleEnd[i] = ev.t0 + ev.dur;
    return { ok: true, msg: this.msg(r.msg) };
  }
  private dropCan(target: number | null): DropResult {
    const d = L.decideWater(this.s, target) as { ok: boolean; msg?: string | null; pot?: number };
    if (!d.ok || d.pot === undefined) return { ok: false, msg: this.msg(d.msg) };
    const i = d.pot;
    L.applyWater(this.s, i);
    this.wideAgain();
    // the can's visits come one after another, each after its pot's sample is in
    const delay = Math.max(0, this.toolEnd - this.tl.now, this.sampleEnd[i] - this.tl.now);
    const cues: Cue[] = [{ at: AT.pour[0] * DUR.water, sfx: 'pour', dur: (AT.pour[1] - AT.pour[0]) * DUR.water, pan: PAN[i] }];
    const ev = this.event('water', { i }, { dur: DUR.water, delay, cues });
    this.toolEnd = ev.t0 + ev.dur;
    return { ok: true, msg: fill(md.right.water, { pot: i + 1 }) };
  }
  private dropLens(target: number | null): DropResult {
    const d = L.decideLens(this.s, target) as { ok: boolean; msg?: string | null; pot?: number };
    if (!d.ok || d.pot === undefined) return { ok: false, msg: this.msg(d.msg) };
    this.zoomed = null;
    this.mag = { pot: d.pot, label: md.lens[d.pot] };
    this.play('lens');
    this.look();
    return { ok: true, msg: app.lensOn };
  }
  private dropCard(i: number, target: number | null): DropResult {
    const d = L.decideClass(this.s, i, target) as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const r = L.applyClass(this.s, i);
    this.event('card' + i, { i }, { dur: DUR.card, cues: [{ at: AT.land * DUR.card, sfx: 'card', pan: PAN[i] }] });
    return { ok: true, msg: r.done ? `${md.right.classOne} ${classAllText(this.used.length)}` : md.right.classOne };
  }
  private markUsed(item: string) {
    if (!this.usedCards.includes(item)) this.usedCards = [...this.usedCards, item];
  }

  // ------------------------------------------------------------------ the runs
  /** ▶ BẮT ĐẦU QUAN SÁT: the pots that are ready grow through NGÀY 0, 2, 4, 7, 14 (a long sequence: it can be paused) */
  start() {
    if (!L.canStart(this.s)) {
      this.play('wrong');
      if (!this.s.started) this.say(T6.startLocked);
      return;
    }
    this.play('click');
    // the last message of the setting up would stay beside the days
    this.message = '';
    L.start(this.s);
    const active = [...this.s.active] as boolean[];
    this.mag = null;
    this.zoomed = null;
    this.long = true;
    const delay = Math.max(0, this.tl.end - this.tl.now);
    const run = this.event('days', { active }, { dur: RUN, delay, cues: dayCues(active) });
    this.at(run.t0, () => this.look('run'));
    md.days.forEach((text, d) =>
      this.at(run.t0 + d * DUR.day, () => {
        L.arrive(this.s, L.DAYS[d]);
        // NGÀY 14: the tray's cards change; one picked before has nothing to do any more, and the magnifier's
        // close-up (its card gone from the tray) is put away (Controls.svelte hands on the focus that was on them)
        if (this.picked && !this.tray.some((c) => c.id === this.picked)) this.unpick();
        if (this.mag && L.plantletsFormed(this.s)) {
          this.mag = null;
          this.look();
        }
        this.showCaption(text);
        this.changed();
      }),
    );
    // the bean has germinated by NGÀY 2 (said a moment after the day, so both are heard)
    if (active[0]) this.at(run.t0 + DUR.day + 0.7, () => this.say(md.right.germ));
    this.at(run.t0 + run.dur, () => {
      this.long = false;
      this.showCaption(md.plantlets, 4);
      this.changed();
    });
    // the sentences of the plantlets: a toast (and heard); the panel's card CÂY CON ĐÃ HÌNH THÀNH keeps them, so they
    // are not kept as its last message too (and the message of the days, md.right.germ, is over)
    this.at(run.t0 + run.dur + 0.7, () => {
      this.message = '';
      this.toast(this.used.map((i) => md.right.made[i]).join(' '));
    });
    this.changed();
  }
  /** TIẾP TỤC TUA NHANH: the plantlets grow up through CÂY CON, CÂY LỚN DẦN, CÂY TRƯỞNG THÀNH; then the results */
  keepGoing() {
    if (!L.canGrow(this.s)) {
      this.play('wrong');
      return;
    }
    this.play('click');
    this.message = '';
    L.grow(this.s);
    const active = [...this.s.active] as boolean[];
    this.mag = null;
    this.zoomed = null;
    this.long = true;
    const delay = Math.max(0, this.tl.end - this.tl.now);
    const g = this.event('grow', { active }, { dur: GROW_RUN, delay, cues: growCues(active) });
    this.at(g.t0, () => this.look('run'));
    STAGES.forEach((k, s) =>
      this.at(g.t0 + s * DUR.stage, () => {
        this.stage = s;
        // the last caption stays a little after the end, then goes by itself
        this.showCaption(md.stages[k], s === STAGES.length - 1 ? DUR.stage + DUR.settle + 1.5 : 0);
      }),
    );
    this.at(g.t0 + g.dur, () => {
      L.finish(this.s);
      this.long = false;
      const pops: Cue[] = [{ at: 0, sfx: 'finish' }, ...this.used.map((i, k) => ({ at: 0.2 * k + 0.25, sfx: 'card', pan: PAN[i], gain: 0.7 }))];
      this.event('end', {}, { dur: DUR.end, cues: pops });
      this.look('results');
      this.changed();
    });
    this.changed();
  }

  // ------------------------------------------------------------------ the stage
  protected build3D(ctx: BuildContext) {
    this.view = new Scene6(ctx.kits);
    return this.view.group;
  }
  protected update3D(t: number) {
    this.view?.show(t, this.tl);
  }
  protected restart() {
    this.s = L.initialState();
    this.usedCards = [];
    this.potEnd = [0, 0, 0, 0];
    this.sampleEnd = [0, 0, 0, 0];
    this.toolEnd = 0;
    this.shot = 'table';
    this.mag = null;
    this.zoomed = null;
    this.stage = -1;
  }
  protected extraState() {
    return {
      logic: JSON.parse(JSON.stringify(this.s)), used: [...this.usedCards], potEnd: [...this.potEnd], sampleEnd: [...this.sampleEnd],
      toolEnd: this.toolEnd, shot: this.shot, mag: this.mag?.pot ?? null, zoomed: this.zoomed, stage: this.stage,
    };
  }
  /** for the browser tests: when everything set up has settled, each day of md.days, the plantlets, each stage, the
   *  flags and the results */
  override moments() {
    const out: Record<string, number> = { settled: this.tl.end + 0.05 };
    const run = this.tl.last('days'), g = this.tl.last('grow'), end = this.tl.last('end');
    if (run) {
      L.DAYS.forEach((d, i) => (out['day' + d] = run.t0 + i * DUR.day + 0.4));
      out.plantlets = run.t0 + run.dur + 0.05;
    }
    if (g) STAGES.forEach((k, s) => (out[k] = g.t0 + s * DUR.stage + 0.4));
    if (g && !end) out.end = g.t0 + g.dur + 0.05;
    if (end) {
      out.end = end.t0 + 0.05;
      out.results = end.t0 + Math.max(end.dur, MOVE.glide) + 0.15;
    }
    return out;
  }
}
