// Experiment 2 in 3D (PART 2, EXPERIMENT 2): the potted plant on the observation table, the tools that come to it
// (the watering can, the fertiliser bag, the magnifier, the transparent box), the close-up of one leaf with the O₂ and
// CO₂ molecules (dark around it for respiration, bright sun for photosynthesis), the pot cut open with its roots, and
// the water and mineral beads rising from the roots to the leaves. Everything is built at the start (and again at a
// reset) and hidden; show(t) sets the picture for experiment time t from the event log only.
import { TABLE_Y } from '$lib/models';
import { SPOTS } from '$lib/world/garden';
import { progress, type Ev, type Timeline } from '$lib/core/clock';
import { reducedMotion } from '$lib/core/motion';
import { SHARED } from '$lib/content/shared';
import {
  createExp2Models, CLOSE_AT, CLOSE_LEAF, FRESH, LEAF_COUNT, POT_H, POT_R, SOIL_Y, gasPoint, leafCentre, leafT, stemAt,
  type Exp2Models, type GasId,
} from './models';

const Y = TABLE_Y;
type V3 = [number, number, number];
export type View = 'table' | 'leaf' | 'root';
export type Light = 'day' | 'dark' | 'sun';
export type Process = 'resp' | 'photo';
export type Part = 'leaf' | 'stem' | 'soil';
/** what the scene looks like from a moment on (the lab adds one whenever it changes; show() eases between them) */
export type Look = { view: View; light: Light; cut: boolean; fresh: number; process: Process | null; step: number; synth: boolean };
export const FIRST_LOOK: Look = { view: 'table', light: 'day', cut: false, fresh: 0, process: null, step: 0, synth: false };
/** seconds of experiment time */
export const DUR = { pot: 0.6, water: 2.6, minerals: 2.4, beads: 3.4, gas: 1.0, box: 0.8, look: 1.1, mag: 0.35 };
/** moments of the animations, as fractions of their length: the pot lands, the can pours, the bag tips, the soil wets */
export const AT = { land: 0.7, pour: [0.25, 0.72], tip: [0.3, 0.68], wet: 0.5 } as const;
/** where the magnifier hovers for each part, and the point it looks at */
export const MAG_AT: Record<Part, V3> = { leaf: CLOSE_AT, stem: stemAt(0.22), soil: [0.05, SOIL_Y - 0.01, 0.06] };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** a fall with one small bounce: 1 up high, 0 on the table */
const fall = (k: number) => (k < AT.land ? 1 - (k / AT.land) ** 2 : 0.06 * Math.sin(((k - AT.land) / (1 - AT.land)) * Math.PI));
/** a pop: 0 → a little over 1 → 1 */
const pop = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : easeOut(k) + 0.12 * Math.sin(k * Math.PI));
/** the point k (0..1) of the way along a path of points */
const along = (pts: V3[], k: number): V3 => {
  const f = clamp(k) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f));
  return mix(pts[i], pts[i + 1], f - i);
};
/** the last event of a type that has started by t (the latest start: an event may be added with a delay) */
export function lastEv<D>(tl: Timeline, type: string, t: number): Ev<D> | undefined {
  let best: Ev<D> | undefined;
  for (const e of tl.events) if (e.type === type && e.t0 <= t && (!best || e.t0 >= best.t0)) best = e as Ev<D>;
  return best;
}
/** the look at t and the one before it, with how far the change has come */
export function lookAt(tl: Timeline, t: number): { cur: Look; prev: Look; k: number } {
  let cur: Ev<Look> | undefined, prev: Ev<Look> | undefined;
  for (const e of tl.events) {
    if (e.type !== 'look' || e.t0 > t) continue;
    if (!cur || e.t0 >= cur.t0) { prev = cur; cur = e as Ev<Look>; }
    else if (!prev || e.t0 >= prev.t0) prev = e as Ev<Look>;
  }
  return { cur: cur?.data ?? FIRST_LOOK, prev: prev?.data ?? FIRST_LOOK, k: cur ? progress(cur, t) : 1 };
}
const LIGHT = { day: [0, 0], dark: [1, 0], sun: [0, 1] } as const;

/** the paths of the beads: from a root tip up the main root, the stem, out to a leaf (in front of the cut face) */
const BEADS = 8, Z = 0.018;
function beadPath(i: number, fresh: number): V3[] {
  const s = i % 2 ? 1 : -1, r = (i * 0.37) % 1, leaf = (i * 3 + 1) % LEAF_COUNT;
  const tip: V3 = [s * (0.04 + 0.06 * r), SOIL_Y - 0.07 - 0.09 * ((i * 0.53) % 1), Z];
  const pts: V3[] = [tip, [s * 0.012, SOIL_Y - 0.05, Z], [0, SOIL_Y - 0.01, Z]];
  for (const t of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) if (t < leafT(leaf)) { const p = stemAt(t); pts.push([p[0], p[1], p[2] + 0.012]); }
  const c = leafCentre(leaf, FRESH[fresh]), j = stemAt(leafT(leaf));
  pts.push([j[0], j[1], j[2] + 0.012], c);
  return pts;
}
/** the gas flows of the synthesis: a molecule moving into or out of a leaf (out to a point in the air beyond it) */
const FLOWS: { gas: 'o2' | 'co2'; leaf: number; out: boolean }[] = [
  { gas: 'co2', leaf: 5, out: false }, { gas: 'o2', leaf: 5, out: true }, { gas: 'co2', leaf: 2, out: false },
  { gas: 'o2', leaf: 2, out: true }, { gas: 'o2', leaf: 7, out: false }, { gas: 'co2', leaf: 7, out: true },
];
function flowPath(f: (typeof FLOWS)[number], fresh: number): [V3, V3] {
  const c = leafCentre(f.leaf, FRESH[fresh]), j = stemAt(leafT(f.leaf));
  const d = [c[0] - j[0], 0, c[2] - j[2]], n = Math.hypot(d[0], d[2]) || 1;
  const far: V3 = [c[0] + (d[0] / n) * 0.2, c[1] + (f.out ? 0.1 : 0.05), c[2] + (d[2] / n) * 0.2];
  return f.out ? [c, far] : [far, c];
}
/** the gases drifting inside the transparent box */
const BOX_GAS: { gas: 'o2' | 'co2'; p: V3 }[] = [
  { gas: 'o2', p: [-0.15, Y + 0.6, 0.12] }, { gas: 'co2', p: [0.14, Y + 0.68, -0.1] }, { gas: 'o2', p: [0.16, Y + 0.45, 0.14] },
  { gas: 'co2', p: [-0.14, Y + 0.42, -0.12] }, { gas: 'o2', p: [0.02, Y + 0.76, 0.1] }, { gas: 'co2', p: [-0.05, Y + 0.7, -0.15] },
];
/** more molecules in the air of the close-up, smaller and further out (not for dragging) */
const AIR: { gas: 'o2' | 'co2'; o: V3 }[] = [
  { gas: 'co2', o: [-0.24, -0.04, -0.06] }, { gas: 'o2', o: [0.25, 0.12, 0.02] }, { gas: 'co2', o: [-0.07, 0.15, -0.1] },
  { gas: 'o2', o: [0.12, -0.08, 0.1] }, { gas: 'o2', o: [-0.2, 0.14, 0.04] }, { gas: 'co2', o: [0.22, -0.03, -0.12] },
];
const GAS_IDS: GasId[] = ['o2-env', 'co2-env', 'o2-leaf', 'co2-leaf'];
const BOX_W = 0.5, BOX_H = 0.84;

export class Scene2 {
  readonly group: any;
  private x: Exp2Models;
  private body: any;
  private pots: { whole: any[]; cut: any[] } = { whole: [], cut: [] };
  private roots: any;
  private plants: any[] = [];
  private granules: any[] = [];
  private can: any;
  private canPour: any;
  private bag: any;
  private box: any;
  private boxGas: any[] = [];
  private mag: any;
  private gas = {} as Record<GasId, any>;
  private flying = {} as Record<'o2' | 'co2', any>;
  private air: any[] = [];
  private beads = { water: [] as any[], minerals: [] as any[] };
  private flows: any[] = [];
  private dark: any;
  private warm: any;
  private sun: any;
  private moon: any;

  constructor(kits: any) {
    const x = (this.x = createExp2Models(kits));
    const { M, m } = x, { common, plants } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[1];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;

    const stand = x.stand(SHARED.zones.observe.toLocaleUpperCase('vi'));
    stand.position.set(0, Y, 0.28);
    g.add(stand);

    // the pot with its plant: falls onto the table when placed; four pots (whole or cut open, dry or wet soil)
    const body = (this.body = M.group());
    for (const cut of [false, true]) for (const soil of ['dry', 'wet'] as const) {
      const p = common.pot({ r: POT_R, h: POT_H, soil, cut, seed: 3 }).group;
      p.position.y = Y;
      (cut ? this.pots.cut : this.pots.whole).push(p);
      body.add(p);
    }
    this.roots = x.roots();
    this.roots.position.set(0, SOIL_Y, 0);
    body.add(this.roots);
    this.plants = FRESH.map((f) => {
      const p = plants.leafyPlant({ fresh: f, seed: 2 });
      p.position.set(0, SOIL_Y, 0);
      body.add(p);
      return p;
    });
    this.granules = [x.granules(), x.granules()];
    this.granules[0].position.set(0, SOIL_Y, -0.03);
    this.granules[1].position.set(0.02, SOIL_Y + 0.12, -0.03);
    for (const q of this.granules) body.add(q);
    g.add(body);

    this.can = common.wateringCan({ pour: false });
    this.canPour = common.wateringCan({ pour: true });
    this.bag = x.bag();
    this.box = common.clearBox(BOX_W, BOX_H);
    this.mag = common.magnifier({ lens: 0.07 });
    for (const id of GAS_IDS) this.gas[id] = x.molecule(id.startsWith('o2') ? 'o2' : 'co2', 0.55);
    this.flying = { o2: x.molecule('o2', 0.55), co2: x.molecule('co2', 0.55) };
    this.air = AIR.map((a) => x.molecule(a.gas, 0.38));
    this.boxGas = BOX_GAS.map((b) => x.molecule(b.gas, 0.42));
    this.flows = FLOWS.map((f) => x.molecule(f.gas, 0.4));
    for (let i = 0; i < BEADS; i++) { this.beads.water.push(x.bead('water')); this.beads.minerals.push(x.bead('minerals')); }
    this.dark = x.shade('#0b1530');
    this.warm = x.shade('#ffb347', true);
    this.sun = x.sun();
    this.moon = x.moon();
    const loose = [this.can, this.canPour, this.bag, this.box, this.mag, ...Object.values(this.gas), this.flying.o2, this.flying.co2, ...this.air,
      ...this.boxGas, ...this.flows, ...this.beads.water, ...this.beads.minerals, this.dark, this.warm, this.sun, this.moon];
    for (const o of loose) g.add(o);
    for (const o of [body, ...loose, ...this.granules]) o.visible = false;
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline) {
    const still = reducedMotion();
    const { cur, prev, k } = lookAt(tl, t), kk = easeInOut(k);
    // the pot and its plant
    const pot = lastEv(tl, 'pot', t);
    this.body.visible = !!pot;
    this.body.position.y = pot ? 0.3 * fall(progress(pot, t)) : 0;
    const water = lastEv(tl, 'water', t), wet = !!water && progress(water, t) >= AT.wet;
    this.pots.whole.forEach((p, i) => (p.visible = !cur.cut && i === (wet ? 1 : 0)));
    this.pots.cut.forEach((p, i) => (p.visible = cur.cut && i === (wet ? 1 : 0)));
    this.roots.visible = cur.cut;
    this.plants.forEach((p, i) => (p.visible = i === cur.fresh));
    const grow = cur.fresh !== prev.fresh ? 1 + 0.05 * Math.sin(Math.PI * k) : 1;
    this.plants[cur.fresh].scale.setScalar(grow);

    this.showWater(t, tl, water);
    this.showMinerals(t, tl);
    this.showBox(t, tl, still);
    this.showMag(t, tl);
    this.showBeads(t, tl, cur, still);
    this.showGases(t, tl, cur, prev, kk, still);

    // the light: dark around everything for respiration, a warm wash and the sun for photosynthesis
    const [d0, s0] = LIGHT[prev.light], [d1, s1] = LIGHT[cur.light], dark = lerp(d0, d1, kk), sunny = lerp(s0, s1, kk);
    this.dark.visible = dark > 0.001;
    this.dark.material.opacity = 0.58 * dark;
    this.warm.visible = sunny > 0.001;
    this.warm.material.opacity = 0.16 * sunny;
    this.dark.position.set(CLOSE_AT[0], CLOSE_AT[1], CLOSE_AT[2]);
    this.warm.position.copy(this.dark.position);
    this.sun.visible = sunny > 0.001;
    this.sun.position.set(CLOSE_AT[0] - 0.19, CLOSE_AT[1] + 0.15, CLOSE_AT[2] - 0.2);
    this.sun.scale.setScalar(Math.max(0.001, sunny));
    this.sun.rotation.z = still ? 0 : t * 0.25;
    this.moon.visible = dark > 0.001;
    this.moon.position.set(CLOSE_AT[0] - 0.19, CLOSE_AT[1] + 0.15, CLOSE_AT[2] - 0.2);
    this.moon.scale.setScalar(Math.max(0.001, dark));
  }

  private showWater(t: number, tl: Timeline, water: Ev | undefined) {
    const kw = progress(water, t), [p0, p1] = AT.pour, pouring = !!water && kw > p0 && kw < p1;
    this.can.visible = !!water && kw < 1 && !pouring;
    this.canPour.visible = pouring;
    if (water && kw < 1) {
      const lift = kw < p0 ? 1 - easeOut(kw / p0) : kw > p1 ? easeInOut((kw - p1) / (1 - p1)) : 0;
      (pouring ? this.canPour : this.can).position.set(-0.31, Y + POT_H + 0.06 + 0.5 * lift, 0.03);
    }
  }
  private showMinerals(t: number, tl: Timeline) {
    const ev = lastEv(tl, 'minerals', t), km = progress(ev, t), [a, b] = AT.tip;
    this.bag.visible = !!ev && km < 1;
    if (ev && km < 1) {
      const lift = km < 0.2 ? 1 - easeOut(km / 0.2) : km > 0.8 ? easeInOut((km - 0.8) / 0.2) : 0;
      const tip = km < a ? 0 : km < a + 0.12 ? easeInOut((km - a) / 0.12) : km < b ? 1 : km < 0.8 ? 1 - easeInOut((km - b) / (0.8 - b)) : 0;
      this.bag.position.set(0.26 - 0.04 * tip, Y + POT_H + 0.1 + 0.45 * lift, -0.02);
      this.bag.rotation.z = 1.75 * tip;
    }
    // the granules fall from the bag onto the soil and stay there
    const falling = !!ev && km > a + 0.06 && km < b + 0.1;
    this.granules[1].visible = falling;
    if (falling) this.granules[1].position.y = SOIL_Y + 0.12 * (1 - ((km - a - 0.06) / (b + 0.04 - a)) % 1);
    this.granules[0].visible = !!ev && km > a + 0.15;
  }
  private showBox(t: number, tl: Timeline, still: boolean) {
    const ev = lastEv<{ on: boolean }>(tl, 'box', t), kb = progress(ev, t);
    const on = !!ev && ev.data.on, vis = !!ev && (on || kb < 1);
    this.box.visible = vis;
    if (vis) {
      const up = on ? 1 - easeOut(kb) : easeInOut(kb);
      this.box.position.set(0.25 * (on ? 0 : up), Y + 0.6 * up, -0.1 * (on ? 0 : up));
    }
    const inside = on && kb >= 1;
    this.boxGas.forEach((m, i) => {
      m.visible = inside;
      if (!inside) return;
      const p = BOX_GAS[i].p, w = still ? 0 : t * 0.6 + i * 1.7;
      m.position.set(p[0] + 0.03 * Math.sin(w), p[1] + 0.025 * Math.sin(w * 1.3 + 1), p[2] + 0.03 * Math.cos(w * 0.8));
      m.rotation.set(0.3 * Math.sin(w * 0.7), w * 0.5, 0.2);
    });
  }
  private showMag(t: number, tl: Timeline) {
    const ev = lastEv<{ target: Part | null; was: Part | null }>(tl, 'mag', t), km = progress(ev, t);
    const target = ev?.data.target ?? (km < 1 ? ev?.data.was : null) ?? null;
    this.mag.visible = !!ev && !!target;
    if (!ev || !target) return;
    const s = ev.data.target ? pop(km) : 1 - easeInOut(km), p = MAG_AT[target];
    this.mag.scale.setScalar(Math.max(0.001, s));
    // it hovers in front of the part, its lens turned to the camera, its handle down and to the right
    this.mag.position.set(p[0] + 0.02, p[1] + 0.03, p[2] + 0.12);
    this.mag.rotation.set(1.25, 0, -0.6);
  }
  private showBeads(t: number, tl: Timeline, cur: Look, still: boolean) {
    const ev = lastEv<{ kind: 'water' | 'minerals' }>(tl, 'beads', t), kb = progress(ev, t);
    for (const kind of ['water', 'minerals'] as const) {
      const run = ev && ev.data.kind === kind && kb < 1;
      this.beads[kind].forEach((b, i) => {
        let u = -1;
        if (cur.synth) u = still ? (i / BEADS + (kind === 'water' ? 0 : 0.06)) % 1 : ((t / 3.2) + i / BEADS + (kind === 'water' ? 0 : 0.06)) % 1;
        else if (run) u = (kb * DUR.beads - i * 0.17) / (DUR.beads - BEADS * 0.17);
        b.visible = u > 0 && u < 1;
        if (!b.visible) return;
        b.position.set(...along(beadPath(i + (kind === 'water' ? 0 : 1), cur.fresh), u));
        b.scale.setScalar(Math.min(1, u * 8, (1 - u) * 8));
      });
    }
  }
  private showGases(t: number, tl: Timeline, cur: Look, prev: Look, kk: number, still: boolean) {
    const close = cur.view === 'leaf' && !cur.synth;
    const bob = (i: number, a = 0.006): V3 => (still ? [0, 0, 0] : [a * Math.sin(t * 1.3 + i * 2.1), a * Math.sin(t * 1.7 + i), a * Math.cos(t * 1.1 + i * 1.3)]);
    const inLeaf = cur.process && cur.step === 1;
    for (const id of GAS_IDS) {
      const m = this.gas[id], env = id.endsWith('env');
      m.visible = close && (env || !!inLeaf);
      if (!m.visible) continue;
      const p = gasPoint(id, cur.fresh), b = bob(GAS_IDS.indexOf(id), env ? 0.006 : 0.002);
      m.position.set(p[0] + b[0], p[1] + b[1], p[2] + b[2]);
      m.rotation.set(0.2, env ? (still ? 0.4 : t * 0.4 + (id.startsWith('o2') ? 0 : 1)) : 0.5, 0.1);
      // the leaf's two molecules come in as the move before them ends
      m.scale.setScalar(env ? 1 : Math.max(0.001, prev.step !== 1 ? pop(kk) : 1));
    }
    this.air.forEach((m, i) => {
      m.visible = close;
      if (!close) return;
      const a = AIR[i].o, b = bob(i + 4, 0.012);
      m.position.set(CLOSE_AT[0] + a[0] + b[0], CLOSE_AT[1] + a[1] + b[1], CLOSE_AT[2] + a[2] + b[2]);
      m.rotation.set(0.3, still ? i : t * 0.3 + i, 0.2);
    });
    // a correct move: the molecule flies from where it was to where it went (out of the leaf: on into the air)
    const ev = lastEv<{ gas: 'o2' | 'co2'; from: 'env' | 'leaf'; to: 'env' | 'leaf'; fresh: number }>(tl, 'gas', t), kg = progress(ev, t);
    for (const gas of ['o2', 'co2'] as const) {
      const m = this.flying[gas], on = !!ev && ev.data.gas === gas && kg < 1;
      m.visible = on;
      if (!on || !ev) continue;
      const a = gasPoint(`${gas}-${ev.data.from}` as GasId, ev.data.fresh);
      let b = gasPoint(`${gas}-${ev.data.to}` as GasId, ev.data.fresh);
      if (ev.data.to === 'env') b = [b[0] + (b[0] - CLOSE_AT[0]) * 0.6, b[1] + 0.06, b[2]];
      m.position.set(...mix(a, b, easeInOut(kg)));
      m.rotation.set(0.2, kg * 3, 0.1);
      m.scale.setScalar(ev.data.to === 'env' ? Math.max(0.001, 1 - clamp((kg - 0.75) / 0.25)) : 1);
    }
    // the synthesis: gases going into and out of several leaves at once
    this.flows.forEach((m, i) => {
      m.visible = cur.synth;
      if (!cur.synth) return;
      const [a, b] = flowPath(FLOWS[i], cur.fresh), u = still ? 0.5 : (t / 2.6 + i / FLOWS.length) % 1;
      m.position.set(...mix(a, b, u));
      m.scale.setScalar(Math.max(0.001, Math.min(1, u * 6, (1 - u) * 6)));
      m.rotation.set(0.2, u * 4, 0.1);
    });
  }
}
