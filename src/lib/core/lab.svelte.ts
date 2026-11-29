// The lab screen's controller, shared by the eight experiments. An experiment extends Lab with its logic module
// (APPENDIX A), its texts (APPENDIX B) and its 3D scene; the shared interface (tray, drop zones, side panel, progress,
// toasts, caption, dialogs) reads only what is declared here. The logic state changes only in the experiment's
// handlers, at the moment the student acts; what follows is a list of events on the experiment clock (clock.ts), and
// the 3D scene is a pure function of (logic state, events, time).
import type { Component } from 'svelte';
import { SHARED, fmt } from '../content/shared';
import { app } from './app.svelte';
import { resolveMsg, type MsgVars } from './messages';
import { Timeline, type Ev } from './clock';
import { reducedMotion } from './motion';
import * as audio from './audio';
import { SFX, type Sfx, type SfxOpts } from './sfx';
import type { BuildContext, StageHost } from './stage-host';
import type { Motion } from '../world/garden';
import type { Framing } from '../world/rig';
import { hitBox, localRay, type Box, type V3 } from '../world/pick';

export type StepState = 'locked' | 'open' | 'active' | 'done';
export type TrayCard = { id: string; label: string; icon: string; used?: boolean };
/** a place something can be dropped: a box in the spot's own frame; rank: the higher wins where boxes overlap;
 *  label: the edge its name shows on first (the top of the box by default; DropZones moves it where it would cover
 *  another name or something over the 3D view) */
/** short: the label shown over the scene where the whole name would not fit (the name stays the button's name) */
export type Zone = { id: string; name: string; short?: string; box: Box; rank?: number; label?: 'top' | 'bottom' };
/** a thing in the scene that can be clicked (a keyboard button lies over it) */
export type Hotspot = { id: string; name: string; box: Box; activate: () => void };
export type DropResult = { ok: boolean; msg?: string | null };
export type Toast = { id: number; text: string };
export type DialogState = { kind: 'help' } | { kind: 'reset' } | { kind: 'info'; id: string } | null;
/** a sound of the experiment's catalog (sfx) `at` seconds into an event: a pot landing, water starting to pour */
export type Cue = SfxOpts & { at: number; sfx: string };
/** sound: a cue at the event's start; cues: any number of them */
export type EventOpts = { dur?: number; delay?: number; sound?: string; cues?: Cue[]; done?: () => void };

const TOAST_MIN = 4500, TOAST_PER_CHAR = 55;
/** a cue is handed to the audio clock this long before its moment, so it sounds exactly then and not at the next
 *  frame; one that comes later than STALE (the tab was hidden) is left out */
const CUE_AHEAD = 0.05, CUE_STALE = 0.25;
/** a step opens with a sound after the move that opened it */
const STEP_AFTER = 0.75;

export abstract class Lab {
  readonly n: number;
  readonly text: any;
  /** bumped whenever the logic state changes: everything derived from the logic state reads it */
  rev = $state(0);
  toasts = $state<Toast[]>([]);
  /** the last message, kept in the side panel after its toast has gone */
  message = $state('');
  /** a large caption for big moments ("14 NGÀY SAU") */
  caption = $state('');
  /** pick and place: the tray card picked with a click, a tap or the keyboard */
  picked = $state<string | null>(null);
  /** the tray card being dragged, and the lit zone under the pointer */
  dragging = $state<string | null>(null);
  hover = $state<string | null>(null);
  dialog = $state<DialogState>(null);
  /** upright phones: whether the bottom sheet is open */
  sheetOpen = $state(false);
  /** a long automatic sequence runs (fast forward, replay): it shows TẠM DỪNG / TIẾP TỤC */
  long = $state(false);
  paused = $state(false);
  /** the stage is ready: the tray can be used */
  ready = $state(false);
  host: StageHost | null = null;
  readonly tl: Timeline;
  /** the sounds: the shared ones (core/sfx.ts); an experiment adds those of its materials */
  readonly sfx: Record<string, Sfx> = SFX;
  protected group: any = null;
  private buildCtx: BuildContext | null = null;
  private stepsSeen: StepState[] | null = null;
  private raf = 0;
  private toastIds = 0;
  private toastTimers = new Map<number, number>();
  private captionTimer = 0;

  constructor(n: number, text: any) {
    this.n = n;
    this.text = text;
    this.tl = new Timeline(() => this.host?.now() ?? 0);
  }

  // ------------------------------------------------------------------ what an experiment provides
  abstract readonly stepNames: readonly string[];
  abstract readonly steps: StepState[];
  abstract readonly tray: TrayCard[];
  /** the current task sentence (side panel; the closed bottom sheet) */
  abstract readonly task: string;
  /** one or two sentences telling what the 3D view shows ("Mô tả cảnh") */
  abstract readonly scene: string;
  /** the help lines (TEXT.expN.app.help, or the default help) */
  get help(): readonly string[] {
    return this.text.app?.help ?? SHARED.defaultHelp;
  }
  /** the places an item can be put now (they light up while it is dragged or picked); the logic decides whether it
   *  is the right place, so wrong drops stay possible with the keyboard too and the light never gives the answer */
  abstract zonesFor(item: string): Zone[];
  /** the student dropped an item on a zone (null: on the scene, on no zone): call the logic, add the events */
  protected abstract dropped(item: string, zone: string | null): DropResult;
  /** things in the scene the student can click */
  hotspots(): Hotspot[] {
    return [];
  }
  /** the camera's framing at the start of the experiment */
  abstract framing(): Framing;
  /** build the experiment's objects (everything it will ever show, hidden until needed, so the stage compiles every
   *  material behind its loading state) and return the group that holds them; once, and again at every reset */
  protected abstract build3D(ctx: BuildContext): any;
  /** set the scene for experiment time t from (logic state, events, t); called many times per frame */
  protected abstract update3D(t: number): void;
  /** gentle motion that never stops (breathing, floating molecules); stopped under reduced motion */
  protected ambient(_t: number): boolean {
    return false;
  }
  /** a fresh logic state (initialState()) and any experiment fields that go with it (the 3D objects are built
   *  again after it) */
  protected abstract restart(): void;
  /** the title and the body of an information dialog */
  infoTitle(_id: string): string {
    return '';
  }

  // ------------------------------------------------------------------ the stage
  attach(host: StageHost) {
    this.host = host;
    this.tl.clear();
    this.stepsSeen = [...this.steps];
    this.ready = true;
  }
  /** after every stage creation: the objects are built once and moved to the new stage */
  onBuild(ctx: BuildContext) {
    this.buildCtx = ctx;
    this.group ??= this.build3D(ctx);
    ctx.handles.extras.add(this.group);
    ctx.handles.extraUpdate = (t: number) => this.update3D(this.tl.at(t));
    ctx.handles.extraMotion = (t: number) => this.motion(t);
  }
  motion(t: number): Motion {
    if (this.tl.paused) return 'none';
    const te = this.tl.at(t);
    if (this.tl.busy(te)) return 'active';
    return !reducedMotion() && this.ambient(te) ? 'ambient' : 'none';
  }
  /** the logic state changed: the interface reads it again and the stage draws again */
  changed() {
    this.rev++;
    this.watchSteps();
    this.host?.invalidate(true);
  }
  /** a step that opens gets a sound (the last one is the end of the experiment, which has its own) */
  private watchSteps() {
    const was = this.stepsSeen, now = [...this.steps];
    this.stepsSeen = now;
    if (was && now.some((s, i) => i < now.length - 1 && was[i] === 'locked' && s !== 'locked')) this.after(STEP_AFTER, () => this.play('step'));
  }

  // ------------------------------------------------------------------ events and the main loop
  /** an animation on the experiment clock; `done` runs in the main loop when it ends (a logic call, a panel) */
  event<D>(type: string, data: D, o: EventOpts = {}): Ev<D> {
    const ev = this.tl.add(type, data, o.dur ?? 0, o.delay ?? 0);
    if (o.sound) this.cue(ev.t0, { sfx: o.sound });
    for (const c of o.cues ?? []) this.cue(ev.t0 + c.at, c);
    if (o.done) this.tl.when(ev.t0 + ev.dur, o.done);
    this.loop();
    this.host?.invalidate(true);
    return ev;
  }
  /** run fn in the main loop once experiment time reaches t */
  at(t: number, fn: () => void) {
    this.tl.when(t, fn);
    this.loop();
  }
  /** run fn in the main loop after `delay` seconds of experiment time */
  after(delay: number, fn: () => void) {
    this.at(this.tl.now + delay, fn);
  }
  /** a sound of the catalog, now (or `delay` seconds later); nothing while the sound is off */
  play(name: string, o: audio.PlayOpts = {}) {
    const fn = this.sfx[name];
    if (fn) audio.play(this, fn, o);
  }
  /** a sound at experiment time `at` (it waits while the experiment is paused) */
  cue(at: number, c: SfxOpts & { sfx: string }) {
    this.tl.when(at - CUE_AHEAD, () => {
      const late = this.tl.now - at;
      if (late <= CUE_STALE) this.play(c.sfx, { pan: c.pan, gain: c.gain, dur: c.dur, delay: Math.max(0, -late) });
    });
    this.loop();
  }
  private loop() {
    if (!this.raf && !this.paused && typeof requestAnimationFrame !== 'undefined') this.raf = requestAnimationFrame(this.tick);
  }
  private tick = () => {
    this.raf = 0;
    if (this.tl.tick()) this.loop();
  };
  togglePause() {
    if (this.paused) {
      this.tl.resume();
      this.paused = false;
      this.loop();
    } else {
      this.tl.pause();
      this.paused = true;
    }
    this.host?.invalidate(true);
  }

  // ------------------------------------------------------------------ messages
  /** the text for a logic key (md.msg, then md.prompt, then app); null shows nothing */
  msg(key: string | null | undefined, vars?: MsgVars) {
    return resolveMsg(this.n, this.text, key, vars);
  }
  /** a message: a soft toast, announced, and kept in the side panel */
  say(text: string | null | undefined) {
    if (!text) return;
    this.message = text;
    this.toast(text);
  }
  toast(text: string) {
    const id = ++this.toastIds;
    const drop = this.toasts.slice(0, Math.max(0, this.toasts.length - 2));
    for (const t of drop) this.dismiss(t.id);
    this.toasts = [...this.toasts, { id, text }];
    app.announce(text);
    this.holdToast(id, false);
  }
  /** keep a toast while the pointer or the focus is on it; let it go again after */
  holdToast(id: number, hold: boolean) {
    clearTimeout(this.toastTimers.get(id));
    this.toastTimers.delete(id);
    const t = this.toasts.find((x) => x.id === id);
    if (!t || hold) return;
    this.toastTimers.set(id, window.setTimeout(() => this.dismiss(id), Math.max(TOAST_MIN, t.text.length * TOAST_PER_CHAR)));
  }
  dismiss(id: number) {
    clearTimeout(this.toastTimers.get(id));
    this.toastTimers.delete(id);
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }
  showCaption(text: string, seconds = 0) {
    clearTimeout(this.captionTimer);
    this.caption = text;
    app.announce(text);
    if (seconds > 0) this.captionTimer = window.setTimeout(() => (this.caption = ''), seconds * 1000);
  }

  // ------------------------------------------------------------------ dropping, picking
  label(item: string) {
    return this.tray.find((c) => c.id === item)?.label ?? item;
  }
  /** both ways of moving a card end here: the drag (drag.ts) and pick and place */
  drop(item: string, zone: string | null): DropResult {
    const r = this.dropped(item, zone);
    if (!r.ok) this.play('wrong');
    if (r.msg) this.say(r.msg);
    // a drop the logic answers without words still needs one for screen readers (the picture shows it to the others)
    else if (r.ok && zone) {
      const where = this.zonesFor(item).find((z) => z.id === zone)?.name;
      if (where) app.announce(fmt(SHARED.placedAt, this.label(item), where));
    }
    this.changed();
    return r;
  }
  pick(item: string) {
    if (!this.ready) return;
    if (this.picked === item) return this.unpick();
    this.picked = item;
    this.play('pick');
    app.announce(fmt(SHARED.pick.picked, this.label(item)));
  }
  unpick() {
    this.picked = null;
  }
  /** pick and place: the picked card goes to a zone */
  place(zone: string | null): DropResult | null {
    const item = this.picked;
    if (!item) return null;
    this.picked = null;
    return this.drop(item, zone);
  }
  /** the zone under a point of the page while an item is dragged: a zone id, null (on the scene but on no zone) or
   *  undefined (not over the scene) */
  zoneAt(item: string, x: number, y: number): string | null | undefined {
    const h = this.host, v = h?.view();
    if (!h || !v) return undefined;
    const r = h.el.getBoundingClientRect();
    const u = (x - r.left) / r.width, w = (y - r.top) / r.height;
    if (!(u >= 0 && u <= 1 && w >= 0 && w <= 1)) return undefined;
    const ray = localRay(v.THREE, v.cam, this.n, u, w);
    let best: Zone | null = null, bd = Infinity;
    for (const z of this.zonesFor(item)) {
      const d = hitBox(ray, z.box);
      if (d === Infinity) continue;
      if (!best || (z.rank ?? 0) > (best.rank ?? 0) || ((z.rank ?? 0) === (best.rank ?? 0) && d < bd)) { best = z; bd = d; }
    }
    return best?.id ?? null;
  }

  // ------------------------------------------------------------------ reset and leaving
  /** LÀM LẠI THÍ NGHIỆM: everything from initialState() again, the scene's objects built again from nothing, and
   *  nothing of the run before left over (its geometry, textures and materials, timers, sounds) */
  reset() {
    this.clearTimers();
    this.tl.clear();
    audio.stop(this);
    this.toasts = [];
    this.message = '';
    this.caption = '';
    this.picked = null;
    this.dragging = null;
    this.hover = null;
    this.dialog = null;
    this.long = false;
    this.paused = false;
    this.sheetOpen = false;
    this.restart();
    const ctx = this.buildCtx;
    if (this.group && ctx && this.host) this.group = this.host.replace(this.group, () => this.build3D(ctx));
    this.stepsSeen = null;
    this.changed();
    this.host?.go(this.framing(), 'glide');
    this.play('reset', { delay: 0.12 });
  }
  private clearTimers() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const t of this.toastTimers.values()) clearTimeout(t);
    this.toastTimers.clear();
    clearTimeout(this.captionTimer);
  }
  destroy() {
    audio.stop(this);
    this.clearTimers();
    this.tl.clear();
    this.host = null;
    this.buildCtx = null;
    this.ready = false;
  }
  /** the state as plain data (the leftover check compares a fresh lab with one after resets) */
  snapshot(): Record<string, unknown> {
    return {
      steps: [...this.steps], tray: this.tray.map((c) => ({ ...c })), task: this.task, scene: this.scene,
      message: this.message, caption: this.caption, picked: this.picked, dragging: this.dragging, hover: this.hover,
      dialog: this.dialog, long: this.long, paused: this.paused, sheetOpen: this.sheetOpen, toasts: this.toasts.length,
      events: this.tl.events.length, pending: this.tl.pending, ...this.extraState(),
    };
  }
  /** an experiment's own state for snapshot() */
  protected extraState(): Record<string, unknown> {
    return {};
  }
  /** the experiment times of the moments worth a look (the browser tests move the clock to them by name) */
  moments(): Record<string, number> {
    return {};
  }
}

/** what an experiment module exports */
export type ExperimentModule = {
  create: () => Lab;
  /** the experiment's own part of the side panel (controls, information, results) */
  Panel: Component<{ lab: any }>;
  /** the body of its information dialog (a pot, a chick, the rat …) */
  Info?: Component<{ lab: any; id: string }>;
  /** HTML tied to points of the 3D view (things in the scene that can be dragged, a close-up window, labels): laid
   *  over the whole 3D view, under the zone buttons; its root fills it (position absolute, inset 0, pointer-events
   *  none, its buttons auto). Elements marked data-cover are kept clear by the names of the zones. covers() lists what
   *  the frame lays over the 3D view (the bars, the tray, the panel, the caption, TẠM DỪNG, the picked card's note,
   *  the Controls, data-cover elements), for labels that must keep clear of them */
  Overlay?: Component<{ lab: any; host: StageHost | null; covers: () => (Element | null | undefined)[] }>;
  /** buttons at the bottom of the free part of the 3D view, under the toasts ("VỀ BÀN QUAN SÁT", replay controls) */
  Controls?: Component<{ lab: any }>;
};

export type { V3, Box };
