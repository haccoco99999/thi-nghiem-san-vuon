// Experiment 5 (PART 2): the lab screen's controller. The logic (src/lib/logic/exp5.js) decides every move; this file
// turns its answers into events on the experiment clock, messages and the side panel's state. Strictly in order:
// the flower on the table (its information), the magnifier, QUAN SÁT CẤU TẠO HOA and the eight parts one dot after
// another, THỰC HIỆN THỤ PHẤN with the pollen stick (anther, then stigma), the grain that germinates, its tube dragged
// down the style and to an ovule, the male cell dragged into the ovule; then the fast forward in three runs (day 7:
// the ovary is a small fruit; day 14 on the plant: a click shows the seeds; day 30: a click cuts the ripe fruit).
import { tick } from 'svelte';
import { Lab, type DropResult, type Hotspot, type StepState, type TrayCard, type Zone } from '$lib/core/lab.svelte';
import { SFX } from '$lib/core/sfx';
import type { BuildContext, StageHost } from '$lib/core/stage-host';
import type { Ev } from '$lib/core/clock';
import { app as appState } from '$lib/core/app.svelte';
import { focusIsFree, focusItem } from '$lib/core/drag';
import { SHARED, fmt } from '$lib/content/shared';
import TEXT from '$lib/content/exp5';
import * as L from '$lib/logic/exp5.js';
import { localPoints, localShot, MOVE, type Framing } from '$lib/world/rig';
import type { Box } from '$lib/world/pick';
import { TABLE_Y } from '$lib/models';
import type { V3 } from '$lib/models/kit';
import { FLOWER } from '$lib/models/tomato';
import { DUR, FRUIT_AT, FRUIT_R, MEET, PLATE_AT, POT_AT, PARTS, Scene5, headPt, type Look, type Part } from './scene';
import { SOUNDS } from './sounds';
import { T5 } from './texts';
import { ICONS } from './icons';

const md = TEXT.md, app = TEXT.app;
/** seconds the arrow BẦU NHỤY → QUẢ stays on the small fruit before the plant comes */
const ARROW_HOLD = 2.4;
const Y = TABLE_Y, F = FLOWER;
/** the head's foot when it stands upright (the structure view and after) */
const H0 = Y + F.headY;
export type View = 'table' | 'lens' | 'cut' | 'fert' | 'ovary' | 'flower' | 'plant' | 'fruit' | 'plate';
/** the three buttons of the panel */
export type Btn = 'structure' | 'pollinate' | 'lapse';
export const BTNS: Btn[] = ['structure', 'pollinate', 'lapse'];
/** the logic's state (its `observed` has one flag per part) */
export type State = Omit<ReturnType<typeof L.initialState>, 'observed'> & { observed: Record<Part, boolean> };
const fresh = () => L.initialState() as State;

const bx = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box => [[x0, y0, z0], [x1, y1, z1]];
/** a box around a point of the upright head */
const around = (p: V3, d: number): Box => [[p[0] - d, H0 + p[1] - d, p[2] - d], [p[0] + d, H0 + p[1] + d, p[2] + d]];

/** the observation table's top (the table is 2.6 x 1.5): a thin slab, so a drop on the grass or the trees behind it
 *  misses the table (app.flowerOff) */
export const TABLE: Box = [[-1.3, Y - 0.03, -0.75], [1.3, Y + 0.03, 0.75]];
/** the flower on its stand, its head tilted toward the camera */
export const FLOWER_BOX: Box = bx(-0.26, 0.26, Y + 0.26, Y + 0.62, -0.2, 0.26);
/** the head standing upright (the structure view) */
export const UPRIGHT_BOX: Box = bx(-0.25, 0.25, H0 - 0.08, H0 + 0.32, -0.2, 0.2);
/** the parts of the upright head the pollen stick can touch */
export const PART_BOX = {
  petal: bx(-0.25, 0.25, H0 - 0.06, H0 + 0.12, -0.2, 0.2),
  anther: bx(-0.05, 0.05, H0 + 0.08, H0 + 0.27, -0.05, 0.05),
  ovary: bx(-0.045, 0.045, H0, H0 + 0.085, -0.045, 0.045),
  style: bx(-0.012, 0.012, H0 + 0.085, H0 + 0.278, -0.012, 0.012),
  stigma: bx(-0.02, 0.02, H0 + 0.276, H0 + 0.305, -0.02, 0.02),
};
/** the pistil below its stigma, and the pollen on the stigma (the clicks of the fertilization's first step) */
export const PISTIL_BOX: Box = bx(-0.045, 0.045, H0, H0 + 0.27, -0.045, 0.045);
export const POLLEN_BOX: Box = around(F.grain, 0.014);
/** an ovule's place (the eight do not overlap) */
export const ovuleBox = (i: number, d = 0.006): Box => around(F.ovules[i], d);
export const FRUIT_BOX: Box = bx(FRUIT_AT[0] - FRUIT_R * 1.3, FRUIT_AT[0] + FRUIT_R * 1.3, FRUIT_AT[1] - FRUIT_R * 1.3, FRUIT_AT[1] + FRUIT_R * 1.3, FRUIT_AT[2] - FRUIT_R * 1.3, FRUIT_AT[2] + FRUIT_R * 1.3);

/** the dots of the structure view (head frame, upright): where each sits beside the flower, the point of the part it
 *  names (its line goes there) and the side its name goes */
export const DOTS: Record<Part, { at: V3; to: V3; side: -1 | 1 }> = {
  anther: { at: [-0.11, 0.245, 0], to: [-0.02, 0.23, -0.027], side: -1 },
  stamen: { at: [-0.11, 0.175, 0], to: [-0.025, 0.14, -0.034], side: -1 },
  filament: { at: [-0.11, 0.095, 0], to: [-0.026, 0.07, -0.036], side: -1 },
  stigma: { at: [0.11, 0.3, 0], to: [0.008, 0.292, 0.008], side: 1 },
  pistil: { at: [0.11, 0.235, 0], to: [0.005, 0.2, 0.006], side: 1 },
  style: { at: [0.11, 0.17, 0], to: [0.005, 0.15, 0.006], side: 1 },
  ovary: { at: [0.11, 0.1, 0], to: [0.035, 0.05, 0.02], side: 1 },
  ovule: { at: [0.11, 0.03, 0], to: [0.019, 0.038, 0.004], side: 1 },
};

/** a zone of a tray card → the logic's zone */
export const toolZone = (zone: string | null): string | null => (zone === 'bench' || zone === 'flower' || (zone != null && zone in PART_BOX) ? zone : null);
/** 'ovule3' → 3 (-1: not one of the eight ovules) */
export const ovuleOf = (zone: string | null): number => {
  const m = /^ovule(\d)$/.exec(zone ?? '');
  return m ? +m[1] : -1;
};
/** the logic's progress (stepStates) as the progress bar's states */
export const toSteps = (s: State): StepState[] => L.stepStates(s) as StepState[];
/** what is said when a part is looked at: its name, what it is, and for the anther what it does */
export function partText(p: Part): string {
  const desc = (md.desc as Record<string, string>)[p] ?? (T5.desc as Record<string, string>)[p];
  return `${md.parts[p]}: ${desc}${p === 'anther' ? ` ${md.right.anther}` : ''}`;
}
/** the name of a day of the fast forward ("Ngày 7") */
export const dayName = (d: number) => md.days[Math.max(0, L.DAYS.indexOf(d))];

type P3 = V3;
/** a framing: the shot and the box it keeps in the picture */
function frame(target: P3, dist: number, elev: number, area: Box, margin = 0.04, fov?: number): Framing {
  const [[x0, y0, z0], [x1, y1, z1]] = area;
  const pts: P3[] = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z): P3 => [x, y, z])));
  return { shot: localShot(5, { target, dist, elev, fov }), area: localPoints(5, pts), margin };
}
/** the free part of the 3D view a close-up of the open flower may use, in the stage's pixels (w x h): what the bars,
 *  the tray, the panel or sheet and the toasts' place at its foot leave (the overlay measures it); and the width of
 *  each part's name */
export type Room = { w: number; h: number; x0: number; x1: number; y0: number; y1: number; names: Partial<Record<Part, number>> };
/** px kept round a dot's middle (half its 44px button) and between a name and the room's edge */
const DOT_ROOM = 22, NAME_GAP = 14;
/** the smallest part of the flower a close-up shows (head units; the whole flower's box is 0.4 x 0.35) */
const CLOSE_MIN = 0.12;
/** the close-up of a part looked at (head frame, upright): its dot, the point its line goes to and the next dot (the
 *  whole ovary for the ovary and the ovules), grown to CLOSE_MIN round their middle */
export function closeUpBox(p: Part, next: Part | null): Box {
  const pts: V3[] = [DOTS[p].at, DOTS[p].to];
  if (next) pts.push(DOTS[next].at);
  if (p === 'ovary' || p === 'ovule') pts.push([-0.045, 0, -0.045], [0.045, 0.085, 0.045]);
  const lo = [0, 1, 2].map((i) => Math.min(...pts.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...pts.map((q) => q[i])));
  for (const i of [0, 1]) {
    const m = (lo[i] + hi[i]) / 2, d = Math.max(hi[i] - lo[i], CLOSE_MIN) / 2;
    lo[i] = m - d;
    hi[i] = m + d;
  }
  return [lo as V3, hi as V3];
}
/** the close-up's framing: the box above fitted into the room less a dot's room on each side and, on the side the
 *  part's name goes, room for the widest name shown there (the names of a side stand in a column); null when the
 *  room is too small for it */
export function closeUpFraming(p: Part, next: Part | null, room: Room, seen: Part[]): Framing | null {
  const side = DOTS[p].side;
  const name = Math.max(room.names[p] ?? 0, ...seen.filter((q) => DOTS[q].side === side).map((q) => room.names[q] ?? 0));
  const wide = DOT_ROOM + name + NAME_GAP;
  const x0 = room.x0 + (side < 0 ? wide : DOT_ROOM), x1 = room.x1 - (side > 0 ? wide : DOT_ROOM);
  const y0 = room.y0 + DOT_ROOM, y1 = room.y1 - DOT_ROOM;
  if (x1 - x0 < 48 || y1 - y0 < 48) return null;
  const [lo, hi] = closeUpBox(p, next);
  const area = bx(lo[0], hi[0], H0 + lo[1], H0 + hi[1], lo[2], hi[2]);
  const f = frame([(lo[0] + hi[0]) / 2, H0 + (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], 0.9, 0.12, area, 0);
  return { ...f, rect: { x0: x0 / room.w, x1: x1 / room.w, y0: y0 / room.h, y1: y1 / room.h } };
}
/** a short screen (a phone held sideways): the card THỜI GIAN and its button lie over the bottom of the picture
 *  (Controls), so the plant's box takes room below the table and the plant with its pot stands above them */
const shortScreen = () => typeof matchMedia === 'function' && matchMedia('(max-height: 30rem)').matches;
const FRAMINGS: Record<View | 'poll', () => Framing> = {
  table: () => frame([0, Y + 0.28, 0.05], 1.9, 0.45, bx(-0.4, 0.4, Y, Y + 0.66, -0.25, 0.3)),
  lens: () => frame(headPt([0, 0.12, 0], F.tilt), 1.0, 0.3, bx(-0.27, 0.27, Y + 0.26, Y + 0.62, -0.2, 0.25), 0.18),
  cut: () => frame([0, H0 + 0.15, 0], 0.9, 0.12, bx(-0.2, 0.2, H0 - 0.03, H0 + 0.32, -0.04, 0.04)),
  // the pollen stick's places: room above the stigma for the line that says what is picked
  poll: () => frame([0, H0 + 0.22, 0], 0.9, 0.12, bx(-0.16, 0.16, H0 - 0.03, H0 + 0.55, -0.04, 0.04)),
  fert: () => frame([0, H0 + 0.16, 0], 0.8, 0.06, bx(-0.08, 0.08, H0, H0 + 0.315, -0.02, 0.02)),
  ovary: () => frame([0, H0 + 0.045, 0], 0.4, 0.06, bx(-0.055, 0.055, H0, H0 + 0.095, -0.02, 0.02)),
  flower: () => frame([0, Y + 0.4, 0.03], 1.2, 0.35, bx(-0.3, 0.3, Y + 0.2, Y + 0.64, -0.2, 0.28)),
  plant: () => frame([POT_AT[0], Y + 0.45, POT_AT[2]], 1.8, 0.25, bx(POT_AT[0] - 0.3, POT_AT[0] + 0.3, shortScreen() ? Y - 0.3 : Y, Y + 1.0, POT_AT[2] - 0.3, POT_AT[2] + 0.3)),
  fruit: () => frame(FRUIT_AT, 0.8, 0.2, bx(FRUIT_AT[0] - 0.1, FRUIT_AT[0] + 0.1, FRUIT_AT[1] - 0.1, FRUIT_AT[1] + 0.1, FRUIT_AT[2] - 0.1, FRUIT_AT[2] + 0.1)),
  plate: () => frame([PLATE_AT[0] - 0.1, Y + 0.05, PLATE_AT[2] + 0.03], 1.2, 0.7, bx(-0.82, -0.22, Y, Y + 0.12, 0.06, 0.46)),
};

export class Exp5Lab extends Lab {
  override readonly sfx = { ...SFX, ...SOUNDS };
  private s = fresh();
  private view3: Scene5 | null = null;
  /** what the camera shows */
  view = $state<View>('table');
  /** the round close-up of the magnifier is over the picture */
  lensUp = $state(false);
  /** the part looked at last (lit until the next one) */
  lit = $state<Part | null>(null);
  /** the ovary wall turns clearer once the ovary (or the ovules) was looked at */
  clear = $state(false);
  /** the ovule the tube reached (-1: none yet) */
  ovule = $state(-1);
  /** the pointer drags the tube: how far down the style it is drawn, and its tip in the ovary (head frame) */
  liveTube = $state(0);
  liveTip = $state<V3 | null>(null);
  /** the day the time bar shows */
  dayShown = $state(0);
  /** the arrow BẦU NHỤY → QUẢ shows on the small fruit (day 7, before the plant comes) */
  arrow = $state(false);
  /** the plant in its pot has taken the stand's place */
  planted = $state(false);
  /** the ovules of the fruit turn into seeds (TIẾP TỤC TUA NHANH waits for the end) */
  seedsShowing = $state(false);
  /** the ripe fruit lies cut in two on the plate (XEM KẾT QUẢ shows) */
  cutDone = $state(false);
  /** the results have come (XEM KẾT QUẢ was pressed: the panel shows them) */
  done = $state(false);
  /** the front anthers are solid while the pollen stick works on the closed cone */
  private coneShut = false;
  /** an animation runs until this experiment time (the moves wait for it) */
  private busyUntil = 0;
  /** the cards whose job is done */
  private usedCards = $state<string[]>([]);
  /** named moments of the run, for the browser tests */
  private marks: Record<string, number> = {};
  /** for the browser tests (moments().drawn, rest): the experiment time of the last picture drawn, of the last camera
   *  move and of the last change */
  private drawnAt = -1;
  private glideAt = -99;
  private changedAt = -99;
  private unwatch: (() => void) | null = null;
  /** the overlay's measure of the room a close-up of this part has (null while the overlay is not there) */
  room: ((p: Part) => Room | null) | null = null;
  /** the room the close-up on screen was fitted into, in px (the overlay asks for a new fit when it changes) */
  private fitted: { p: Part; x0: number; x1: number; y0: number; y1: number; w: number; h: number } | null = null;

  constructor() {
    super(5, TEXT);
  }

  // ------------------------------------------------------------------ what the interface reads
  /** the logic state as plain data (a new object at every change, so what derives from it follows) */
  get logic(): State {
    void this.rev;
    return { ...this.s, observed: { ...this.s.observed } };
  }
  readonly stepNames = md.steps;
  get steps(): StepState[] {
    void this.rev;
    return toSteps(this.s);
  }
  get tray(): TrayCard[] {
    void this.rev;
    return (['flower', 'lens', 'stick'] as const).map((id) => ({
      id, label: this.label(id), icon: id === 'stick' && this.s.hasPollen ? ICONS.stickLoaded : ICONS[id], used: this.usedCards.includes(id),
    }));
  }
  get busy() {
    return this.tl.now < this.busyUntil;
  }
  /** the parts looked at so far, in order, and the next one */
  get seen(): Part[] {
    void this.rev;
    return PARTS.filter((p) => this.s.observed[p]);
  }
  get nextPart(): Part | null {
    void this.rev;
    return L.nextObs(this.s) as Part | null;
  }
  /** the dots show in the structure view until THỰC HIỆN THỤ PHẤN */
  get dots(): boolean {
    void this.rev;
    return this.s.cut && !this.s.pollStarted && this.view === 'cut' && !this.lensUp;
  }
  /** what the tube's tip button does now: 'tube' (down the style), 'tip' (to an ovule), or null */
  get tipPhase(): 'tube' | 'tip' | null {
    void this.rev;
    const s = this.s;
    if (!s.germinated || s.tubeAtOvule || this.lensUp) return null;
    return s.tubeAtOvary ? 'tip' : 'tube';
  }
  /** the male cell can be dragged into the ovule */
  get maleReady(): boolean {
    void this.rev;
    return this.s.tubeAtOvule && !this.s.maleIn && !this.lensUp;
  }
  /** the days of the time bar */
  get days(): { name: string; state: 'done' | 'active' | 'todo' }[] {
    void this.rev;
    const st = L.dayStates({ ...this.s, day: this.dayShown }) as ('done' | 'active' | 'todo')[];
    return md.days.map((name, i) => ({ name, state: st[i] }));
  }
  /** TIẾP TỤC TUA NHANH can be pressed */
  get canGo(): boolean {
    void this.rev;
    return L.canContinue(this.s) && !this.seedsShowing && !this.long;
  }
  /** why a button of the panel cannot be pressed yet (null: it can, or its job is done) */
  lockReason(b: Btn): string | null {
    void this.rev;
    const s = this.s;
    if (this.btnDone(b)) return null;
    if (b === 'structure') return !s.placed ? md.msg.placeFirst : !s.lens ? app.dragLens : null;
    if (b === 'pollinate') return !s.cut ? app.lensHint : !s.obsDone ? app.tapDots : null;
    return !s.fertilized ? T5.lapseLocked : null;
  }
  btnDone(b: Btn): boolean {
    void this.rev;
    const s = this.s;
    return b === 'structure' ? s.cut : b === 'pollinate' ? s.pollStarted : s.lapse !== 'idle';
  }
  get task(): string {
    void this.rev;
    const s = this.s;
    if (this.done) return md.finish.chain;
    if (s.finished) return this.cutDone ? `${md.right.manySeeds} ${T5.seeResults}` : md.right.manySeeds;
    if (!s.placed) return app.dragFlower;
    if (!s.lens) return app.dragLens;
    if (!s.cut) return app.lensHint;
    if (!s.obsDone) return app.tapDots;
    if (!s.pollStarted) return app.obsDone;
    const k = L.promptKey(s) as string | null;
    if (k) return this.msg(k) ?? '';
    switch (s.lapse) {
      case 'idle': return T5.toLapse;
      case 'at7': return `${md.right.day7} ${T5.keepGoing}`;
      case 'at14': return md.right.day14;
      case 'seeds': return this.seedsShowing ? md.right.seeds : `${md.right.seeds} ${T5.keepGoing}`;
      case 'at30': return md.right.ripe;
      default: return fmt(SHARED.scene.fastForward, dayName(this.dayShown));
    }
  }
  get scene(): string {
    void this.rev;
    const s = this.s, things: string[] = [];
    if (s.placed && !this.planted) things.push(md.tray.flower);
    if (this.planted) things.push(T5.plant);
    if (this.cutDone) things.push(T5.halves);
    const list = things.length ? fmt(SHARED.scene.onTable, things.join(', ')) : SHARED.scene.empty;
    const seen = this.view === 'cut' && !this.coneShut && this.seen.length ? ` ${app.partsTitle}: ${this.seen.map((p) => md.parts[p]).join(', ')}.` : '';
    // the stage's sentence, without the caption's sentence when it is the same
    const now = this.caption ? this.sceneNow.replace(this.caption, '').trim() : this.sceneNow;
    return `${this.caption ? `${this.caption} ` : ''}${list}${seen}${now ? ` ${now}` : ''}`;
  }
  /** what the picture shows at this stage, from the texts it shows (the names over it, the panel's sentences) */
  private get sceneNow(): string {
    const s = this.s, day = dayName(this.dayShown);
    const names = (...ids: (keyof typeof md.labels)[]) => fmt(T5.labelsOn, ids.map((i) => md.labels[i]).join(', '));
    if (this.cutDone) return `${names('flesh', 'jelly', 'seed')} ${md.right.manySeeds}`;
    if (this.seedsShowing) return `${md.right.seeds} ${names('seed')}`;
    if (s.lapse.startsWith('run')) return fmt(SHARED.scene.fastForward, day);
    if (this.planted) return `${day}: ${s.ripe ? T5.fruitRed : T5.fruitGreen} ${T5.potCut}`;
    if (this.arrow) return `${md.right.day7} ${names('arrow')}`;
    if (s.lapse !== 'idle') return fmt(SHARED.scene.fastForward, day);
    if (s.fertilized) return `${names('male', 'female')} ${md.right.fertWhy}`;
    if (s.germinated) return `${names('pollen', 'tube')} ${s.tubeAtOvule ? md.right.ovuleReached : md.right.germinated}`;
    if (s.pollinated) return `${names('pollen')} ${md.right.pollinated}`;
    if (this.coneShut) return s.hasPollen ? md.right.collected : fmt(T5.lit, md.parts.anther, md.parts.stigma);
    return '';
  }
  override label(item: string) {
    if (item === 'stick') return this.s.hasPollen ? `${md.tray.stick} (${app.loaded})` : md.tray.stick;
    if (item === 'tip') return T5.tubeTip;
    if (item === 'male') return md.labels.male;
    return (md.tray as Record<string, string>)[item] ?? item;
  }
  override infoTitle(id: string) {
    return id === 'flower' ? md.tray.flower : '';
  }

  // ------------------------------------------------------------------ zones and hotspots
  zonesFor(item: string): Zone[] {
    void this.rev;
    const s = this.s;
    const bench: Zone = { id: 'bench', name: SHARED.zones.observe, box: TABLE, rank: -1, label: 'bottom' };
    const ovary: Zone = { id: 'ovary', name: md.parts.ovary, box: PART_BOX.ovary, rank: 1, label: 'bottom' };
    if (item === 'tip') {
      if (!s.germinated || s.tubeAtOvule) return [];
      if (!s.tubeAtOvary) return [{ id: 'style', name: md.parts.style, box: PART_BOX.style, rank: 2 }, ovary];
      return [...F.ovules.map((_, i): Zone => ({ id: 'ovule' + i, name: fmt(T5.ovuleN, i + 1), short: String(i + 1), box: ovuleBox(i), rank: 2 })), ovary];
    }
    if (item === 'male') return this.ovule < 0 ? [] : [{ id: 'ovule', name: md.parts.ovule, box: ovuleBox(this.ovule, 0.01), rank: 2 }, ovary];
    if (item === 'flower') return s.placed ? [] : [bench];
    if (!s.placed) return [bench];
    if (!s.cut) return [bench, { id: 'flower', name: md.tray.flower, box: FLOWER_BOX, rank: 1 }];
    if (s.lapse !== 'idle') return [bench];
    if (item === 'lens') return [bench, { id: 'flower', name: md.tray.flower, box: UPRIGHT_BOX, rank: 1 }];
    // the pollen stick on the upright head: the style hides in the cone of anthers, so it is no place of its own
    return [
      bench,
      { id: 'petal', name: T5.petal, box: PART_BOX.petal, rank: 0, label: 'bottom' },
      { id: 'anther', name: md.parts.anther, box: PART_BOX.anther, rank: 1 },
      { id: 'ovary', name: md.parts.ovary, box: PART_BOX.ovary, rank: 2, label: 'bottom' },
      { id: 'stigma', name: md.parts.stigma, box: PART_BOX.stigma, rank: 3 },
    ];
  }
  hotspots(): Hotspot[] {
    void this.rev;
    const s = this.s;
    if (this.lensUp) return [];
    if (s.placed && !s.cut && this.view === 'table') return [{ id: 'flower', name: md.tray.flower, box: FLOWER_BOX, activate: () => this.openInfo() }];
    if (s.pollinated && !s.germinated && this.view === 'fert') {
      return [
        { id: 'pistil', name: md.parts.pistil, box: PISTIL_BOX, activate: () => this.germinate('pistil') },
        { id: 'pollen', name: md.labels.pollen, box: POLLEN_BOX, activate: () => this.germinate('pollen') },
      ];
    }
    if ((s.lapse === 'at14' || s.lapse === 'at30') && this.view === 'plant') return [{ id: 'fruit', name: md.labels.fruit, box: FRUIT_BOX, activate: () => this.fruitClick() }];
    return [];
  }
  openInfo() {
    this.dialog = { kind: 'info', id: 'flower' };
  }
  /** the flower's card, once the flower is on the table, opens its information */
  override pick(item: string) {
    if (item === 'flower' && this.s.placed && this.ready) {
      this.picked = null;
      this.openInfo();
      return;
    }
    super.pick(item);
  }

  // ------------------------------------------------------------------ the camera
  framing(): Framing {
    const p = this.closeUpPart;
    if (p) {
      const r = this.room?.(p) ?? null;
      this.fitted = r && { p, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, w: r.w, h: r.h };
      const f = r && closeUpFraming(p, this.nextPart, r, this.seen);
      if (f) return f;
    }
    return FRAMINGS[this.view === 'cut' && this.coneShut ? 'poll' : this.view]();
  }
  /** the part the camera is close to: the one looked at last in the structure view (none before the first dot) */
  private get closeUpPart(): Part | null {
    return this.view === 'cut' && !this.coneShut ? this.lit : null;
  }
  /** after each picture the overlay checks the close-up's room: when it changed (the sheet opened or closed, the
   *  screen turned or was resized, a note came over the picture) the camera fits the close-up again */
  refit() {
    const p = this.closeUpPart, f = this.fitted, r = p && this.ready ? this.room?.(p) : null;
    if (!p || !r) return;
    if (f && f.p === p && Math.abs(r.w - f.w) + Math.abs(r.h - f.h) < 1 && Math.max(Math.abs(r.x0 - f.x0), Math.abs(r.x1 - f.x1), Math.abs(r.y0 - f.y0), Math.abs(r.y1 - f.y1)) < 4) return;
    this.glide();
  }
  /** the camera to the framing of the moment */
  private glide() {
    this.glideAt = this.tl.now;
    this.host?.go(this.framing(), 'glide');
  }
  /** the round close-up goes away (from the table's close-up, the camera goes back to the table) */
  closeLens() {
    if (!this.lensUp) return;
    this.lensUp = false;
    this.play('click');
    if (this.view === 'lens') {
      this.view = 'table';
      this.glide();
    }
    this.changed();
  }

  // ------------------------------------------------------------------ the buttons of the panel
  press(b: Btn) {
    if (b === 'structure') this.openStructure();
    else if (b === 'pollinate') this.startPollination();
    else this.startLapse();
  }
  /** QUAN SÁT CẤU TẠO HOA: the head turns upright, its front half see-through */
  openStructure() {
    const s = this.s;
    if (this.btnDone('structure')) return this.say(SHARED.progress.done);
    if (!L.canOpenStructure(s)) return this.say(this.lockReason('structure'));
    if (this.busy) return this.say(app.busy);
    L.openStructure(s);
    // the magnifier's message is over (the task says what to do now)
    this.message = '';
    this.lensUp = false;
    this.useCard('lens');
    const ev = this.event('cut', {}, { dur: DUR.cut, sound: 'open' });
    this.busyUntil = ev.t0 + ev.dur;
    this.view = 'cut';
    this.glide();
    this.at(ev.t0 + ev.dur, () => appState.announce(app.tapDots));
    this.mark('structure', ev.t0 + Math.max(ev.dur, MOVE.glide) + 0.1);
    this.changed();
  }
  /** a dot of the structure view: the parts in order (md section 35) */
  observe(part: Part) {
    const s = this.s;
    if (!s.cut || s.pollStarted) return;
    if (this.busy) return this.say(app.busy);
    const d = L.decideObserve(s, part) as { ok: boolean; msg?: string | null; want?: Part };
    if (!d.ok) {
      this.play('wrong');
      const text = this.msg(d.msg, { part: d.want ? md.parts[d.want] : '' });
      // (the same reminder again replaces the one still there: the toasts stay under the close-up's room)
      for (const t of this.toasts) if (t.text === text) this.dismiss(t.id);
      this.say(text);
      return;
    }
    const r = L.applyObserve(s, part) as { first: boolean; unlocked: boolean };
    // the part's sentence replaces the messages before it (the panel keeps every part's): the close-up keeps room
    // at its foot for two toasts on a larger screen, one on a phone
    for (const t of this.toasts) this.dismiss(t.id);
    this.lit = part;
    if (part === 'ovary' || part === 'ovule') this.clear = true;
    // the camera comes close to the part (and the next dot)
    this.glide();
    this.play('dot');
    this.say(partText(part));
    if (r.first) this.mark('obs-' + part, this.tl.now + MOVE.glide + 0.1);
    if (r.unlocked) this.after(1.2, () => this.say(app.obsDone));
    this.changed();
  }
  /** THỰC HIỆN THỤ PHẤN: the pollen stick can be used */
  startPollination() {
    const s = this.s;
    if (this.btnDone('pollinate')) return this.say(SHARED.progress.done);
    if (!L.canStartPollination(s)) return this.say(this.lockReason('pollinate'));
    if (this.busy) return this.say(app.busy);
    L.startPollination(s);
    this.lit = null;
    this.coneShut = true;
    this.glide();
    this.play('click');
    this.say(app.toAnther);
    this.mark('pollStart', this.tl.now + 0.1);
    this.changed();
  }
  /** BẮT ĐẦU QUAN SÁT SỰ TẠO QUẢ VÀ HẠT: the flower closes again; days 0 → 7 (the petals fall, the ovary swells into a
   *  small fruit: the arrow BẦU NHỤY → QUẢ); then the whole plant in its pot comes, the fruit on one of its branches */
  startLapse() {
    const s = this.s;
    if (this.btnDone('lapse')) return this.say(SHARED.progress.done);
    if (!L.canStartLapse(s)) return this.say(this.lockReason('lapse'));
    if (this.busy) return this.say(app.busy);
    L.startLapse(s);
    this.play('click');
    this.view = 'flower';
    this.glide();
    this.event('restore', {}, { dur: DUR.restore });
    const ev = this.event('lapse1', {}, { dur: DUR.lapse1, delay: DUR.restore, cues: [{ at: 0, sfx: 'lapse', dur: DUR.lapse1 }] });
    const p = this.event('toPlant', {}, { dur: DUR.toPlant, delay: DUR.restore + DUR.lapse1 + ARROW_HOLD, cues: [{ at: DUR.toPlant * 0.55, sfx: 'set' }] });
    this.at(ev.t0 + ev.dur, () => {
      this.arrow = true;
      this.say(md.right.day7);
      this.changed();
    });
    this.at(p.t0, () => {
      this.view = 'plant';
      this.glide();
      this.changed();
    });
    this.at(p.t0 + p.dur * 0.3, () => {
      this.arrow = false;
      this.planted = true;
      this.changed();
    });
    this.run(ev, [0, 3, 7], p.t0 + p.dur, () => this.say(T5.keepGoing));
    this.mark('lapse1', ev.t0 + ev.dur * 0.5);
    this.mark('day7', ev.t0 + ev.dur + 0.4);
    this.mark('plant', p.t0 + p.dur + MOVE.glide * 0.5);
    this.changed();
  }
  /** TIẾP TỤC TUA NHANH: on the plant, to day 14 (the fruit grows), then to day 30 (it ripens green → yellow → red) */
  continueLapse() {
    const s = this.s;
    if (!L.canContinue(s)) return;
    if (this.busy) return this.say(app.busy);
    const r = L.continueLapse(s) as { to: number } | null;
    if (!r) return;
    this.play('click');
    if (this.view !== 'plant') {
      this.view = 'plant';
      this.glide();
    }
    if (r.to === 14) {
      const ev = this.event('lapse2', {}, { dur: DUR.lapse2, cues: [{ at: 0, sfx: 'lapse', dur: DUR.lapse2 }] });
      this.run(ev, [7, 14], ev.t0 + ev.dur, () => {
        this.say(md.right.day14);
        this.toFruit();
      });
      this.mark('lapse2', ev.t0 + ev.dur * 0.5);
      this.mark('day14', ev.t0 + ev.dur + 0.1);
    } else {
      const ev = this.event('lapse3', {}, { dur: DUR.lapse3, cues: [{ at: 0, sfx: 'lapse', dur: DUR.lapse3 }] });
      this.run(ev, [14, 21, 30], ev.t0 + ev.dur, () => {
        this.say(md.right.ripe);
        this.toFruit();
      });
      this.mark('lapse3', ev.t0 + ev.dur * 0.7);
      this.mark('day30', ev.t0 + ev.dur + MOVE.glide);
    }
    this.changed();
  }
  /** the fast forward stopped on the fruit, which is to be clicked: its button takes the focus if nothing useful has it
   *  (TẠM DỪNG, gone, had it) */
  private toFruit() {
    void tick().then(() => tick()).then(() => {
      if (focusIsFree()) document.querySelector<HTMLElement>('[data-hotspot="fruit"]')?.focus();
    });
  }
  /** a run of the fast forward until `end`: TẠM DỪNG holds it (WCAG 2.2.2), the days of `ev` show one after another,
   *  then the logic arrives at the last one */
  private run(ev: Ev, days: number[], end: number, then: () => void) {
    this.long = true;
    this.busyUntil = end;
    this.dayShown = days[0];
    days.forEach((d, i) => {
      this.at(ev.t0 + (i / (days.length - 1)) * ev.dur, () => {
        this.dayShown = d;
        if (i > 0) this.play('page');
        appState.announce(fmt(SHARED.scene.fastForward, dayName(d)));
        this.changed();
      });
    });
    this.at(end, () => {
      L.arrive(this.s);
      this.long = false;
      then();
      this.changed();
    });
  }

  // ------------------------------------------------------------------ the tray's tools
  protected dropped(item: string, zone: string | null): DropResult {
    if (item === 'tip') return this.droppedTip(zone);
    if (item === 'male') return this.droppedMale(zone);
    const s = this.s;
    if (s.placed && this.busy) return { ok: false, msg: app.busy };
    const d = L.decideTool(s, item, toolZone(zone)) as { ok: boolean; msg?: string | null; action?: string; fall?: boolean };
    if (!d.ok) {
      if (d.fall) this.event('fall', {}, { dur: DUR.fall, cues: [{ at: DUR.fall * 0.45, sfx: 'dust' }] });
      return { ok: false, msg: this.msg(d.msg) };
    }
    L.applyTool(s, d.action);
    if (d.action === 'place') return this.placeFlower();
    if (d.action === 'lens') return this.lensOn();
    if (d.action === 'collect') return this.collect();
    return this.pollinate();
  }
  private placeFlower(): DropResult {
    this.useCard('flower');
    const ev = this.event('place', {}, { dur: DUR.place, cues: [{ at: DUR.place * 0.62, sfx: 'set' }] });
    this.busyUntil = ev.t0 + ev.dur;
    this.mark('placed', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: app.placed };
  }
  private lensOn(): DropResult {
    this.lensUp = true;
    this.play('lens');
    if (!this.s.cut) {
      this.view = 'lens';
      this.glide();
    }
    this.mark('lens', this.tl.now + MOVE.glide + 0.1);
    return { ok: true, msg: app.lensOn };
  }
  private collect(): DropResult {
    const ev = this.event('collect', {}, { dur: DUR.collect, cues: [{ at: DUR.collect * 0.45, sfx: 'ting' }] });
    this.busyUntil = ev.t0 + ev.dur;
    this.mark('collected', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: md.right.collected };
  }
  private pollinate(): DropResult {
    this.useCard('stick');
    const ev = this.event('pollinate', {}, { dur: DUR.pollinate, cues: [{ at: DUR.pollinate * 0.45, sfx: 'dust' }] });
    this.busyUntil = ev.t0 + ev.dur;
    this.at(ev.t0 + ev.dur, () => {
      this.coneShut = false;
      this.view = 'fert';
      this.glide();
      this.showCaption(md.prompt.fertGuide, 6);
      this.changed();
    });
    this.mark('pollinated', ev.t0 + ev.dur + MOVE.glide + 0.1);
    return { ok: true, msg: `${md.right.pollinated} ${md.right.pollinatedWhy}` };
  }

  // ------------------------------------------------------------------ fertilization
  /** a click on the pollen on the stigma (or on the pistil, which is not it) */
  germinate(target: 'pollen' | 'pistil') {
    if (this.busy) return this.say(app.busy);
    const d = L.decideGerminate(this.s, target) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      if (d.msg) {
        this.play('wrong');
        this.say(this.msg(d.msg));
      }
      return;
    }
    L.applyGerminate(this.s);
    const ev = this.event('germ', {}, { dur: DUR.germ, sound: 'germ' });
    this.busyUntil = ev.t0 + ev.dur;
    this.mark('germinated', ev.t0 + ev.dur + 0.05);
    this.say(md.right.germinated);
    this.changed();
    // the button clicked is gone: the focus goes to the tube's tip, the next thing to move
    void tick().then(() => {
      if (focusIsFree()) focusItem('tip');
    });
  }
  /** the pointer drags the tube's tip down the style: `t` of the way (the tube only grows) */
  dragTube(t: number) {
    const s = this.s;
    if (!s.germinated || s.tubeAtOvary || this.busy) return;
    const v = Math.max(s.tube, Math.min(1, t));
    if (v === this.liveTube) return;
    this.liveTube = v;
    this.host?.invalidate(true);
  }
  /** the pointer lets the tube's tip go at `t` of the way, on the way down or `off` it */
  releaseTube(t: number, off: boolean) {
    const s = this.s;
    if (!s.germinated || s.tubeAtOvary) return;
    if (this.busy) return this.say(app.busy);
    const r = this.growTube(Math.max(s.tube, t), off, true);
    if (!r.ok) this.play('wrong');
    this.say(r.msg);
    this.changed();
  }
  /** the pointer drags the tube's tip inside the ovary (head frame; null: back to the tube's mouth) */
  moveTip(p: V3 | null) {
    if (!this.s.tubeAtOvary || this.s.tubeAtOvule || this.busy) return;
    this.liveTip = p;
    this.host?.invalidate(true);
  }
  /** the pointer lets the tip go on ovule i (-1: on none) */
  releaseTip(i: number) {
    this.drop('tip', i >= 0 ? 'ovule' + i : 'ovary');
  }
  private droppedTip(zone: string | null): DropResult {
    const s = this.s;
    if (this.busy) return { ok: false, msg: app.busy };
    if (!s.tubeAtOvary) {
      const on = zone === 'style' || zone === 'ovary';
      return this.growTube(zone === 'ovary' ? 1 : zone === 'style' ? Math.max(s.tube, 0.5) : s.tube, !on, false);
    }
    const i = ovuleOf(zone);
    const d = L.decideOvule(s, i >= 0) as { ok: boolean; msg?: string | null };
    if (!d.ok) {
      this.liveTip = null;
      return { ok: false, msg: this.msg(d.msg) };
    }
    L.applyOvule(s);
    this.ovule = i;
    const ev = this.event('ovule', { from: this.liveTip ?? F.entry }, { dur: DUR.ovule, sound: 'grow' });
    this.liveTip = null;
    this.busyUntil = ev.t0 + ev.dur;
    this.mark('ovule', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: md.right.ovuleReached };
  }
  /** the tube let go at `t` of the way down (`live`: the pointer drew it there already, else it grows there) */
  private growTube(t: number, off: boolean, live: boolean): DropResult {
    const s = this.s;
    const d = L.decideTubeRelease(s, t, off) as { ok: boolean; msg?: string | null; reached?: boolean };
    if (!d.ok) {
      // let go away from the style: the tube stops at the last good length the pointer drew (short of the ovary)
      if (off && live && d.msg) L.applyTube(s, Math.min(t, 0.96));
      this.liveTube = s.tube;
      return { ok: false, msg: this.msg(d.msg) };
    }
    const from = s.tube;
    const r = L.applyTube(s, t) as { atOvary: boolean };
    let end = this.tl.now;
    if (live) this.liveTube = s.tube;
    else if (s.tube > from) {
      const ev = this.event('tube', { from, to: s.tube }, { dur: DUR.tube * (s.tube - from), sound: 'grow' });
      this.busyUntil = end = ev.t0 + ev.dur;
    }
    if (!r.atOvary) return { ok: true, msg: md.prompt.tubeTask };
    this.busyUntil = end + 0.2;
    this.at(end + 0.2, () => {
      this.view = 'ovary';
      this.glide();
      this.changed();
    });
    this.mark('ovary', end + 0.2 + MOVE.glide + 0.1);
    return { ok: true, msg: md.prompt.ovuleTask };
  }
  private droppedMale(zone: string | null): DropResult {
    const s = this.s;
    if (this.busy) return { ok: false, msg: app.busy };
    const d = L.decideMale(s, zone === 'ovule') as { ok: boolean; msg?: string | null };
    if (!d.ok) return { ok: false, msg: this.msg(d.msg) };
    L.applyMale(s);
    const flash = DUR.meet * MEET.flash;
    const ev = this.event('meet', {}, { dur: DUR.meet, cues: [{ at: 0.1, sfx: 'grow' }, { at: flash, sfx: 'chime' }] });
    this.busyUntil = ev.t0 + ev.dur;
    this.at(ev.t0 + flash, () => this.showCaption(md.right.fertBig, 4));
    this.at(ev.t0 + ev.dur, () => {
      this.say(md.right.fertWhy);
      this.changed();
    });
    this.mark('fertilized', ev.t0 + ev.dur + 0.05);
    return { ok: true, msg: null };
  }

  // ------------------------------------------------------------------ the fruit
  /** a click on the fruit: at day 14 its ovules turn into seeds, at day 30 it is picked and cut on the plate */
  fruitClick() {
    const s = this.s;
    if (this.busy) return this.say(app.busy);
    const d = L.decideFruitClick(s) as { ok: boolean; action?: 'seeds' | 'cut' };
    if (!d.ok) return;
    L.applyFruitClick(s, d.action);
    if (d.action === 'seeds') {
      this.view = 'fruit';
      this.glide();
      const ev = this.event('seeds', {}, { dur: DUR.seeds, cues: [{ at: DUR.seeds * 0.5, sfx: 'sparkle' }] });
      this.busyUntil = ev.t0 + ev.dur;
      this.seedsShowing = true;
      this.at(ev.t0 + ev.dur * 0.8, () => this.say(md.right.seeds));
      this.at(ev.t0 + ev.dur, () => {
        this.seedsShowing = false;
        this.changed();
      });
      this.mark('seeds', ev.t0 + ev.dur + 0.05);
    } else {
      this.view = 'plate';
      this.glide();
      this.event('pick', {}, { dur: DUR.pick, cues: [{ at: 0.1, sfx: 'snip' }, { at: DUR.pick * 0.92, sfx: 'set' }] });
      const sl = this.event('slice', {}, { dur: DUR.slice, delay: DUR.pick, cues: [{ at: DUR.slice * 0.25, sfx: 'slice' }] });
      this.busyUntil = sl.t0 + sl.dur;
      this.at(sl.t0 + sl.dur, () => {
        this.cutDone = true;
        this.say(md.right.manySeeds);
        this.changed();
      });
      this.mark('cut', sl.t0 + sl.dur * 0.5);
      this.mark('sliced', sl.t0 + sl.dur + 0.3);
    }
    this.changed();
    // the fruit's button is gone: the focus rests on the task until the next button comes
    void tick().then(() => {
      if (focusIsFree()) document.querySelector<HTMLElement>('[data-focus-rest]')?.focus();
    });
  }
  /** XEM KẾT QUẢ: the results in the side panel */
  seeResults() {
    if (!this.cutDone) return;
    if (!this.done) {
      this.done = true;
      this.play('finish');
      this.mark('results', this.tl.now + 0.1);
    }
    this.changed();
  }

  // ------------------------------------------------------------------ helpers
  private useCard(id: string) {
    if (!this.usedCards.includes(id)) this.usedCards = [...this.usedCards, id];
  }
  private mark(name: string, t: number) {
    this.marks[name] = t;
  }

  protected build3D(ctx: BuildContext) {
    this.view3 = new Scene5(ctx.kits);
    return this.view3.group;
  }
  /** what the scene and the overlay read of the lab */
  get look(): Look {
    return { lit: this.lit, clear: this.clear, ovule: this.ovule, liveTube: this.liveTube, liveTip: this.liveTip, closed: this.coneShut };
  }
  protected update3D(t: number) {
    this.view3?.show(t, this.tl, this.look);
  }
  protected restart() {
    this.s = fresh();
    this.view = 'table';
    this.lensUp = false;
    this.lit = null;
    this.clear = false;
    this.ovule = -1;
    this.liveTube = 0;
    this.liveTip = null;
    this.dayShown = 0;
    this.arrow = false;
    this.planted = false;
    this.seedsShowing = false;
    this.cutDone = false;
    this.done = false;
    this.coneShut = false;
    this.busyUntil = 0;
    this.usedCards = [];
    this.marks = {};
    this.drawnAt = -1;
    this.glideAt = this.changedAt = -99;
    this.fitted = null;
  }
  protected extraState() {
    return {
      logic: JSON.parse(JSON.stringify(this.s)), view: this.view, lensUp: this.lensUp, lit: this.lit, clear: this.clear, ovule: this.ovule,
      liveTube: this.liveTube, liveTip: this.liveTip, dayShown: this.dayShown, arrow: this.arrow, planted: this.planted, seedsShowing: this.seedsShowing, cutDone: this.cutDone, done: this.done, coneShut: this.coneShut, used: [...this.usedCards],
    };
  }
  override attach(host: StageHost) {
    super.attach(host);
    this.unwatch?.();
    this.unwatch = host.watch(() => { this.drawnAt = this.tl.at(host.now()); });
  }
  override destroy() {
    this.unwatch?.();
    this.unwatch = null;
    super.destroy();
  }
  /** for the browser tests: the named moments of the run, and drawn: the time of the last picture (a busy software
   *  GPU lags behind the virtual clock, and the stage skips frames while it does) */
  override changed() {
    this.changedAt = this.tl.now;
    super.changed();
  }
  override moments() {
    return { ...this.marks, drawn: this.drawnAt, rest: Math.max(this.tl.end, this.glideAt + MOVE.glide, this.changedAt) };
  }
}
