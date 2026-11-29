// Experiment 4 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp4.js) decides every move; this file
// turns its answers into events on the experiment clock, messages and the side panel's state. The two topics can be
// done in either order: the gas exchange (the see-through rat, molecules dragged in and out) and water, food and
// waste (the tray and the bowl next to the rat, then a part that runs by itself: time passes, the droppings and the
// puddle appear). Both done: the results, the six streams, and a replay with its own controls.
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext } from '$lib/core/stage-host';
import { app as appState } from '$lib/core/app.svelte';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp4';
import * as L from '$lib/logic/exp4.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import {
  BOWL_AT, DRINK, DUR, EAT, FLOWS, FOOD_AT, HOME, LUNG, Scene4, SIDE, ratBox, walkDur,
  type Flow, type MolId, type Pose,
} from './scene';
import { SOUNDS } from './sounds';
import { T4 } from './texts';
import { ICONS } from './icons';

const md = TEXT.md, app = TEXT.app;
const Y = TABLE_Y;
export type View = 'table' | 'gas' | 'results';
/** where the magnifier was put: the logic's zones, and the tray and the bowl (the logic's 'near') */
export type MagTarget = 'mouse' | 'near' | 'table' | 'tray' | 'bowl';
export type Spot = 'home' | 'eat' | 'drink';
const POSES: Record<Spot, Pose> = { home: HOME, eat: EAT, drink: DRINK };

/** the observation table's top (the table is 2.6 x 1.5) */
export const TABLE: Box = [[-1.3, Y - 0.02, -0.75], [1.3, Y + 0.5, 0.75]];
/** next to the rat: where the tray and the bowl can go */
export const NEAR: Box = [[-0.58, Y - 0.02, -0.34], [0.7, Y + 0.32, 0.36]];
/** the air around the rat in the gas view (the molecules' "Môi trường") */
export const ENV: Box = [[-0.85, Y - 0.02, -0.45], [0.85, Y + 0.72, 0.45]];
const grow = ([lo, hi]: Box, d: number, up = 0): Box => [[lo[0] - d, lo[1], lo[2] - d], [hi[0] + d, hi[1] + up, hi[2] + d]];
export const trayBox: Box = [[FOOD_AT[0] - 0.14, Y - 0.01, FOOD_AT[2] - 0.11], [FOOD_AT[0] + 0.14, Y + 0.1, FOOD_AT[2] + 0.11]];
export const bowlBox: Box = [[BOWL_AT[0] - 0.11, Y - 0.01, BOWL_AT[2] - 0.11], [BOWL_AT[0] + 0.11, Y + 0.1, BOWL_AT[2] + 0.11]];

/** a molecule (an item over the scene) → what the logic calls it */
export const MOLS: Record<MolId, { gas: 'o2' | 'co2'; from: 'env' | 'lungs' }> = {
  o2: { gas: 'o2', from: 'env' },
  co2air: { gas: 'co2', from: 'env' },
  co2: { gas: 'co2', from: 'lungs' },
};
export const isMol = (id: string): id is MolId => id in MOLS;
/** a molecule's zone → the logic's 'to' (no zone: dropped outside the picture) */
export const gasTo = (zone: string | null): 'body' | 'env' | 'off' => (zone === 'body' ? 'body' : zone === 'env' ? 'env' : 'off');
/** a tool's zone → the logic's zone (the tray and the bowl are next to the rat) */
export const toolZone = (zone: string | null): 'table' | 'near' | 'mouse' | null =>
  zone === 'tray' || zone === 'bowl' ? 'near' : zone === 'table' || zone === 'near' || zone === 'mouse' ? zone : null;
/** the logic's progress (stepStates) as the progress bar's states */
export const toSteps = (s: ReturnType<typeof L.initialState>): StepState[] => L.stepStates(s) as StepState[];
/** the label the round close-up shows: the food, the water, and the lungs whenever the rat is see-through (every other
 *  close-up of the gas view frames them) */
export function magLabel(target: MagTarget, seeThrough: boolean): string | null {
  if (target === 'tray') return md.labels.food;
  if (target === 'bowl') return md.labels.water;
  return seeThrough ? md.labels.lungs : null;
}
/** the long sentence of each exchange (the replay shows it over the rat) */
export const SENTENCE: Record<Flow, string> = {
  o2: md.right.o2.text, co2: md.right.co2.text, water: md.right.water.text,
  food: md.right.food.text, waste: md.right.waste.text, urine: md.right.urine.text,
};

type P3 = V3;
const box = (x0: number, x1: number, z0: number, z1: number, h: number): P3[] =>
  [x0, x1].flatMap((x) => [z0, z1].flatMap((z): P3[] => [[x, Y, z], [x, Y + h, z]]));
/** the whole scene of the experiment: the rat, the tray and the bowl, the droppings and the puddle */
const tableFraming = (): Framing => ({ shot: localShot(4, { target: [-0.02, Y + 0.1, 0.03], dist: 2.1, elev: 0.5 }), area: localPoints(4, box(-0.66, 0.64, -0.28, 0.34, 0.3)), margin: 0.04 });
/** the gas exchange: the rat side-on, low and close, with the air around it */
const gasFraming = (): Framing => ({ shot: localShot(4, { target: [-0.02, Y + 0.17, 0], dist: 1.4, elev: 0.3, fov: 26 }), area: localPoints(4, box(-0.58, 0.6, -0.04, 0.06, 0.36)), margin: 0.03 });
/** the end: the rat with its six streams (the labels above them) */
const resultsFraming = (): Framing => ({ shot: localShot(4, { target: [-0.02, Y + 0.16, 0.02], dist: 2.1, elev: 0.38, side: 0.25 }), area: localPoints(4, box(-0.62, 0.64, -0.3, 0.32, 0.55)), margin: 0.04 });
/** the round close-up */
function magFraming(at: P3, dist: number, elev: number): Framing {
  const d = 0.12;
  return { shot: localShot(4, { target: at, dist, elev }), area: localPoints(4, [[at[0] - d, at[1] - d * 0.5, at[2] - d], [at[0] + d, at[1] + d * 0.5, at[2] + d]]), margin: 0.1 };
}

/** the stops of the automatic part after drinking (seconds after the drink ends) */
const AUTO = { later: 0.3 };

export class Exp4Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = L.initialState();
  private view3: Scene4 | null = null;
  /** what the camera shows: the table, the gas exchange (side-on, see-through), the results */
  view = $state<View>('table');
  /** the round close-up: where it looks, and its label */
  mag = $state<{ target: MagTarget; label: string | null } | null>(null);
  /** the molecules can be dragged (the rat has turned see-through) */
  gasReady = $state(false);
  /** how many lines of app.bodyFlows show in the side panel */
  flowsShown = $state(0);
  /** the results have come (the panel shows them) */
  done = $state(false);
  /** the six streams run (their labels show), as a long part: the frame's TẠM DỪNG holds them (WCAG 2.2.2) */
  streams = $state(false);
  /** the replay: the exchange it shows (-1: none) */
  replayAt = $state(-1);
  replaying = $state(false);
  /** the automatic part after drinking runs (time passes, waste and urine) */
  auto = $state(false);
  /** the rat is walking, eating or drinking until this experiment time */
  private busyUntil = 0;
  /** where the rat is (or will be once its walk ends) */
  private spot: Spot = 'home';
  /** the cards whose job is done */
  private usedCards = $state<string[]>([]);
  /** the replay's generation: a restarted replay leaves the old one's callbacks without effect */
  private gen = 0;
  /** named moments of the run, for the browser tests */
  private marks: Record<string, number> = {};

  constructor() {
    super(4, TEXT);
  }

  // ------------------------------------------------------------------ what the interface reads
  /** the logic state as plain data (a new object at every change, so what derives from it follows) */
  get logic() {
    void this.rev;
    return { ...this.s };
  }
  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return toSteps(this.s);
  }
  get tray(): TrayCard[] {
    void this.rev;
    return (['mouse', 'food', 'water', 'magnifier'] as const).map((id) => ({ id, label: md.tray[id], icon: ICONS[id], used: this.usedCards.includes(id) }));
  }
  get placed() {
    void this.rev;
    return this.s.placed;
  }
  topicState(t: 'air' | 'wfw') {
    void this.rev;
    return L.topicState(this.s, t) as 'locked' | 'done' | 'active' | 'open';
  }
  sub(name: Flow) {
    void this.rev;
    return L.subState(this.s, name) as 'locked' | 'active' | 'done';
  }
  get busy() {
    return this.auto || this.tl.now < this.busyUntil;
  }
  /** the molecules that can be dragged now (buttons over them in the Overlay) */
  get mols(): MolId[] {
    void this.rev;
    const s = this.s;
    if (this.view !== 'gas' || !this.gasReady || s.airDone || s.topic !== 'air' || this.busy) return [];
    return s.oxygenIn ? ['o2', 'co2air', 'co2'] : ['o2', 'co2air'];
  }
  get task(): string {
    void this.rev;
    const s = this.s;
    if (!s.placed) return md.msg.mouseFirst;
    if (s.finished) return md.finish.sub;
    if (this.auto) return md.wfw.intro;
    const keys = L.promptKeys(s) as string[];
    if (keys.length && (s.topic === 'wfw' || this.view === 'gas')) return keys.map((k) => this.msg(k)).join(' ');
    const next = L.nextTopic(s);
    if (next) return next === 'air' ? app.nextAir : app.nextWfw;
    return md.placed;
  }
  get scene(): string {
    void this.rev;
    const s = this.s, things: string[] = [];
    const low = (w: string) => w.toLocaleLowerCase('vi');
    if (s.placed) things.push(md.tray.mouse);
    if (s.foodIn) things.push(low(md.tray.food));
    if (s.waterIn) things.push(low(md.tray.water));
    if (s.wasteOut) things.push(low(md.labels.waste));
    if (s.urineOut) things.push(low(md.labels.urine));
    const list = things.length ? fmt(SHARED.scene.onTable, things.join(', ')) : SHARED.scene.empty;
    if (this.view === 'gas') return `${list} ${md.resp.mode}: ${md.resp.view}.`;
    if (this.caption) return `${this.caption} ${list}`;
    return list;
  }
  override label(item: string) {
    if (item === 'o2') return fmt(T4.molAir, md.labels.o2);
    if (item === 'co2air') return fmt(T4.molAir, md.labels.co2);
    if (item === 'co2') return fmt(T4.molLungs, md.labels.co2);
    return super.label(item);
  }
  override infoTitle(id: string) {
    return id === 'mouse' ? md.tray.mouse : '';
  }

  // ------------------------------------------------------------------ zones and hotspots
  zonesFor(item: string): Zone[] {
    void this.rev;
    const table: Zone = { id: 'table', name: SHARED.zones.observe, box: TABLE, label: 'bottom' };
    if (isMol(item)) {
      return [
        { id: 'env', name: T4.env, box: ENV, label: 'bottom' },
        { id: 'body', name: md.tray.mouse, box: grow(ratBox(SIDE), 0.02, 0.02), rank: 1 },
      ];
    }
    if (item === 'mouse' || !this.s.placed) return [table];
    const pose = POSES[this.spot];
    const zones: Zone[] = [table, { id: 'near', name: T4.near, box: NEAR, rank: 1 }];
    zones.push({ id: 'mouse', name: md.tray.mouse, box: grow(ratBox(this.view === 'gas' ? SIDE : pose), 0.02, 0.03), rank: 2 });
    if (item === 'magnifier') {
      if (this.s.foodIn) zones.push({ id: 'tray', name: md.tray.food, box: trayBox, rank: 3, label: 'bottom' });
      if (this.s.waterIn) zones.push({ id: 'bowl', name: md.tray.water, box: bowlBox, rank: 3, label: 'bottom' });
    }
    return zones;
  }
  hotspots(): Hotspot[] {
    void this.rev;
    if (!this.s.placed || this.mag || this.view === 'gas') return [];
    return [{ id: 'mouse', name: md.tray.mouse, box: ratBox(POSES[this.spot]), activate: () => this.openInfo() }];
  }
  openInfo() {
    this.dialog = { kind: 'info', id: 'mouse' };
  }
  /** the rat's card, once the rat is on the table, opens its information (PART 2, step 2) */
  override pick(item: string) {
    if (item === 'mouse' && this.s.placed && this.ready) {
      this.picked = null;
      this.openInfo();
      return;
    }
    super.pick(item);
  }

  // ------------------------------------------------------------------ the camera
  /** what the round close-up looks at, and from how far */
  get magSpec(): { at: V3; dist: number; elev: number } | null {
    const m = this.mag;
    if (!m) return null;
    const pose = POSES[this.spot];
    if (m.target === 'tray') return { at: [FOOD_AT[0], Y + 0.03, FOOD_AT[2]], dist: 0.6, elev: 0.75 };
    if (m.target === 'bowl') return { at: [BOWL_AT[0], Y + 0.04, BOWL_AT[2]], dist: 0.55, elev: 0.75 };
    if (this.view === 'gas') return { at: LUNG, dist: 0.62, elev: 0.12 };
    return { at: [pose.x + 0.05, Y + 0.1, pose.z], dist: 0.85, elev: 0.4 };
  }
  framing(): Framing {
    const m = this.magSpec;
    if (m) return magFraming(m.at, m.dist, m.elev);
    return this.view === 'gas' ? gasFraming() : this.view === 'results' ? resultsFraming() : tableFraming();
  }
  private look() {
    this.host?.go(this.framing(), 'glide');
  }
  /** VỀ BÀN QUAN SÁT: back to the table (from the gas view, the rat turns back to normal) */
  backToTable() {
    if (this.view === 'gas') this.leaveGas();
    this.mag = null;
    this.view = 'table';
    this.look();
    this.changed();
  }
  private leaveGas() {
    this.event('view', { see: false }, { dur: DUR.view, sound: 'shimmer' });
    this.gasReady = false;
  }
  /** the round close-up goes away */
  closeMag() {
    if (!this.mag) return;
    this.mag = null;
    this.play('click');
    this.look();
    this.changed();
  }

  // ------------------------------------------------------------------ the topics
  chooseTopic(t: 'air' | 'wfw') {
    const st = L.topicState(this.s, t);
    if (st === 'locked') return this.say(md.msg.mouseFirst);
    if (st === 'done') return this.say(app.alreadyDone);
    if (this.busy) return this.say(app.busy);
    L.selectTopic(this.s, t);
    this.mag = null;
    this.play('click');
    if (t === 'air') this.enterGas();
    else {
      if (this.view === 'gas') this.leaveGas();
      this.view = 'table';
      this.look();
    }
    this.changed();
  }
  private enterGas() {
    if (this.view === 'gas') return;
    this.view = 'gas';
    let delay = 0;
    if (this.spot !== 'home') {
      delay = this.walk(this.spot, 'home', 0);
      this.busyUntil = this.tl.now + delay;
    }
    const v = this.event('view', { see: true }, { dur: DUR.view, delay, sound: 'shimmer' });
    this.mark('gas', v.t0 + v.dur + 0.1);
    this.at(v.t0 + v.dur, () => {
      if (this.view !== 'gas') return;
      this.gasReady = true;
      this.changed();
    });
    this.look();
  }
  /** the rat walks from one spot to another, `delay` seconds from now; returns when it arrives (seconds from now) */
  private walk(from: Spot, to: Spot, delay: number) {
    const a = POSES[from], b = POSES[to], dur = walkDur(a, b);
    const steps: Cue[] = [];
    for (let k = 0.15; k < 0.85; k += 0.14) steps.push({ at: k * dur, sfx: 'patter', gain: 0.8 });
    this.event('walk', { from: a, to: b }, { dur, delay, cues: steps });
    this.spot = to;
    return delay + dur;
  }

  // ------------------------------------------------------------------ the moves
  protected dropped(item: string, zone: string | null): DropResult {
    if (isMol(item)) return this.droppedGas(item, zone);
    if (this.s.placed && this.busy) return { ok: false, msg: app.busy };
    const d = L.decideTool(this.s, item, toolZone(zone)) as { ok: boolean; msg?: string | null; action?: string; target?: string };
    if (!d.ok) {
      const already = (item === 'mouse' && this.s.placed) || (item === 'food' && this.s.foodIn) || (item === 'water' && this.s.waterIn);
      return { ok: false, msg: d.msg ? this.msg(d.msg) : already ? app.alreadyDone : null };
    }
    if (d.action === 'magnify') return this.magnify(zone === 'tray' || zone === 'bowl' ? zone : (d.target as MagTarget));
    L.applyTool(this.s, d.action);
    this.mag = null;
    if (d.action === 'place') return this.placeRat();
    if (d.action === 'food') return this.feed();
    return this.giveWater();
  }

  private placeRat(): DropResult {
    this.useCard('mouse');
    const ev = this.event('place', {}, { dur: DUR.place, cues: [{ at: 0.5, sfx: 'pad' }, { at: 0.62, sfx: 'squeak' }, { at: 0.75, sfx: 'sniff' }] });
    this.mark('placed', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: md.placed };
  }

  private feed(): DropResult {
    this.useCard('food');
    this.event('food', {}, { dur: DUR.tool, cues: [{ at: DUR.tool * 0.7, sfx: 'tray' }] });
    const arrive = this.walk(this.spot, 'eat', DUR.tool * 0.6);
    const eat = this.event('eat', {}, { dur: DUR.eat, delay: arrive, cues: munch(DUR.eat) });
    this.busyUntil = eat.t0 + eat.dur;
    this.at(eat.t0, () => this.showCaption(md.right.food.anim, DUR.eat));
    this.at(eat.t0 + eat.dur, () => this.changed());
    this.mark('ate', eat.t0 + eat.dur + 0.05);
    return { ok: true, msg: md.right.food.text };
  }

  private giveWater(): DropResult {
    this.useCard('water');
    this.event('water', {}, { dur: DUR.tool, cues: [{ at: DUR.tool * 0.7, sfx: 'bowl' }] });
    const arrive = this.walk(this.spot, 'drink', DUR.tool * 0.6);
    const drink = this.event('drink', {}, { dur: DUR.drink, delay: arrive, cues: lapping(DUR.drink) });
    this.busyUntil = drink.t0 + drink.dur;
    this.mark('drank', drink.t0 + drink.dur + 0.05);
    this.auto = true;
    this.at(drink.t0 + drink.dur, () => this.later());
    return { ok: true, msg: md.right.water.text };
  }

  /** MỘT KHOẢNG THỜI GIAN SAU...: the light dims and brightens three times, the rat walks back and rests; then the
   *  four lines of what happens inside its body, with the droppings after the third and the urine after the fourth */
  private later() {
    this.long = true;
    const ev = this.event('later', {}, { dur: DUR.later, delay: AUTO.later, cues: [{ at: 0, sfx: 'later', dur: DUR.later }] });
    this.at(ev.t0, () => this.showCaption(md.wfw.later, DUR.later));
    this.mark('later', ev.t0 + DUR.later / 6);
    const back = this.walk(this.spot, 'home', ev.t0 + ev.dur - this.tl.now);
    const rest = this.event('rest', {}, { dur: 1.0, delay: back });
    const t0 = rest.t0 + rest.dur;
    this.at(t0, () => {
      L.markDigested(this.s);
      this.flowsShown = 1;
      this.play('page');
      appState.announce(`${app.bodyTitle}. ${app.bodyFlows[0]}`);
      this.changed();
    });
    this.mark('digested', t0 + 0.05);
    for (let i = 1; i < app.bodyFlows.length; i++) {
      this.at(t0 + i * DUR.flowLine, () => {
        this.flowsShown = i + 1;
        this.play('page');
        appState.announce(app.bodyFlows[i]);
        this.changed();
      });
    }
    // after the third line: the droppings; after the fourth: the puddle
    const tw = t0 + 2 * DUR.flowLine + 0.9, tu = t0 + 3 * DUR.flowLine + 0.9;
    this.at(tw, () => {
      L.applyExcrete(this.s, 'waste');
      this.event('waste', {}, { dur: DUR.waste, cues: [{ at: 0.05, sfx: 'plop' }, { at: 0.2, sfx: 'plop', gain: 0.7 }, { at: 0.32, sfx: 'plop', gain: 0.6 }] });
      this.say(md.right.waste.text);
      this.changed();
    });
    this.mark('waste', tw + DUR.waste + 0.1);
    this.at(tu, () => {
      const r = L.applyExcrete(this.s, 'urine');
      this.event('urine', {}, { dur: DUR.urine, cues: [{ at: 0, sfx: 'trickle', dur: DUR.urine }] });
      this.say(md.right.urine.text);
      this.auto = false;
      this.long = false;
      this.changed();
      if (r.finished) this.at(this.tl.now + DUR.urine + 0.8, () => this.finish());
    });
    this.mark('urine', tu + DUR.urine + 0.1);
  }

  private magnify(target: MagTarget): DropResult {
    const see = this.view === 'gas' && this.gasReady;
    this.mag = { target, label: magLabel(target, see) };
    this.play('lens');
    this.look();
    return { ok: true, msg: app.magOn };
  }

  private droppedGas(item: MolId, zone: string | null): DropResult {
    const m = MOLS[item];
    const d = L.decideGas(this.s, m.gas, m.from, gasTo(zone)) as { ok: boolean; msg?: string | null; action?: string };
    if (!d.ok) {
      this.event('float', { id: item }, { dur: DUR.float });
      return { ok: false, msg: this.msg(d.msg) };
    }
    const r = L.applyGas(this.s);
    if (m.gas === 'o2') {
      const ev = this.event('o2', {}, { dur: DUR.o2, cues: [{ at: 0, sfx: 'breathIn', dur: DUR.o2 * 0.8 }, { at: DUR.o2 * 0.85, sfx: 'pop' }] });
      this.busyUntil = ev.t0 + ev.dur;
      this.at(ev.t0, () => this.showCaption(md.resp.o2Path, DUR.o2));
      this.at(ev.t0 + ev.dur, () => this.changed());
      this.mark('o2', ev.t0 + ev.dur + 0.05);
      return { ok: true, msg: md.right.o2.text };
    }
    const ev = this.event('co2', {}, { dur: DUR.co2, cues: [{ at: 0, sfx: 'breathOut', dur: DUR.co2 * 0.8 }] });
    this.busyUntil = ev.t0 + ev.dur;
    this.at(ev.t0, () => this.showCaption(md.resp.co2Path, DUR.co2));
    this.mark('co2', ev.t0 + ev.dur + 0.05);
    this.at(ev.t0 + ev.dur, () => {
      this.changed();
      if (r.airDone) appState.announce(`${md.airDone.mark} ${md.airDone.text}`);
      if (r.finished) this.after(0.6, () => this.finish());
    });
    return { ok: true, msg: md.right.co2.text };
  }

  // ------------------------------------------------------------------ the end
  private finish() {
    this.mag = null;
    let delay = 0;
    if (this.view === 'gas') {
      this.leaveGas();
      delay = DUR.view;
    }
    this.view = 'results';
    const ev = this.event('finish', {}, { dur: DUR.finish, delay, cues: [{ at: 0, sfx: 'finish' }, ...hops(), { at: 0.4, sfx: 'flow', dur: DUR.finish - 0.6 }] });
    this.mark('finish', ev.t0 + 0.7);
    this.mark('streams', ev.t0 + 3.2);
    this.mark('results', ev.t0 + Math.max(MOVE.glide, 1.5) + 0.3);
    this.mark('streamsEnd', ev.t0 + ev.dur + 0.05);
    this.at(ev.t0, () => {
      this.done = true;
      this.streams = true;
      this.long = true;
      this.look();
      this.showCaption(md.finish.title, 3.5);
      appState.announce(`${md.finish.title} ${md.finish.sub}`);
      this.changed();
    });
    this.at(ev.t0 + ev.dur, () => {
      this.streams = false;
      this.long = false;
    });
    this.changed();
  }

  /** XEM LẠI TƯƠNG TÁC / XEM LẠI: the six exchanges one after another, each with its sentence over the rat */
  replay() {
    if (!this.done) return;
    const gen = ++this.gen;
    if (this.paused) this.togglePause();
    this.mag = null;
    if (this.view !== 'results') {
      this.view = 'results';
      this.look();
    }
    this.streams = false;
    this.long = false;
    this.replaying = true;
    const ev = this.event('replay', { gen }, { dur: FLOWS.length * DUR.seg, cues: FLOWS.map((f, i) => ({ at: i * DUR.seg, sfx: 'flow', dur: DUR.seg - 0.5 })) });
    FLOWS.forEach((f, i) => {
      this.mark('replay' + i, ev.t0 + i * DUR.seg + DUR.seg / 2);
      this.at(ev.t0 + i * DUR.seg, () => {
        if (gen !== this.gen) return;
        this.replayAt = i;
        appState.announce(SENTENCE[f]);
      });
    });
    this.at(ev.t0 + ev.dur, () => {
      if (gen !== this.gen) return;
      this.replayAt = -1;
      this.replaying = false;
    });
    this.play('click');
    this.changed();
  }
  /** DỪNG / TIẾP TỤC of the replay */
  pauseReplay() {
    if (!this.replaying && !this.paused) return;
    this.togglePause();
  }

  // ------------------------------------------------------------------ helpers
  private useCard(id: string) {
    if (!this.usedCards.includes(id)) this.usedCards = [...this.usedCards, id];
  }
  private mark(name: string, t: number) {
    this.marks[name] = t;
  }

  protected build3D(ctx: BuildContext) {
    this.view3 = new Scene4(ctx.kits);
    return this.view3.group;
  }
  protected update3D(t: number) {
    this.view3?.show(t, this.tl);
  }
  protected restart() {
    this.s = L.initialState();
    this.view = 'table';
    this.mag = null;
    this.gasReady = false;
    this.flowsShown = 0;
    this.done = false;
    this.streams = false;
    this.replayAt = -1;
    this.replaying = false;
    this.auto = false;
    this.busyUntil = 0;
    this.spot = 'home';
    this.usedCards = [];
    this.gen++;
    this.marks = {};
  }
  protected extraState() {
    return {
      logic: JSON.parse(JSON.stringify(this.s)), view: this.view, mag: this.mag?.target ?? null, gasReady: this.gasReady,
      flows: this.flowsShown, done: this.done, streams: this.streams, replayAt: this.replayAt, auto: this.auto, spot: this.spot,
      used: [...this.usedCards],
    };
  }
  override moments() {
    return { ...this.marks };
  }
}

/** the rat eating: small bites */
function munch(d: number): Cue[] {
  const out: Cue[] = [];
  for (let t = 0.2; t < d - 0.2; t += 0.32) out.push({ at: t, sfx: 'nibble', gain: 0.7 + 0.3 * Math.sin(t * 7) ** 2 });
  return out;
}
/** the rat drinking: quick laps */
function lapping(d: number): Cue[] {
  const out: Cue[] = [];
  for (let t = 0.2; t < d - 0.2; t += 0.22) out.push({ at: t, sfx: 'lap', gain: 0.7 + 0.3 * Math.cos(t * 5) ** 2 });
  return out;
}
/** three small hops at the end */
function hops(): Cue[] {
  return [0, 1, 2].map((i) => ({ at: ((i + 1) / 3) * DUR.hop - 0.02, sfx: 'pad', gain: 0.8 }));
}
