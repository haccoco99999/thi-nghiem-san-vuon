// Experiment 2 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp2.js) decides every drop and every
// choice; this file turns its answers into events on the experiment clock (the scene reads them), messages, the
// camera's place (the table, the close-up of a leaf, the soil cut open) and the side panel's state.
import { tick } from 'svelte';
import { Lab, type Cue, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { focusIsFree } from '$lib/core/drag';
import { SFX } from '$lib/core/sfx';
import type { BuildContext, StageHost } from '$lib/core/stage-host';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp2';
import * as L from '$lib/logic/exp2.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import { AT, DUR, lastEv, lookAt, Scene2, type Look, type Part, type View } from './scene';
import { CLOSE_AT, POT_R, SOIL_Y } from './models';
import { ICONS } from './icons';
import { EXTRA } from './texts';
import { SOUNDS } from './sounds';
import {
  SUBS, TOOLS, doneCount, draggableGases, initialState, magKey, nextText, parseGas, rightKey, taskText, zoneIds,
  type Process, type State, type Sub, type Tool, type Topic,
} from './rules';

const md = TEXT.md, app = TEXT.app;
const Y = TABLE_Y;
type V3 = [number, number, number];
const around = (c: V3, h: V3): Box => [[c[0] - h[0], c[1] - h[1], c[2] - h[2]], [c[0] + h[0], c[1] + h[1], c[2] + h[2]]];
/** the places things are dropped on and clicked (the spot's own frame) */
const BOX: Record<string, Box> = {
  table: [[-1.3, Y - 0.02, -0.75], [1.3, Y + 0.55, 0.75]],
  plant: [[-0.24, Y, -0.24], [0.24, SOIL_Y + 0.47, 0.24]],
  soil: [[-POT_R - 0.01, Y, -POT_R], [POT_R + 0.01, SOIL_Y + 0.02, POT_R]],
  stem: [[-0.03, SOIL_Y + 0.005, -0.03], [0.04, SOIL_Y + 0.12, 0.03]],
  crown: [[-0.2, SOIL_Y + 0.12, -0.2], [0.2, SOIL_Y + 0.47, 0.2]],
  leafClose: around(CLOSE_AT, [0.065, 0.035, 0.065]),
  air: around(CLOSE_AT, [0.32, 0.2, 0.25]),
  box: [[-0.25, Y, -0.25], [0.25, Y + 0.84, 0.25]],
};
/** the parts to click (in Tab order leaf, stem, soil: each button lies over the one before it). Seen from above, the
 *  back of the soil and the lowest leaves lie over the bare stem: the soil's button keeps to the front half of the pot
 *  and the leaves' to the crown above the stem, so the middle of every button is its own */
const HOT: Record<'leaf' | 'stem' | 'soil', Box> = {
  leaf: [[-0.2, SOIL_Y + 0.15, -0.2], [0.2, SOIL_Y + 0.47, 0.2]],
  stem: [[-0.03, SOIL_Y + 0.005, -0.03], [0.04, SOIL_Y + 0.11, 0.03]],
  soil: [[-POT_R - 0.01, Y, -0.02], [POT_R + 0.01, SOIL_Y + 0.02, POT_R]],
};
/** the cut face of the soil, where the roots show */
const ROOT_AREA: V3[] = [[-0.2, Y + 0.02, 0], [0.2, Y + 0.02, 0], [-0.2, SOIL_Y + 0.08, 0], [0.2, SOIL_Y + 0.08, 0], [-0.2, Y + 0.02, 0.2], [0.2, SOIL_Y + 0.08, 0.2]];
const cube = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): V3[] =>
  [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z): V3 => [x, y, z])));

/** the camera's place for each view */
function viewFraming(view: View, synth: boolean): Framing {
  if (synth && view === 'table') return { shot: localShot(2, { target: [0, Y + 0.42, 0], dist: 2.1, elev: 0.36 }), area: localPoints(2, cube(-0.42, 0.42, Y, Y + 0.86, -0.25, 0.3)), margin: 0.04 };
  if (view === 'leaf') {
    // the area reaches below the leaf, so the leaf and its molecules sit higher in the view: above the band at the
    // bottom where the toasts pile up, on a screen tall enough
    const c = CLOSE_AT;
    return { shot: localShot(2, { target: c, dist: 1.0, elev: 0.72, side: 0.25, fov: 24 }), area: localPoints(2, cube(c[0] - 0.27, c[0] + 0.27, c[1] - 0.2, c[1] + 0.2, c[2] - 0.1, c[2] + 0.1)), margin: 0.03 };
  }
  if (view === 'root') return { shot: localShot(2, { target: [0, Y + 0.17, 0.06], dist: 1.2, elev: 0.16, fov: 26 }), area: localPoints(2, ROOT_AREA), margin: 0.05 };
  return { shot: localShot(2, { target: [0, Y + 0.36, 0], dist: 2.0, elev: 0.5 }), area: localPoints(2, cube(-0.45, 0.45, Y, Y + 0.78, -0.25, 0.36)), margin: 0.05 };
}

/** focus never falls to the page: when the control that had it has gone or is hidden (the sheet went down), or it
 *  rests on the side panel's task line, the first of these places that shows takes it; else the sheet's handle (an
 *  upright phone), else the task line */
async function refocus(...places: string[]) {
  if (typeof document === 'undefined') return;
  await tick();
  const a = document.activeElement as HTMLElement | null;
  if (!focusIsFree() && a && a.getClientRects().length) return;
  for (const sel of [...places, '.panel .handle', '.panel .task']) {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el || !el.getClientRects().length) continue;
    el.focus();
    if (document.activeElement === el) return;
  }
}

export class Exp2Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s: State = initialState();
  private view3: Scene2 | null = null;
  private drawnAt = -1;
  private unwatch: (() => void) | null = null;
  /** where the camera is: the table, the close-up of a leaf, the soil cut open */
  view = $state<View>('table');
  /** TƯƠNG TÁC TỔNG HỢP is on (all the flows at once), and whether it has been opened before */
  synth = $state(false);
  seenSynth = $state(false);
  /** the part under the magnifier (its round close-up window is open) */
  mag = $state<Part | null>(null);
  /** how fresh the plant looks (it catches up with the logic when each part's animation ends) */
  private shownFresh = 0;
  /** the process's move the scene shows (the leaf's molecules come in as the first move ends) */
  private shownStep = 0;
  /** when the camera goes back to the table after both processes (for moments(): it is no event of the timeline) */
  private backAt = 0;

  constructor() {
    super(2, TEXT);
  }

  /** the logic's state, a copy at each change (the logic changes its object in place) */
  get state(): State {
    void this.rev;
    return { ...this.s, resp: { ...this.s.resp }, photo: { ...this.s.photo } };
  }
  get placed() {
    void this.rev;
    return this.s.placed;
  }
  get finished() {
    void this.rev;
    return this.s.finished;
  }
  topicState(t: Topic) {
    void this.rev;
    return L.topicState(this.s, t) as 'locked' | 'done' | 'active' | 'open';
  }
  subState(n: Sub) {
    void this.rev;
    return L.subState(this.s, n) as 'open' | 'active' | 'done';
  }
  get topic(): Topic | null {
    void this.rev;
    return this.s.topic;
  }
  get next(): Topic | null {
    void this.rev;
    return L.nextTopic(this.s) as Topic | null;
  }
  get nextText() {
    void this.rev;
    return nextText(this.s);
  }
  /** the molecules over the close-up the student can drag (none away from the leaf) */
  get gases(): string[] {
    void this.rev;
    if (this.view !== 'leaf' || this.s.topic !== 'air' || this.synth) return [];
    return draggableGases(this.s).filter((id) => id.endsWith('env') || this.shownStep === 1);
  }
  get fresh() {
    void this.rev;
    return this.shownFresh;
  }

  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return L.stepStates(this.s) as StepState[];
  }
  get tray(): TrayCard[] {
    void this.rev;
    return TOOLS.map((id) => ({ id, label: md.tray[id], icon: ICONS[id], used: id === 'pot' ? this.s.placed : id === 'water' ? this.s.water : id === 'minerals' ? this.s.minerals : false }));
  }
  get task(): string {
    void this.rev;
    return taskText(this.s);
  }
  get scene(): string {
    void this.rev;
    if (!this.s.placed) return SHARED.scene.empty;
    const things: string[] = [md.tray.pot];
    if (this.s.box) things.push(md.tray.box);
    let out = fmt(SHARED.scene.onTable, things.join(', '));
    if (!this.s.water) out += ' ' + app.soilDry;
    if (this.view !== 'table') out += ` ${md.modes[this.view === 'leaf' ? 'leaf' : 'root']}.`;
    return out;
  }
  /** a molecule's name says where it is (a gas in the leaf and the same gas in the air are two buttons) */
  label(item: string) {
    const g = parseGas(item);
    return g ? `${md.gas[g.gas]}, ${g.from === 'leaf' ? md.parts.leaf.tag : EXTRA.env}` : super.label(item);
  }

  zonesFor(item: string): Zone[] {
    void this.rev;
    const close = this.view === 'leaf';
    return zoneIds(item, this.s.placed).map((id): Zone => {
      switch (id) {
        case 'env': return { id, name: EXTRA.env, box: BOX.air, rank: 0, label: 'top' };
        case 'leaf': return { id, name: md.parts.leaf.tag, box: close ? BOX.leafClose : BOX.crown, rank: 1 };
        case 'stem': return { id, name: md.parts.stem.tag, box: BOX.stem, rank: 2 };
        case 'soil': return { id, name: app.zoneSoil, box: BOX.soil, rank: 1, label: 'bottom' };
        case 'plant': return { id, name: md.tray.pot, box: BOX.plant, rank: 1 };
        default: return { id, name: SHARED.zones.observe, box: BOX.table, rank: 0, label: 'bottom' };
      }
    });
  }
  hotspots(): Hotspot[] {
    void this.rev;
    if (!this.s.placed || this.synth || this.view === 'leaf') return [];
    if (this.s.box) return [{ id: 'box', name: app.idleBox, box: BOX.box, activate: () => this.liftBox() }];
    return (['leaf', 'stem', 'soil'] as const).map((id) => ({ id, name: md.parts[id].tag, box: HOT[id], activate: () => this.part(id) }));
  }
  infoTitle(id: string) {
    return md.parts[id as Part]?.tag ?? '';
  }
  framing() {
    return viewFraming(this.view, this.synth);
  }

  // ------------------------------------------------------------------ the camera and the look of the scene
  /** what the scene shows from now on (the scene eases into it) */
  private look(delay = 0) {
    const s = this.s, v = this.view, p = s.process;
    const look: Look = {
      view: v, light: v === 'leaf' && p ? (p === 'resp' ? 'dark' : 'sun') : 'day', cut: v === 'root' || s.topic === 'water' || this.synth,
      fresh: this.shownFresh, process: p, step: p ? s[p].step : 0, synth: this.synth,
    };
    this.shownStep = look.step;
    this.event('look', look, { dur: DUR.look, delay });
  }
  private goTo(view: View, synth = false) {
    const moved = view !== this.view || synth !== this.synth;
    this.view = view;
    this.synth = synth;
    this.look();
    if (moved) this.host?.go(this.framing(), 'glide');
  }
  /** a part of the plant clicked: what it is (the soil also turns the camera to the roots) */
  part(id: Part) {
    if (id === 'soil' && this.view !== 'root') this.goTo('root');
    this.play('page');
    this.dialog = { kind: 'info', id };
    this.changed();
  }
  /** VỀ BÀN QUAN SÁT (its button goes away: the focus goes to the soil it came from, or to what is being done in the
   *  side panel) */
  backToTable() {
    const fromRoot = this.view === 'root' && !this.synth, s = this.s;
    this.play('click');
    this.goTo('table');
    this.changed();
    const topic = s.topic && L.topicState(s, s.topic) === 'active' ? `[data-topic="${s.topic}"]` : this.nextPlace();
    void refocus(...(fromRoot ? ['[data-hotspot="soil"]'] : []), ...(s.process ? [`[data-sub="${s.process}"]`] : []), topic);
  }
  /** the side panel's place to go on with: the topic pointed at next, or the results */
  private nextPlace() {
    const n = L.nextTopic(this.s) as Topic | null;
    return n ? `[data-topic="${n}"]` : this.s.finished ? '#e2-finish' : 'button.topic';
  }
  private putMagAway(sound = true) {
    if (!this.mag) return;
    this.event('mag', { target: null, was: this.mag }, { dur: DUR.mag });
    this.mag = null;
    if (sound) this.play('click');
  }
  /** the magnifier's round window clicked: it goes back to the tray (and the focus to its card) */
  closeMag() {
    this.putMagAway();
    this.changed();
    void refocus('[data-card="magnifier"]');
  }
  /** the box lifts off the plant (after `delay`: it is still going on) */
  private boxUp(delay = 0) {
    if (!L.liftBox(this.s)) return false;
    this.event('box', { on: false }, { dur: DUR.box, delay, cues: [{ at: 0, sfx: 'lift', dur: 0.6 }] });
    return true;
  }
  /** the box may not stay on the plant: a topic is being done, or the camera is close to a leaf or the roots */
  private get boxAway() {
    return (!!this.s.topic && L.topicState(this.s, this.s.topic) === 'active') || this.view !== 'table';
  }
  /** the box clicked: it is lifted (its button goes away, the focus goes to its card) */
  liftBox() {
    if (!this.boxUp()) return;
    this.say(app.boxLifted);
    this.look();
    this.changed();
    void refocus('[data-card="box"]');
  }

  // ------------------------------------------------------------------ the side panel's buttons
  chooseTopic(t: Topic) {
    const st = L.topicState(this.s, t);
    if (st === 'locked') {
      this.play('wrong');
      this.say(md.msg.potOff);
      return;
    }
    if (st === 'done') {
      this.play('wrong');
      this.say(app.alreadyDone);
      return;
    }
    L.selectTopic(this.s, t);
    this.play('click');
    // the box lifts itself, so it never hides the leaves or the roots (the logic leaves this to the screen)
    this.boxUp();
    this.putMagAway(false);
    this.goTo(t === 'air' ? 'leaf' : 'table');
    this.changed();
  }
  chooseSub(n: Sub) {
    if (L.subState(this.s, n) === 'done') {
      this.play('wrong');
      this.say(app.alreadyDone);
      return;
    }
    const ok = n === 'resp' || n === 'photo' ? L.selectProcess(this.s, n) : L.selectPart(this.s, n);
    if (!ok) return;
    this.play(n === 'resp' ? 'dim' : n === 'photo' ? 'bright' : 'click');
    this.putMagAway(false);
    // upright phones: the sheet goes down, so the leaf or the soil is free to work on
    this.sheetOpen = false;
    if (n === 'resp' || n === 'photo') {
      this.view = 'table';
      this.goTo('leaf');
    } else this.goTo('table');
    this.changed();
    // (the button pressed went down with the sheet)
    void refocus();
  }
  /** TƯƠNG TÁC TỔNG HỢP (and XEM LẠI …): every flow at once */
  synthesis() {
    if (!L.canOpenSynthesis(this.s)) return;
    this.play('click');
    this.putMagAway(false);
    this.seenSynth = true;
    this.sheetOpen = false;
    this.view = 'leaf';
    this.goTo('table', true);
    this.showCaption(md.flows.soilFlow, 3);
    this.changed();
    void refocus();
  }

  // ------------------------------------------------------------------ drops
  protected dropped(item: string, zone: string | null): DropResult {
    const g = parseGas(item);
    if (g) return this.gasMove(g.gas, g.from, zone);
    const d = L.decideTool(this.s, item, zone) as { ok: boolean; msg?: string | null; action?: string; target?: Part };
    if (!d.ok || !d.action) return { ok: false, msg: this.msg(d.msg) };
    switch (d.action) {
      case 'place': {
        L.applyTool(this.s, 'place');
        this.event('pot', {}, { dur: DUR.pot, cues: [{ at: AT.land * DUR.pot, sfx: 'claypot' }, { at: DUR.pot, sfx: 'claypot', gain: 0.25 }] });
        return { ok: true, msg: md.placed };
      }
      case 'magnify': {
        const target = d.target as Part;
        this.event('mag', { target, was: this.mag }, { dur: DUR.mag, cues: [{ at: 0.1, sfx: 'lens' }] });
        this.mag = target;
        return { ok: true, msg: app[magKey(target)] };
      }
      case 'box': {
        L.applyTool(this.s, 'box');
        this.putMagAway(false);
        this.event('box', { on: true }, { dur: DUR.box, cues: [{ at: 0.92 * DUR.box, sfx: 'box' }] });
        this.look();
        // a topic is being done, or a part is seen close up: it lifts itself at once, so it never hides the leaves or
        // the roots (the drop is said with SHARED.placedAt; app.boxOn would ask to click it)
        if (this.boxAway) {
          this.boxUp(DUR.box);
          this.after(DUR.box, () => this.say(app.boxLifted));
          return { ok: true, msg: null };
        }
        return { ok: true, msg: app.boxOn };
      }
      default:
        return this.feed(d.action as 'water' | 'minerals');
    }
  }
  /** water or minerals into the soil: the tool's animation, then the beads rise from the roots to the leaves */
  private feed(kind: 'water' | 'minerals'): DropResult {
    const out = L.applyTool(this.s, kind);
    const cues: Cue[] = kind === 'water'
      ? [{ at: AT.pour[0] * DUR.water, sfx: 'pour', dur: (AT.pour[1] - AT.pour[0]) * DUR.water, pan: -0.2 }]
      : [{ at: AT.tip[0] * DUR.minerals + 0.1, sfx: 'granules', dur: (AT.tip[1] - AT.tip[0]) * DUR.minerals, pan: 0.2 }];
    this.event(kind, {}, { dur: DUR[kind], cues });
    const beads = this.event('beads', { kind }, { dur: DUR.beads, delay: DUR[kind] * 0.6, cues: [{ at: 0, sfx: 'rise', dur: 2.4 }] });
    this.at(beads.t0, () => this.showCaption(md.wm.arrow, 3));
    this.at(beads.t0 + beads.dur, () => this.grown(out.finished));
    return { ok: true, msg: kind === 'water' ? md.wm.waterRight : md.wm.mineralsRight };
  }
  /** a part's animation has ended: the plant looks fresher; at the very end, the finish */
  private grown(finished: boolean) {
    this.shownFresh = doneCount(this.s);
    this.look();
    if (finished) {
      this.showCaption(md.finish.mark, 3);
      this.play('finish');
      if (this.view !== 'table') this.goTo('table');
    }
    this.changed();
    // (the molecules went with the close-up: a focus on them goes to the results)
    if (finished) void refocus(this.nextPlace());
  }
  private gasMove(gas: 'o2' | 'co2', from: 'env' | 'leaf', zone: string | null): DropResult {
    const to = zone === 'leaf' || zone === 'env' ? zone : 'off';
    const d = L.decideGas(this.s, gas, from, to) as { ok: boolean; msg?: string | null };
    // a wrong move: it floats back with the logic's message (none when it is dropped where it was or off the leaf and
    // the air: a null key shows nothing)
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    const p = this.s.process as Process, step = this.s[p].step, key = rightKey(p, step);
    const out = L.applyGas(this.s);
    this.event('gas', { gas, from, to, fresh: this.shownFresh }, { dur: DUR.gas, cues: [{ at: 0.05, sfx: to === 'leaf' ? 'gasIn' : 'gasOut' }] });
    this.showCaption(md.right[key].arrow, 3);
    if (out.processDone) {
      this.at(this.tl.now + DUR.gas, () => this.grown(out.finished));
      // both processes seen: back to the whole plant (the molecules go, and a focus on them to the next topic)
      if (out.airDone) this.backAt = this.tl.now + DUR.gas + 1.4;
      if (out.airDone) this.after(DUR.gas + 1.4, () => {
        if (this.view !== 'leaf' || this.s.process || this.synth) return;
        this.goTo('table');
        this.changed();
        void refocus(this.nextPlace());
      });
    } else this.at(this.tl.now + DUR.gas * 0.8, () => { this.look(); this.changed(); });
    return { ok: true, msg: md.right[key].text };
  }

  // ------------------------------------------------------------------ the stage
  protected build3D(ctx: BuildContext) {
    this.view3 = new Scene2(ctx.kits);
    return this.view3.group;
  }
  protected update3D(t: number) {
    this.view3?.show(t, this.tl);
  }
  override attach(host: StageHost) {
    super.attach(host);
    this.unwatch?.();
    // for the browser tests (moments().drawn): the time of the last picture drawn (viewers run after each)
    this.unwatch = host.watch(() => { this.drawnAt = this.tl.at(host.now()); });
  }
  override destroy() {
    this.unwatch?.();
    this.unwatch = null;
    super.destroy();
  }
  /** molecules floating by the leaf, gases drifting in the box, the flows of the synthesis */
  protected ambient(t: number) {
    const { cur } = lookAt(this.tl, t), box = lastEv<{ on: boolean }>(this.tl, 'box', t);
    return (cur.view === 'leaf' && !cur.synth) || cur.synth || !!box?.data.on || cur.light === 'sun';
  }
  protected restart() {
    this.s = initialState();
    this.view = 'table';
    this.synth = false;
    this.seenSynth = false;
    this.mag = null;
    this.shownFresh = 0;
    this.shownStep = 0;
    this.backAt = 0;
  }
  protected extraState() {
    return { logic: JSON.parse(JSON.stringify(this.s)), view: this.view, synth: this.synth, seenSynth: this.seenSynth, mag: this.mag, fresh: this.shownFresh };
  }
  /** for the browser tests: when everything started so far has finished (the last animation, the camera's glide) */
  override moments() {
    const look = lastEv(this.tl, 'look', Infinity);
    const settled = Math.max(this.tl.end, look ? look.t0 + MOVE.glide : 0, this.backAt) + 0.15;
    // drawn: the time of the last picture the scene was set for (a busy software GPU lags behind the virtual clock)
    const out: Record<string, number> = { settled, drawn: this.drawnAt };
    const beads = lastEv(this.tl, 'beads', Infinity), gas = lastEv(this.tl, 'gas', Infinity);
    if (beads) out.beads = beads.t0 + beads.dur * 0.45;
    if (gas) out.gas = gas.t0 + gas.dur * 0.5;
    return out;
  }
}

export { SUBS };
