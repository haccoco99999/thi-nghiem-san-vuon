// Experiment 1 in 3D (PART 2, EXPERIMENT 1): the two clay pots with their mung beans, the tools that come to pot B,
// the fourteen days with what they do around pot B (frost, heat shimmer, the dark inside the black bin, mist on the
// sealed one), and at the end the front half of each pot falling away, so the roots show on the cut face of the soil.
// Everything is built at the start (and again at a reset) and hidden (pot B's later looks and roots when the run
// starts, from the outcome); show(t) sets the picture for experiment time t from the event log only, so it can be
// called any number of times per frame.
import { createModels, TABLE_Y, type Models } from '$lib/models';
import type { Half, Soil } from '$lib/models/common';
import { SPOTS } from '$lib/world/garden';
import { progress, type Timeline } from '$lib/core/clock';
import { reducedMotion } from '$lib/core/motion';
import * as L from '$lib/logic/exp1.js';

export type Visual = typeof L.INITIAL_VISUAL;
export type Outcome = ReturnType<typeof L.evaluate>;
/** pot B's soil: the looks of setupSoil() while setting up and of soilAfter() after the fourteen days */
export type SoilLook = 'rich' | 'moist' | 'gravel' | 'gravelMoist' | 'frozen' | 'dry' | 'soggy';
export type Pot = 'A' | 'B';
export type Tool = 'water' | 'gravel' | 'blackBin' | 'clearBin';

const Y = TABLE_Y;
export const POT_X: Record<Pot, number> = { A: -0.45, B: 0.45 };
export const POT_Z = 0.05;
/** seconds of experiment time */
export const DUR = { pot: 0.6, water: 2.2, gravel: 1.8, blackBin: 1.0, clearBin: 1.0, day: 2, lift: 1.0, open: 0.9 };
/** the moments of the animations, as fractions of their length (the sounds are timed on them): a pot lands (and
 *  again after its small bounce, at the end), the can pours, the gravel slides out, a bin touches the table */
export const AT = { land: 0.7, pour: [0.22, 0.74], gravel: [0.33, 0.65], bin: 0.78 } as const;
/** when pot B's soil changes, counted from the start of the tool's animation */
const SOIL_AT: Record<Tool, number> = { water: 1.2, gravel: 1.0, blackBin: 0, clearBin: 0 };
/** the days of md.days (Ngày 1, 3, 7, 14): one look of each plant per day */
export const DAYS = [1, 3, 7, 14];
export const TOOLS: Tool[] = ['water', 'gravel', 'blackBin', 'clearBin'];
/** the clay pots (common.pot's size): top radius and height; the soil's top, a little inside the rim */
const POT_R = 0.15, POT_H = 0.28, SOIL_R = POT_R - 0.014;

/** each soil look: its top (a kind of common.soilTop, and what lies on it) and its cut face (a colour, a band of
 *  another colour at its top or bottom, and what shows in it) */
type LookSpec = { top: Soil; on?: 'frost' | 'cracks' | 'puddles'; cut: string; band?: [string, 'top' | 'bottom', number] };
const LOOKS: Record<SoilLook, LookSpec> = {
  rich: { top: 'dry', cut: '#8d6f57' },
  moist: { top: 'wet', cut: '#5e4536' },
  gravel: { top: 'gravel', cut: '#8f857c' },
  gravelMoist: { top: 'gravelWet', cut: '#6e655d' },
  frozen: { top: 'soil', on: 'frost', cut: '#9a8a7e', band: ['#cfd3d4', 'top', 0.18] },
  dry: { top: 'dry', on: 'cracks', cut: '#9a7d62' },
  // waterlogged soil turns grey low down
  soggy: { top: 'wet', on: 'puddles', cut: '#8a7d70', band: ['#8a9693', 'bottom', 0.45] },
};
/** the roots' colours (FX root.color), each clear on the cut face it goes with */
const ROOT_COLOUR: Record<string, string> = { cream: '#efe3c8', shrivel: '#e0cfa6', rotRoot: '#33261f', dark: '#4f3f33' };
const ICE = '#eef6fb';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a fall with one small bounce: 1 up high, 0 on the table */
const fall = (k: number) => (k < AT.land ? 1 - (k / AT.land) ** 2 : 0.06 * Math.sin(((k - AT.land) / (1 - AT.land)) * Math.PI));

/** one look of a pot's soil: the back half of its top, the front half (it falls away with the pot's front), the cut face */
type Look = { back: any; front: any; cut: any };
/** a pot: its back half (where everything that stays is), the front half on its hinge, its soil looks, its roots */
type PotParts = { group: any; flap: any; label: any; looks: Partial<Record<SoilLook, Look>>; roots: any };

export class Scene1 {
  readonly group: any;
  private m: Models;
  private pots = {} as Record<Pot, PotParts>;
  private soilY = 0;
  /** pot A's plant on day 0 and on each day of md.days; pot B's on day 0 (its later looks come with the outcome) */
  private plantsA: any[] = [];
  private plantB0: any;
  private plantsB: any[] = [];
  private outcomeKey = '';
  private can: any;
  private canPour: any;
  private gravelPot: any;
  private bins = {} as Record<'blackBin' | 'clearBin', any>;
  /** the sealed bin misting up: a little on Ngày 1, a lot from Ngày 3 */
  private mist: any[] = [];
  /** frost when it is cold: around pot B (the back of its rim, the table), and on the front of its rim */
  private frost: any[] = [];
  /** heat shimmer over pot B when it is warm or hot */
  private shimmer: any[] = [];

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, common } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[0];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;

    for (const w of ['A', 'B'] as Pot[]) this.pots[w] = this.buildPot(w);
    this.pots.A.roots = this.roots(L.FX.healthy.root, 1);
    this.pots.A.group.add(this.pots.A.roots);

    const looks = [0, ...DAYS.map((d) => L.progressAt(d, { deadDay: null } as Outcome))];
    this.plantsA = looks.map((k) => this.plant(L.FX.healthy as Visual, k, 1));
    for (const p of this.plantsA) this.pots.A.group.add(p);
    this.plantB0 = this.plant(L.INITIAL_VISUAL, 0, 2);
    this.pots.B.group.add(this.plantB0);

    this.frost = [this.frostBits('back'), this.frostBits('front')];
    this.pots.B.group.add(this.frost[0]);
    this.pots.B.flap.children[0].add(this.frost[1]);
    this.shimmer = [0, 1, 2, 3].map((i) => this.ribbon(i));

    this.can = common.wateringCan({ pour: false });
    this.canPour = common.wateringCan({ pour: true });
    this.gravelPot = common.pot({ r: 0.09, h: 0.15, soil: 'gravel', seed: 5 }).group;
    this.bins.blackBin = common.bin('black', { w: 0.4, h: 0.86, window: 0.6 });
    this.bins.clearBin = common.bin('clear', { w: 0.44, h: 0.9 });
    this.mist = [0.45, 0.9].map((fog) => common.bin('clear', { w: 0.44, h: 0.9, fog }));
    for (const o of [this.can, this.canPour, this.gravelPot, this.bins.blackBin, this.bins.clearBin, ...this.mist, ...this.shimmer]) {
      o.visible = false;
      g.add(o);
    }
  }

  private buildPot(w: Pot): PotParts {
    const { M, common } = this.m, seed = w === 'A' ? 1 : 2;
    const back = common.pot({ half: 'back', seed }), g = back.group, { rb } = common.potShape(POT_R, POT_H);
    this.soilY = back.soilY;
    const label = M.label(w, w === 'A' ? 'ĐỐI CHỨNG' : 'THÍ NGHIỆM', { height: 1.0, scale: 0.16, side: w === 'A' ? -1 : 1 });
    label.position.set(w === 'A' ? -0.12 : 0.12, back.soilY, -0.06);
    g.add(label);
    // the front half hangs on its bottom edge: at the end it tips toward the student and is gone
    const inner = M.group(common.pot({ half: 'front', seed }).group), flap = M.group(inner);
    flap.position.set(0, 0, rb);
    inner.position.set(0, 0, -rb);
    g.add(flap);
    // pot A is watered and rich, like pot B once it is watered; pot B has every look its soil can take
    const looks: PotParts['looks'] = {};
    for (const k of (w === 'A' ? ['moist'] : Object.keys(LOOKS)) as SoilLook[]) {
      const l = (looks[k] = this.soilLook(k, seed));
      g.add(l.back, l.cut);
      inner.add(l.front);
    }
    g.position.set(POT_X[w], Y, POT_Z);
    g.visible = false;
    this.group.add(g);
    return { group: g, flap, label, looks, roots: null };
  }

  /** a soil look of a pot: both halves of its top (each with its half of what lies on it) and its cut face */
  private soilLook(look: SoilLook, seed: number): Look {
    const { M, common } = this.m, S = LOOKS[look], { floor, soilY } = common.potShape(POT_R, POT_H);
    const band = S.band;
    const paint = band ? (c: any) => { const k = (c.y - floor) / (soilY - floor); return (band[1] === 'top' ? k > 1 - band[2] : k < band[2]) ? band[0] : S.cut; } : S.cut;
    const back = M.group(common.soilTop(SOIL_R, soilY, S.top, seed, 'back'), this.onSoil(S.on, 'back', seed));
    // the front half is solid soil too, seen for a moment as it tips away
    const face = common.soilSection(POT_R, POT_H, S.cut, seed, 1, 1).rotateY(Math.PI);
    const front = M.group(common.soilTop(SOIL_R, soilY, S.top, seed, 'front'), this.onSoil(S.on, 'front', seed), M.solid([face], 'solid', { cast: false }));
    // the cut face is in the shade of the pot's back half: lit a little from inside, so the roots on it read clearly
    const cut = M.solid([common.soilSection(POT_R, POT_H, paint, seed), ...this.inCut(look, seed)], 'glow', { cast: false });
    for (const o of [back, front, cut]) o.visible = false;
    return { back, front, cut };
  }

  /** what lies on the soil (frost, cracks, puddles): the part of it on one half of the pot */
  private onSoil(on: LookSpec['on'], half: Half, seed: number) {
    if (!on) return null;
    const { M } = this.m, { part, box, cyl } = M, R = M.K.rng(seed * 17 + on.length), y = this.soilY, parts: any[] = [];
    const keep = (z: number) => (half === 'back' ? z <= 0 : z > 0);
    const spot = (max: number) => { const a = R.range(0, 6.28), d = Math.sqrt(R()) * max; return [Math.cos(a) * d, Math.sin(a) * d]; };
    if (on === 'frost') {
      for (let i = 0; i < 34; i++) {
        const [x, z] = spot(SOIL_R - 0.012), s = R.range(0.006, 0.012), a = R.range(0, 3);
        if (keep(z)) parts.push(part(new M.THREE.OctahedronGeometry(s, 0), ICE, { p: [x, y + 0.003, z], r: [0, a, 0], s: [1, 0.35, 1] }, { amount: 0.4, seed: i }));
      }
    } else if (on === 'cracks') {
      for (let i = 0; i < 5; i++) {
        let [x, z] = spot(SOIL_R - 0.04), a = R.range(0, 6.28);
        for (let j = 0; j < 4; j++) {
          const l = R.range(0.018, 0.032), x1 = x + Math.cos(a) * l, z1 = z + Math.sin(a) * l;
          if (keep((z + z1) / 2) && Math.hypot(x1, z1) < SOIL_R - 0.008) parts.push(part(box(l + 0.003, 0.003, 0.0035), '#5d4636', { p: [(x + x1) / 2, y + 0.001, (z + z1) / 2], r: [0, -a, 0] }, { amount: 0.3, seed: i * 4 + j }));
          x = x1; z = z1; a += R.range(-0.9, 0.9);
        }
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const [x, z] = spot(SOIL_R - 0.045), rp = R.range(0.018, 0.03), sz = R.range(0.6, 1);
        // a puddle lies on one half only, never across the cut
        if (keep(z) && Math.abs(z) > rp * sz) parts.push(part(cyl(rp, rp, 0.002, 7), '#6f8fa0', { p: [x, y + 0.001, z], s: [1, 1, sz] }, { amount: 0.3, seed: i }));
      }
    }
    return parts.length ? M.solid(parts, on === 'puddles' ? 'shiny' : 'solid', { cast: false }) : null;
  }

  /** what shows in the cut face of the soil (pebbles, ice, cracks, water), flat just in front of it */
  private inCut(look: SoilLook, seed: number) {
    const { M, common } = this.m, { part, tris } = M, R = M.K.rng(seed * 23 + look.length), out: any[] = [];
    const { floor, soilY, inner } = common.potShape(POT_R, POT_H), z = 0.0015, span = soilY - floor;
    /** a thin line through the points, facing the student */
    const line = (pts: [number, number][], w: number, colour: string, i: number) => {
      const list: [number, number, number][][] = [];
      for (let j = 0; j + 1 < pts.length; j++) {
        const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * w, ny = ((x1 - x0) / l) * w;
        const a: [number, number, number] = [x0 + nx, y0 + ny, z], b: [number, number, number] = [x0 - nx, y0 - ny, z];
        const c: [number, number, number] = [x1 - nx, y1 - ny, z], d: [number, number, number] = [x1 + nx, y1 + ny, z];
        list.push([a, b, c], [a, c, d]);
      }
      return part(tris(list), colour, {}, { amount: 0.3, seed: i });
    };
    if (look === 'gravel' || look === 'gravelMoist') {
      for (let i = 0; i < 30; i++) {
        const y = floor + 0.008 + R() * (span - 0.016), x = (R() * 2 - 1) * (inner(y) - 0.016), r = R.range(0.008, 0.015);
        out.push(part(new M.THREE.CircleGeometry(r, 5 + (i % 2)), look === 'gravel' ? M.COL.gravel : '#aaa198', { p: [x, y, z], r: [0, 0, R.range(0, 3)], s: [1, R.range(0.6, 0.85), 1] }, { amount: 0.5, seed: i }));
      }
    } else if (look === 'frozen') {
      // ice, most of it near the top
      for (let i = 0; i < 26; i++) {
        const y = soilY - 0.006 - R() ** 1.8 * (span - 0.012), x = (R() * 2 - 1) * (inner(y) - 0.012), s = R.range(0.004, 0.008), a = R.range(0, 3);
        out.push(part(new M.THREE.CircleGeometry(s, 4), ICE, { p: [x, y, z], r: [0, 0, a], s: [0.6, 1, 1] }, { amount: 0.3, seed: i }));
      }
    } else if (look === 'dry') {
      // cracks from the top down
      for (let i = 0; i < 4; i++) {
        let x = (i - 1.5) * 0.06 + R.range(-0.015, 0.015), y = soilY;
        const pts: [number, number][] = [[x, y]], depth = R.range(0.06, 0.12);
        while (y > soilY - depth) { y -= R.range(0.014, 0.026); x += R.range(-0.012, 0.012); pts.push([x, y]); }
        out.push(line(pts, 0.0022, '#5d4636', i));
      }
    } else if (look === 'soggy') {
      for (let i = 0; i < 12; i++) {
        const y = floor + 0.01 + R() * span * 0.4, x = (R() * 2 - 1) * (inner(y) - 0.03), w = R.range(0.012, 0.024);
        out.push(line([[x - w, y], [x + w, y]], 0.0016, '#9fc0cf', i));
      }
    }
    return out;
  }

  /** roots drawn on the cut face, as the logic's root look says */
  private roots(root: Visual['root'], seed: number) {
    const { plants } = this.m;
    const r = plants.rootsFlat({
      len: 0.2 * root.len, spread: root.spread, thick: root.thick, n: Math.max(2, Math.round(9 * (1 - root.sparse))), wave: root.wave,
      width: 0.09, fine: root.len >= 0.9, colour: ROOT_COLOUR[root.color] ?? ROOT_COLOUR.cream, seed,
    });
    r.position.y = this.soilY;
    r.visible = false;
    return r;
  }

  /** frost on pot B's rim (the half that stays, or the half that falls away) and, with the back, on the table round it */
  private frostBits(half: Half) {
    const { M } = this.m, { part } = M, R = M.K.rng(41), parts: any[] = [];
    const oct = (s: number) => new M.THREE.OctahedronGeometry(s, 0);
    for (let i = 0; i < 40; i++) {
      const a = R.range(0, 6.28), d = POT_R + R.range(-0.008, 0.016), s = R.range(0.006, 0.011), z = Math.sin(a) * d;
      if ((half === 'back') === z <= 0) parts.push(part(oct(s), '#f4f9fc', { p: [Math.cos(a) * d, POT_H + 0.002, z], r: [0, a, 0], s: [1, 0.45, 1] }, { amount: 0.4, seed: i }));
    }
    if (half === 'back') {
      for (let i = 0; i < 60; i++) {
        const a = R.range(0, 6.28), d = R.range(0.17, 0.34), s = R.range(0.006, 0.013);
        parts.push(part(oct(s), ICE, { p: [Math.cos(a) * d, 0.002, Math.sin(a) * d], r: [0, a, 0], s: [1, 0.3, 1] }, { amount: 0.4, seed: 100 + i }));
      }
    }
    const m = M.solid(parts, 'glow', { cast: false });
    m.visible = false;
    return m;
  }

  /** a wavy ribbon of warm air, rising and fading (show() moves it) */
  private ribbon(i: number) {
    const { M } = this.m, list: [number, number, number][][] = [], n = 8, h = 0.24, w = 0.012;
    for (let j = 0; j < n; j++) {
      const y0 = (j / n) * h, y1 = ((j + 1) / n) * h, x0 = Math.sin(j * 1.1 + i) * 0.014, x1 = Math.sin((j + 1) * 1.1 + i) * 0.014;
      const w0 = w * Math.sin((Math.PI * j) / n + 0.2), w1 = w * Math.sin((Math.PI * (j + 1)) / n + 0.2);
      list.push([[x0 - w0, y0, 0], [x0 + w0, y0, 0], [x1 + w1, y1, 0]], [[x0 - w0, y0, 0], [x1 + w1, y1, 0], [x1 - w1, y1, 0]]);
    }
    const geo = M.tris(list);
    geo.computeVertexNormals();
    const m = new M.THREE.Mesh(geo, M.glassMat(0.32, '#ffcf8a'));
    m.renderOrder = 3;
    return m;
  }

  /** the plant k of the way from day 0 to the look `to`: sizes move smoothly, leaves turn one by one, lowest first */
  private plant(to: Visual, k: number, seed: number) {
    const { M, plants } = this.m, from = L.INITIAL_VISUAL;
    const v = (key: 'height' | 'leafScale' | 'stem' | 'droop' | 'wilt' | 'leafDrop' | 'rot') => lerp(from[key], to[key], k);
    const total = 5 + Math.round(3 * clamp((v('height') - 10) / 15));
    const fallen = Math.min(total - 1, Math.round(v('leafDrop') * 5));
    const n = total - fallen, turned = Math.round(k * n), C = leafColours(M.COL);
    const colours = Array.from({ length: n }, (_, i) => (i < turned ? (C[to.leafColor] ?? C.green) : C.green));
    // the fallen leaves lie on the back half of the soil, which stays when the pot is cut open
    const p = plants.beanPlant({
      h: 0.02 * v('height'), leaves: n, leafLen: 0.075 * (0.55 + 0.45 * v('leafScale')), colours, droop: v('droop') * 0.8,
      wilt: v('wilt'), fallen, fallenBack: true, thick: v('stem'), seed, stemColour: k >= 0.5 ? (C[to.stemColor] ?? C.green) : C.green, rot: v('rot'),
    });
    p.position.y = this.soilY;
    p.visible = false;
    return p;
  }

  /** pot B's look on each day of md.days and its roots, for this outcome (built when the run starts; kept until a reset) */
  prepare(outcome: Outcome) {
    const key = JSON.stringify(outcome.visual) + outcome.deadDay;
    if (key === this.outcomeKey) return;
    this.clearOutcome();
    this.outcomeKey = key;
    const B = this.pots.B;
    this.plantsB = DAYS.map((d) => this.plant(outcome.visual as Visual, L.progressAt(d, outcome), 2));
    B.roots = this.roots(outcome.visual.root, 2);
    for (const p of [...this.plantsB, B.roots]) B.group.add(p);
  }
  clearOutcome() {
    const B = this.pots.B;
    for (const p of [...this.plantsB, B.roots]) {
      if (!p) continue;
      p.removeFromParent();
      p.traverse((o: any) => o.geometry?.dispose());
    }
    this.plantsB = [];
    B.roots = null;
    this.outcomeKey = '';
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline) {
    // the pots drop onto the table with a small bounce
    for (const w of ['A', 'B'] as Pot[]) {
      const ev = tl.last('pot' + w, t), p = this.pots[w].group;
      p.visible = !!ev;
      if (!ev) continue;
      const k = progress(ev, t);
      p.position.y = Y + 0.35 * fall(k);
      p.scale.setScalar(lerp(0.92, 1, easeOut(k)));
    }

    // pot B's soil: the look after the last tool whose change has come, then how the fourteen days leave it (frozen
    // at once, the others from Ngày 3)
    const run = tl.last('days', t), out: Outcome | undefined = run?.data.outcome;
    let look: SoilLook = 'rich';
    for (const ev of tl.events) if (ev.data?.soil && t >= ev.t0 + SOIL_AT[ev.type as Tool]) look = ev.data.soil;
    if (run && out && t >= run.t0 + (out.soil === 'frozen' ? 0.3 : DUR.day)) look = out.soil as SoilLook;

    // at the end the front half of each pot tips toward the student and is gone: the cut face and the roots show
    const open = tl.last('open', t), e = progress(open, t) ** 3;
    // pot B's flag folds away just before the first bin lands over it (it would poke through the wall); both fold as
    // the pots open, so the camera can come close to the cut faces
    const bin = tl.events.find((ev) => ev.type === 'blackBin' || ev.type === 'clearBin');
    const foldAt: Record<Pot, number> = { A: open?.t0 ?? Infinity, B: Math.min(open?.t0 ?? Infinity, bin ? bin.t0 + AT.bin * bin.dur - 0.4 : Infinity) };
    for (const w of ['A', 'B'] as Pot[]) {
      const P = this.pots[w], now = w === 'A' ? 'moist' : look;
      for (const k in P.looks) {
        const l = P.looks[k as SoilLook]!, on = k === now;
        l.back.visible = l.front.visible = on;
        l.cut.visible = on && !!open;
      }
      const flag = P.label.userData.flag;
      if (t >= foldAt[w]) flag.fold(t, foldAt[w]); else flag.pop(99, 0);
      P.flap.visible = e < 1;
      P.flap.rotation.x = 1.25 * e;
      P.flap.scale.setScalar(Math.max(0.001, 1 - e));
      if (P.roots) P.roots.visible = !!open;
    }

    // the cold: frost on pot B's soil (its frozen look), its rim and the table round it
    const cold = !!run && !!out?.env.cold && t >= run.t0 + 0.3;
    for (const f of this.frost) f.visible = cold;
    // the heat: ribbons of warm air rise over pot B while the days go by (more of them when it is hot)
    const during = !!run && t < run.t0 + run.dur, hot = during && out?.env.hot ? (out.band === 'hot' ? 4 : 2) : 0, still = reducedMotion();
    this.shimmer.forEach((s, i) => {
      s.visible = hot === 4 || (hot === 2 && (i === 1 || i === 2));
      if (!s.visible) return;
      const u = still ? 0.5 : ((t - run!.t0) / 1.3 + i * 0.37) % 1, k = Math.sin(Math.PI * u);
      s.position.set(POT_X.B + (i - 1.5) * 0.065, Y + POT_H + 0.03 + 0.3 * u, POT_Z + (i % 2 ? 0.035 : -0.02));
      s.scale.set(k, 0.7 + 0.3 * k, 1);
    });

    // the watering can comes down beside pot B, pours, and lifts away
    const water = tl.last('water', t), kw = progress(water, t);
    const [p0, p1] = AT.pour, pouring = !!water && kw > p0 && kw < p1;
    this.can.visible = !!water && kw < 1 && !pouring;
    this.canPour.visible = pouring;
    if (water && kw < 1) {
      const lift = kw < p0 ? 1 - easeOut(kw / p0) : kw > p1 ? easeInOut((kw - p1) / (1 - p1)) : 0;
      (pouring ? this.canPour : this.can).position.set(POT_X.B - 0.31, Y + 0.33 + 0.55 * lift, POT_Z);
    }

    // the pot of washed gravel tips into pot B
    const gravel = tl.last('gravel', t), kg = progress(gravel, t);
    this.gravelPot.visible = !!gravel && kg < 1;
    if (gravel && kg < 1) {
      const lift = kg < 0.25 ? 1 - easeOut(kg / 0.25) : kg > 0.75 ? easeInOut((kg - 0.75) / 0.25) : 0;
      const tip = kg < 0.25 ? 0 : kg < 0.45 ? easeInOut((kg - 0.25) / 0.2) : kg < 0.65 ? 1 : kg < 0.75 ? 1 - easeInOut((kg - 0.65) / 0.1) : 0;
      this.gravelPot.position.set(POT_X.B - 0.2, Y + 0.42 + 0.5 * lift, POT_Z);
      this.gravelPot.rotation.z = -1.9 * tip;
    }

    // the bins come down over pot B and stay (the sealed one mists up over the days); after the fourteen days they
    // lift away so pot B can be seen
    const kl = progress(tl.last('lift', t), t);
    const mist = run && out?.env.sealed ? (t >= run.t0 + DUR.day ? 2 : t >= run.t0 + 0.6 ? 1 : 0) : 0;
    for (const b of ['blackBin', 'clearBin'] as const) {
      const ev = tl.last(b, t), on = !!ev && kl < 1, looks = b === 'clearBin' ? [this.bins.clearBin, ...this.mist] : [this.bins.blackBin];
      looks.forEach((o, i) => (o.visible = on && i === (b === 'clearBin' ? mist : 0)));
      if (!ev || !on) continue;
      const y = Y + 0.9 * (1 - easeOut(progress(ev, t))) + 1.4 * easeInOut(kl);
      for (const o of looks) o.position.set(POT_X.B, y, POT_Z);
    }

    // the plants: day 0 until the run, then one look per day of md.days, each opening with a small pop
    const day = run ? Math.min(DAYS.length - 1, Math.floor((t - run.t0) / DUR.day)) : -1;
    const pop = run ? lerp(0.94, 1, easeOut(clamp((t - run.t0 - Math.max(0, day) * DUR.day) / 0.35))) : 1;
    this.plantsA.forEach((p, i) => {
      p.visible = i === day + 1;
      p.scale.setScalar(i > 0 ? pop : 1);
    });
    const later = !!run && this.plantsB.length > 0;
    this.plantB0.visible = !later;
    this.plantsB.forEach((p, i) => {
      p.visible = later && i === day;
      p.scale.setScalar(pop);
    });
  }
}

/** leaf and stem colours of the logic's looks: soft ones from the palette's family */
function leafColours(COL: any): Record<string, string> {
  const mix = (a: string, b: string, k: number) => {
    const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return '#' + A.map((x, i) => Math.round(lerp(x, B[i], k)).toString(16).padStart(2, '0')).join('');
  };
  return {
    green: COL.bean, stemGreen: COL.bean, paleGreen: COL.paleLeaf,
    paleYellow: mix(COL.paleLeaf, COL.yellowLeaf, 0.5), brownYellow: mix(COL.yellowLeaf, COL.brownLeaf, 0.5),
    white: mix(COL.paleLeaf, '#f3efd9', 0.6), brownGreen: mix(COL.bean, COL.brownLeaf, 0.55),
    bruised: mix(COL.bean, '#5d6450', 0.6), yellowGreen: mix(COL.bean, COL.yellowLeaf, 0.4),
    yellowGreen2: mix(COL.bean, COL.yellowLeaf, 0.55), brown: COL.brownLeaf,
  };
}
