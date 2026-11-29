// Experiment 1 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp1.js) decides every drop; this
// file turns its answers into events on the experiment clock, messages and the side panel's state.
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext } from '$lib/core/stage-host';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp1';
import * as L from '$lib/logic/exp1.js';
import { localPoints, localShot, MOVE, spotFraming, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import { AT, DAYS, DUR, POT_X, POT_Z, Scene1, type Outcome, type Pot, type Tool } from './scene';
import { SOUNDS } from './sounds';

const md = TEXT.md, app = TEXT.app;
const Y = TABLE_Y;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** the table top, as a drop zone (the spot's own frame) */
const BENCH: Box = [[-1.3, Y - 0.02, -0.75], [1.3, Y + 0.55, 0.75]];
const potBox = (w: Pot): Box => [[POT_X[w] - 0.2, Y, POT_Z - 0.2], [POT_X[w] + 0.2, Y + 0.5, POT_Z + 0.2]];
const ICONS: Record<string, string> = { potA: 'pot', potB: 'pot', water: 'can', gravel: 'gravel', blackBin: 'black', clearBin: 'clear' };
/** where the sounds sit, left to right: the pots, and the tools that all come to pot B */
const PAN: Record<Pot, number> = { A: -0.25, B: 0.25 };
/** the sounds of the tools at pot B, timed on their animations */
const TOOL_CUES: Record<Tool, Cue[]> = {
  water: [{ at: AT.pour[0] * DUR.water, sfx: 'pour', dur: (AT.pour[1] - AT.pour[0]) * DUR.water, pan: 0.3 }],
  gravel: [{ at: AT.gravel[0] * DUR.gravel, sfx: 'gravel', dur: (AT.gravel[1] - AT.gravel[0]) * DUR.gravel, pan: 0.3 }],
  blackBin: [{ at: AT.bin * DUR.blackBin, sfx: 'bin', pan: PAN.B }],
  clearBin: [{ at: AT.bin * DUR.clearBin, sfx: 'bin', pan: PAN.B }],
};
/** the fourteen days going by: a page at each day of md.days, soft ticks between */
const TICK = 0.25;
const DAY_CUES: Cue[] = Array.from({ length: Math.round((DAYS.length * DUR.day) / TICK) }, (_, i) => ({ at: i * TICK, sfx: (i * TICK) % DUR.day === 0 ? 'page' : 'tick' }));
/** after the fourteen days: the bins lift away (if there are any), then the pots are cut open */
const END = { lift: 0.3, open: 0.4, openAfterBins: 1.2 };

type V3 = [number, number, number];
/** a box of the spot's frame from x0..x1, z0..z1, from the table up to h */
const area = (x: number, z0: number, z1: number, h: number): V3[] => [-x, x].flatMap((xx) => [z0, z1].flatMap((z): V3[] => [[xx, Y, z], [xx, Y + h, z]]));
/** the fourteen days: both pots with their flags and whatever stands over pot B, lower and closer than the table */
const runFraming = (): Framing => ({ shot: localShot(1, { target: [0, Y + 0.42, 0], dist: 2.8, elev: 0.36 }), area: localPoints(1, area(1.05, -0.25, 0.3, 0.95)), margin: 0.04 });
/** the end: the two pots cut open (their flags folded away), low and close enough to see the roots on the cut faces */
const resultsFraming = (): Framing => ({ shot: localShot(1, { target: [0, Y + 0.32, 0.05], dist: 2.4, elev: 0.2 }), area: localPoints(1, area(0.66, -0.2, 0.25, 0.9)), margin: 0.04 });

export class Exp1Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view: Scene1 | null = null;
  /** the cards whose job is done (their animation has ended): they show a ✓ */
  private usedCards = $state<string[]>([]);
  /** when the last tool's animation ends: the next one waits for it (experiment time) */
  private toolEnd = 0;
  /** what the camera looks at: the whole table, the pots while the days go by, the pots cut open */
  private shot = $state<'table' | 'run' | 'results'>('table');
  outcome: Outcome | null = null;

  constructor() {
    super(1, TEXT);
  }

  get phase() {
    void this.rev;
    return this.s.phase;
  }
  get placed() {
    void this.rev;
    return { ...this.s.placed };
  }
  get bothPlaced() {
    void this.rev;
    return this.s.placed.A && this.s.placed.B;
  }
  get temperature() {
    void this.rev;
    return this.s.B.temperature;
  }
  /** − and + do nothing: before both pots are on the table, with the reason; after the start, with nothing to say */
  get temperatureLock(): boolean | string {
    void this.rev;
    if (L.canChangeTemperature(this.s)) return false;
    return this.started ? true : app.unlockHint;
  }
  get canStart() {
    void this.rev;
    return L.canStart(this.s);
  }
  get started() {
    const p = this.phase;
    return p === 'experimentRunning' || p === 'observation';
  }
  /** pot B's five conditions (the comparison table) */
  get conditions() {
    void this.rev;
    return { ...this.s.B };
  }
  /** each plant's height in cm on a day of md.days (index), or after the fourteen days */
  heights(i = DAYS.length - 1): Record<Pot, number> {
    const o = this.outcome, A = Math.round(lerp(10, L.FX.healthy.height, L.progressAt(DAYS[i], { deadDay: null } as Outcome)));
    return { A, B: o ? Math.round(lerp(10, o.visual.height, L.progressAt(DAYS[i], o))) : 10 };
  }

  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return L.stepStates(this.s) as StepState[];
  }
  get tray(): TrayCard[] {
    return (Object.keys(md.tray) as (keyof typeof md.tray)[]).map((id) => ({ id, label: md.tray[id], icon: ICONS[id], used: this.usedCards.includes(id) }));
  }
  get task(): string {
    switch (this.phase) {
      case 'conditionSetup': return app.help[2];
      case 'experimentRunning':
      case 'observation': return app.help[4];
      default: return app.help[0];
    }
  }
  get scene(): string {
    void this.rev;
    if (this.phase === 'experimentRunning' && this.caption) return fmt(SHARED.scene.fastForward, this.caption);
    const things: string[] = [];
    for (const w of ['A', 'B'] as Pot[]) if (this.s.placed[w]) things.push(md.placard[w]);
    if (this.s.tools.blackBin && this.phase !== 'observation') things.push(md.tray.blackBin);
    if (this.s.tools.clearBin && this.phase !== 'observation') things.push(md.tray.clearBin);
    const list = things.length ? fmt(SHARED.scene.onTable, things.join(', ')) : SHARED.scene.empty;
    if (this.phase !== 'observation') return list;
    const h = this.heights();
    return `${md.after}. ${list} ${app.heightNow}: ${md.placard.A} ${h.A} cm, ${md.placard.B} ${h.B} cm.`;
  }

  zonesFor(item: string): Zone[] {
    void this.rev;
    const bench: Zone = { id: 'bench', name: SHARED.zones.bench, box: BENCH, label: 'bottom' };
    if (item === 'potA' || item === 'potB') return [bench];
    const zones = [bench];
    for (const w of ['A', 'B'] as Pot[]) if (this.s.placed[w]) zones.push({ id: 'pot' + w, name: md.placard[w], short: md.info.head[w === 'A' ? 1 : 2], box: potBox(w), rank: 1 });
    return zones;
  }
  hotspots(): Hotspot[] {
    void this.rev;
    return (['A', 'B'] as Pot[])
      .filter((w) => this.s.placed[w])
      .map((w) => ({ id: 'pot' + w, name: md.placard[w], box: potBox(w), activate: () => (this.dialog = { kind: 'info', id: w }) }));
  }
  infoTitle(id: string) {
    return md.placard[id as Pot] ?? '';
  }
  framing() {
    return this.shot === 'results' ? resultsFraming() : this.shot === 'run' ? runFraming() : spotFraming(1);
  }
  private look(shot: 'run' | 'results') {
    this.shot = shot;
    this.host?.go(this.framing(), 'glide');
  }

  protected dropped(item: string, zone: string | null): DropResult {
    const d = L.decideDrop(this.s, item, zone) as { ok: boolean; msg?: string | null; action?: string };
    if (!d.ok || !d.action) return { ok: false, msg: this.msg(d.msg) };
    L.apply(this.s, d.action);
    if (d.action === 'placeA' || d.action === 'placeB') {
      const w = d.action.slice(-1) as Pot;
      const cues: Cue[] = [{ at: AT.land * DUR.pot, sfx: 'claypot', pan: PAN[w] }, { at: DUR.pot, sfx: 'claypot', pan: PAN[w], gain: 0.25 }];
      this.event('pot' + w, { w }, { dur: DUR.pot, cues, done: () => this.markUsed(item) });
      return { ok: true, msg: this.bothPlaced ? app.placedBoth : w === 'A' ? app.placedA : null };
    }
    // a tool at pot B: its animation waits for the one before it; the soil it leaves comes from setupSoil()
    const tool = item as Tool;
    const delay = Math.max(0, this.toolEnd - this.tl.now);
    const ev = this.event(tool, { soil: L.setupSoil(this.s.B) }, { dur: DUR[tool], delay, cues: TOOL_CUES[tool], done: () => this.markUsed(item) });
    this.toolEnd = ev.t0 + ev.dur;
    return { ok: true };
  }
  private markUsed(item: string) {
    if (!this.usedCards.includes(item)) this.usedCards = [...this.usedCards, item];
  }

  /** − and + on the temperature panel (locked until both pots are on the table and after the start): true if the
   *  temperature changed. Silent: the shared Thermostat plays the click or 'wrong' and says why it is locked */
  changeTemperature(delta: number): boolean {
    const ok = L.changeTemperature(this.s, delta);
    if (ok) this.changed();
    return ok;
  }

  /** BẮT ĐẦU THÍ NGHIỆM: the fourteen days run as one long sequence (it can be paused), after the tools' animations */
  start() {
    if (!L.canStart(this.s)) {
      this.play('wrong');
      if (!this.started) this.say(app.unlockHint);
      return;
    }
    this.play('click');
    // the last setup message (both pots placed, a tool used…) would stay beside the run and the results
    this.message = '';
    L.start(this.s);
    const outcome = (this.outcome = L.evaluate(this.s.B));
    this.view?.prepare(outcome);
    this.long = true;
    const delay = Math.max(0, this.tl.end - this.tl.now);
    const run = this.event('days', { outcome }, { dur: DAYS.length * DUR.day, delay, cues: DAY_CUES });
    this.at(run.t0, () => this.look('run'));
    md.days.forEach((d, i) => this.at(run.t0 + i * DUR.day, () => this.showCaption(d)));
    this.at(run.t0 + run.dur, () => {
      L.finish(this.s);
      this.long = false;
      this.showCaption(md.after, 3);
      this.changed();
    });
    // the bins lift away (if there are any), then the front half of each pot falls away so the roots show: the end
    const bins = this.s.tools.blackBin || this.s.tools.clearBin;
    if (bins) this.event('lift', {}, { dur: DUR.lift, delay: delay + run.dur + END.lift, cues: [{ at: 0, sfx: 'lift', dur: 0.8 * DUR.lift, pan: PAN.B }] });
    const cues: Cue[] = [{ at: 0, sfx: 'open' }, { at: DUR.open, sfx: 'finish' }];
    const open = this.event('open', {}, { dur: DUR.open, delay: delay + run.dur + (bins ? END.openAfterBins : END.open), cues });
    this.at(open.t0, () => this.look('results'));
    this.changed();
  }

  protected build3D(ctx: BuildContext) {
    this.view = new Scene1(ctx.kits);
    return this.view.group;
  }
  protected update3D(t: number) {
    this.view?.show(t, this.tl);
  }
  protected restart() {
    this.s = L.initialState();
    this.usedCards = [];
    this.toolEnd = 0;
    this.shot = 'table';
    this.outcome = null;
  }
  protected extraState() {
    return { logic: JSON.parse(JSON.stringify(this.s)), used: [...this.usedCards], toolEnd: this.toolEnd, shot: this.shot, outcome: this.outcome };
  }
  /** for the browser tests: when each day of md.days shows, the caption md.after, the pots opening, the results */
  override moments() {
    const run = this.tl.last('days'), open = this.tl.last('open');
    if (!run || !open) return {};
    const out: Record<string, number> = {};
    DAYS.forEach((d, i) => (out['day' + d] = run.t0 + i * DUR.day + 0.4));
    out.after = run.t0 + run.dur + 0.05;
    out.open = open.t0 + 0.4;
    out.results = open.t0 + Math.max(open.dur, MOVE.glide) + 0.15;
    return out;
  }
}
