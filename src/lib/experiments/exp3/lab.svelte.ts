// Experiment 3 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp3.js) decides every drop, the lid,
// the temperature and the start; this file turns its answers into events on the experiment clock, messages and the
// side panel's state. The logic's apply() changes the state even for a move it would refuse, so decideDrop() always
// comes first.
import { tick } from 'svelte';
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { focusItem } from '$lib/core/drag';
import { SFX } from '$lib/core/sfx';
import type { BuildContext } from '$lib/core/stage-host';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp3';
import * as L from '$lib/logic/exp3.js';
import { localPoints, localShot, MOVE, spotFraming, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import { CAGE } from './models';
import { AT, CAGE_X, DAYS, DUR, livelyUntil, Scene3, weightAt, type CageN, type Outcome, type Tool, type Who } from './scene';
import { SOUNDS } from './sounds';
import { ICONS } from './icons';
import { missingLine, resultText } from './texts';

const md = TEXT.md, app = TEXT.app;
const Y = TABLE_Y;
type V3 = [number, number, number];
export type Item = keyof typeof md.tray;
/** the tray, in the order of md.tray */
export const ITEMS = Object.keys(md.tray) as Item[];
export const TOOLS: Tool[] = ['food', 'water', 'lamp', 'lid'];
const CAGE_OF: Record<Who, CageN> = { A: 1, B: 2 };

/** the table top, as a drop zone (the spot's own frame) */
export const BENCH: Box = [[-1.3, Y - 0.02, -0.75], [1.3, Y + 0.6, 0.75]];
/** a cage on the table, as a drop zone */
export const cageBox = (n: CageN): Box => [[CAGE_X[n] - CAGE.w / 2 - 0.02, Y, -CAGE.d / 2 - 0.02], [CAGE_X[n] + CAGE.w / 2 + 0.02, Y + CAGE.h + 0.04, CAGE.d / 2 + 0.02]];
/** where a chick goes round its cage (a button lies over it) */
const chickBox = (n: CageN): Box => [[CAGE_X[n] - 0.16, Y, -0.14], [CAGE_X[n] + 0.2, Y + 0.24, 0.16]];
/** the lid on cage 2 */
const LID_BOX: Box = [[CAGE_X[2] - CAGE.w / 2, Y + CAGE.h - 0.01, -CAGE.d / 2], [CAGE_X[2] + CAGE.w / 2, Y + CAGE.h + 0.05, CAGE.d / 2]];

/** where the sounds sit, left to right */
const PAN: Record<CageN, number> = { 1: -0.3, 2: 0.3 };
/** the sounds of the tools coming into cage 2, timed on their animations */
const TOOL_CUES: Record<Tool, Cue[]> = {
  food: [{ at: AT.tool * DUR.food, sfx: 'tray', pan: PAN[2] }],
  water: [{ at: AT.tool * DUR.water, sfx: 'bowl', pan: PAN[2] }],
  lamp: [{ at: AT.tool * DUR.lamp, sfx: 'lamp', pan: PAN[2] }],
  lid: [{ at: AT.land * DUR.lid, sfx: 'lid', pan: PAN[2] }],
};
/** what a tool's drop says when it is right */
export const TOOL_OK: Record<Tool, string> = { food: app.foodOk, water: md.ok.water, lamp: app.lampOk, lid: md.ok.lid };

/** the chick in cage 2's call on a day (its profile halfway through it): none once it lies down, loud chirping when it
 *  calls for water or warmth, a weak peep when it is weak or slow, else a cheerful peep */
export function callOf(p: Record<string, number>): 'peep' | 'peepWeak' | 'chirp' | null {
  if (p.lie > 0.5) return null;
  if (p.chirp > 0.45) return 'chirp';
  if (p.weak > 0.45 || p.activity < 0.5) return 'peepWeak';
  return 'peep';
}
/** the seven days going by: a page at each day of md.days, soft ticks between, and the chicks' calls */
const TICK = 0.5;
export function dayCues(outcome: Outcome): Cue[] {
  const cues: Cue[] = [];
  for (let i = 0; i < DAYS; i++) {
    const t0 = i * DUR.day;
    cues.push({ at: t0, sfx: 'page' });
    for (let s = TICK; s < DUR.day - 1e-6; s += TICK) cues.push({ at: t0 + s, sfx: 'tick', gain: 0.7 });
    const call = callOf(L.profileAt(outcome, i + 0.5) as unknown as Record<string, number>);
    if (call) cues.push({ at: t0 + 0.8, sfx: call, pan: PAN[2] });
    if (i % 2 === 0) cues.push({ at: t0 + 1.45, sfx: 'peep', pan: PAN[1], gain: 0.8 });
  }
  return cues;
}

/** a box of the spot's frame from x0..x1, z0..z1, from the table up to h */
const area = (x0: number, x1: number, z0: number, z1: number, h: number): V3[] =>
  [x0, x1].flatMap((x) => [z0, z1].flatMap((z): V3[] => [[x, Y, z], [x, Y + h, z]]));
const BOTH = area(CAGE_X[1] - CAGE.w / 2, CAGE_X[2] + CAGE.w / 2, -CAGE.d / 2, CAGE.d / 2, CAGE.h + 0.04);
/** the seven days: both cages, lower and closer than the table */
const runFraming = (): Framing => ({ shot: localShot(3, { target: [0, Y + 0.22, 0], dist: 2.6, elev: 0.4 }), area: localPoints(3, BOTH), margin: 0.04 });
/** the results: the same, a little lower */
const resultsFraming = (): Framing => ({ shot: localShot(3, { target: [0, Y + 0.2, 0], dist: 2.6, elev: 0.32 }), area: localPoints(3, BOTH), margin: 0.05 });

export class Exp3Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view: Scene3 | null = null;
  /** the cards whose job is done (their animation has ended): they show a ✓ */
  private usedCards = $state<string[]>([]);
  /** what the camera looks at: the whole table, the cages while the days go by, the results */
  private shot = $state<'table' | 'run' | 'results'>('table');
  /** the day of md.days on screen (1..7; 0 before the run) */
  day = $state(0);
  /** the start's confirmation (md.confirm) is open */
  confirmOpen = $state(false);
  /** the results' tab, and whether "Hoàn thành" has been opened (its confetti only comes the first time) */
  tab = $state<'compare' | 'analysis' | 'done'>('compare');
  celebrated = $state(false);
  outcome: Outcome | null = null;

  constructor() {
    super(3, TEXT);
  }

  override get help(): readonly string[] {
    return [...md.help, app.helpReset];
  }
  get phase(): string {
    void this.rev;
    return this.s.phase;
  }
  get started() {
    const p = this.phase;
    return p === 'running' || p === 'result';
  }
  get cages() {
    void this.rev;
    return { ...this.s.cages };
  }
  get chicks() {
    void this.rev;
    return { ...this.s.chicks };
  }
  get bothChicks() {
    void this.rev;
    return this.s.chicks.A && this.s.chicks.B;
  }
  /** cage 2's five conditions */
  get cage2() {
    void this.rev;
    return { ...this.s.cage2 };
  }
  get temperature() {
    void this.rev;
    return this.s.cage2.temperature;
  }
  /** why cage 2's temperature cannot change now: the logic's lockedKey sentence; true after the start; null when it can */
  get tempLock(): string | true | null {
    void this.rev;
    if (this.started) return true;
    return L.canChangeTemperature(this.s) ? null : (this.msg(L.lockedKey(this.s)) ?? true);
  }
  get canStart() {
    void this.rev;
    return L.canStart(this.s);
  }
  /** what the start button would say if it cannot start yet */
  get startLock(): string | null {
    void this.rev;
    return this.started ? null : this.msg(L.lockedKey(this.s));
  }
  /** each chick's weight in grams on the day on screen (or after the seven days) */
  weights(): Record<Who, number> {
    void this.rev;
    const d = this.phase === 'result' ? DAYS : this.day;
    return { A: weightAt(null, d), B: this.outcome ? weightAt(this.outcome, d) : L.START_WEIGHT };
  }

  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return L.stepStates(this.s) as StepState[];
  }
  get tray(): TrayCard[] {
    return ITEMS.map((id) => ({ id, label: md.tray[id], icon: ICONS[id], used: this.usedCards.includes(id) }));
  }
  get task(): string {
    switch (this.phase) {
      case 'setup': return `${md.help[1]} ${md.help[2]}`;
      case 'running': return this.outcome ? `${md.cageName[2]}: ${missingLine(this.outcome)}.` : md.help[2];
      // the results' own heading says md.after: the task line gives cage 2's verdict instead
      case 'result': return this.outcome ? `${md.cageName[2]}: ${resultText(this.outcome)}.` : md.after;
      default: return md.help[0];
    }
  }
  get scene(): string {
    void this.rev;
    if (this.phase === 'running' && this.caption) return fmt(SHARED.scene.fastForward, this.caption);
    const things: string[] = [];
    for (const n of [1, 2] as CageN[]) {
      if (!this.s.cages[n]) continue;
      const inside: string[] = [];
      const w: Who = n === 1 ? 'A' : 'B';
      if (this.s.chicks[w]) inside.push(md.tray[`chick${w}`]);
      if (n === 1) inside.push(md.tray.food, md.tray.water, md.tray.lamp);
      else for (const t of TOOLS) if (this.s.items[t]) inside.push(md.tray[t]);
      things.push(inside.length ? `${md.placard[n]} (${inside.join(', ')})` : md.placard[n]);
    }
    const list = things.length ? fmt(SHARED.scene.onTable, things.join('; ')) : SHARED.scene.empty;
    if (this.phase !== 'result' || !this.outcome) return list;
    return `${md.after}. ${list} ${md.cageName[2]}: ${missingLine(this.outcome)}.`;
  }

  zonesFor(item: string): Zone[] {
    void this.rev;
    const bench: Zone = { id: 'bench', name: SHARED.zones.bench, box: BENCH, label: 'bottom' };
    if (item === 'cage1' || item === 'cage2') return [bench];
    const zones = [bench];
    for (const n of [1, 2] as CageN[]) if (this.s.cages[n]) zones.push({ id: 'cage' + n, name: md.placard[n], short: md.cageName[n], box: cageBox(n), rank: 1 });
    return zones;
  }
  hotspots(): Hotspot[] {
    void this.rev;
    const out: Hotspot[] = [];
    for (const w of ['A', 'B'] as Who[]) {
      if (this.s.chicks[w]) out.push({ id: 'chick' + w, name: md.tray[`chick${w}`], box: chickBox(CAGE_OF[w]), activate: () => this.showChick(w) });
    }
    // the lid last, so it lies on top: a chick's (hidden) name above its button would otherwise take the lid's clicks.
    // Lifted off, its button goes away: the focus goes to the lid's tray card (it can be put on again from there)
    if (L.canOpenLid(this.s)) out.push({ id: 'lid', name: `${md.tray.lid}: ${app.lidHint}`, box: LID_BOX, activate: () => this.liftLid() });
    return out;
  }
  infoTitle(id: string) {
    return id === 'A' ? md.info.head[1] : id === 'B' ? md.info.head[2] : '';
  }
  framing() {
    return this.shot === 'results' ? resultsFraming() : this.shot === 'run' ? runFraming() : spotFraming(3);
  }
  private look(shot: 'run' | 'results') {
    this.shot = shot;
    this.host?.go(this.framing(), 'glide');
  }

  /** a chick's information table (md.info); it peeps */
  showChick(w: Who) {
    this.dialog = { kind: 'info', id: w };
    if (!this.started || this.outcome?.alive !== false || w === 'A') this.play('peep', { pan: PAN[CAGE_OF[w]] });
  }
  /** a click on a chick's card once it is in its cage opens its information; any other card is picked as usual */
  override pick(item: string) {
    const w = item === 'chickA' ? 'A' : item === 'chickB' ? 'B' : null;
    if (this.ready && w && this.s.chicks[w]) return this.showChick(w);
    super.pick(item);
  }

  protected dropped(item: string, zone: string | null): DropResult {
    const d = L.decideDrop(this.s, item, zone) as { ok: boolean; msg?: string | null; action?: string };
    if (!d.ok || !d.action) return { ok: false, msg: this.msg(d.msg) };
    L.apply(this.s, d.action);
    // each thing waits for the ones before it to land
    const delay = Math.max(0, this.tl.end - this.tl.now);
    const done = () => this.markUsed(item);
    if (d.action === 'placeCage1' || d.action === 'placeCage2') {
      const n = Number(d.action.slice(-1)) as CageN;
      this.event('cage' + n, { n }, { dur: DUR.cage, delay, cues: [{ at: AT.land * DUR.cage, sfx: 'cage', pan: PAN[n] }], done });
      if (this.s.cages[1] && this.s.cages[2]) return { ok: true, msg: md.msg.placeChicks };
      return { ok: true, msg: n === 1 ? app.cageOne : app.cageTwo };
    }
    if (d.action === 'placeChickA' || d.action === 'placeChickB') {
      const w = d.action.slice(-1) as Who;
      this.event('chick' + w, { w }, { dur: DUR.chick, delay, cues: [{ at: AT.land * DUR.chick, sfx: 'peep', pan: PAN[CAGE_OF[w]] }], done });
      if (this.bothChicks) return { ok: true, msg: md.ok.chicksPlaced };
      return { ok: true, msg: w === 'A' ? app.chickAOnly : app.chickBOnly };
    }
    const tool = d.action as Tool;
    this.event(tool, {}, { dur: DUR[tool], delay, cues: TOOL_CUES[tool], done });
    return { ok: true, msg: TOOL_OK[tool] };
  }
  private markUsed(item: string) {
    // a lid lifted off again before it had landed stays without its ✓
    if (item === 'lid' && !this.s.items.lid) return;
    if (!this.usedCards.includes(item)) this.usedCards = [...this.usedCards, item];
  }

  /** a click on the lid of cage 2 before the start lifts it off (openLid) */
  openLid() {
    if (!L.openLid(this.s)) return;
    const delay = Math.max(0, this.tl.end - this.tl.now);
    this.event('lidOff', {}, { dur: DUR.lidOff, delay, cues: [{ at: 0, sfx: 'lidOff', pan: PAN[2] }] });
    this.usedCards = this.usedCards.filter((c) => c !== 'lid');
    this.say(app.lidOpened);
    this.changed();
  }
  /** the lid's button over the 3D view: lifted off, the button is gone, so the focus goes to the lid's tray card */
  private async liftLid() {
    this.openLid();
    await tick();
    focusItem('lid');
  }

  /** − and + of cage 2 (the thermostat plays the sounds and says why it is locked) */
  changeTemperature(delta: number): boolean {
    const ok = L.changeTemperature(this.s, delta);
    if (ok) this.changed();
    return ok;
  }

  /** BẮT ĐẦU QUAN SÁT: the confirmation first (md.confirm) */
  askStart() {
    if (!L.canStart(this.s)) {
      this.play('wrong');
      this.say(this.startLock);
      return;
    }
    this.play('click');
    this.confirmOpen = true;
  }
  /** BẮT ĐẦU: the seven days run as one long sequence (it can be paused), after the last animation of the set-up */
  start() {
    this.confirmOpen = false;
    if (!L.canStart(this.s)) return;
    this.play('click');
    // the last set-up message would stay beside the run and the results
    this.message = '';
    L.start(this.s);
    const outcome = (this.outcome = L.evaluate(this.s.cage2));
    this.long = true;
    const delay = Math.max(0, this.tl.end - this.tl.now);
    const run = this.event('days', { outcome }, { dur: DAYS * DUR.day, delay, cues: dayCues(outcome) });
    this.at(run.t0, () => this.look('run'));
    md.days.forEach((d, i) =>
      this.at(run.t0 + i * DUR.day, () => {
        this.day = i + 1;
        this.showCaption(d);
      }),
    );
    this.at(run.t0 + run.dur, () => {
      L.finish(this.s);
      this.long = false;
      this.showCaption(md.after, 3);
      this.look('results');
      this.changed();
    });
    this.event('end', {}, { dur: DUR.end, delay: delay + run.dur, cues: [{ at: DUR.end, sfx: 'finish' }] });
    this.changed();
  }

  /** a results tab is opened: "Hoàn thành" celebrates the first time */
  openTab(tab: 'compare' | 'analysis' | 'done') {
    this.tab = tab;
    if (tab === 'done' && !this.celebrated) {
      this.celebrated = true;
      this.play('confetti');
    }
  }

  protected build3D(ctx: BuildContext) {
    this.view = new Scene3(ctx.kits);
    return this.view.group;
  }
  protected update3D(t: number) {
    this.view?.show(t, this.tl);
  }
  /** the chicks walk round their cages, breathe and blink for a while after each change (scene.ts: LIVELY), then
   *  rest, so the stage can sleep (none of it under reduced motion) */
  protected override ambient(t: number) {
    return t < livelyUntil(this.tl.events, t) && !!(this.tl.last('chickA', t) || this.tl.last('chickB', t));
  }
  override motion(t: number) {
    const m = super.motion(t);
    // Chicks and weather must not be averaged into a still. Once the props have landed, their shadows are static.
    return m === 'ambient' || (m === 'active' && this.tl.last('days', this.tl.at(t))) ? 'unshadowed' : m;
  }
  protected restart() {
    this.s = L.initialState();
    this.usedCards = [];
    this.shot = 'table';
    this.day = 0;
    this.confirmOpen = false;
    this.tab = 'compare';
    this.celebrated = false;
    this.outcome = null;
  }
  protected extraState() {
    return { logic: JSON.parse(JSON.stringify(this.s)), used: [...this.usedCards], shot: this.shot, day: this.day, tab: this.tab, celebrated: this.celebrated, confirmOpen: this.confirmOpen, outcome: this.outcome };
  }
  /** for the browser tests: when each day of md.days shows, the caption md.after, the results */
  override moments() {
    const run = this.tl.last('days'), end = this.tl.last('end');
    if (!run || !end) return {};
    const out: Record<string, number> = {};
    for (let i = 0; i < DAYS; i++) out['day' + (i + 1)] = run.t0 + i * DUR.day + 0.4;
    out.after = run.t0 + run.dur + 0.05;
    out.results = end.t0 + Math.max(end.dur, MOVE.glide) + 0.15;
    return out;
  }
}
