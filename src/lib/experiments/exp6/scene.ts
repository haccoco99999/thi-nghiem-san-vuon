// Experiment 6 in 3D (PART 2, EXPERIMENT 6): four labelled places on the table, the four clay pots that go on them,
// the samples (a mung bean seed, a sweet potato root, a potato with eyes, a kalanchoe leaf) that fall into them, the
// watering can that comes to each pot, the days that go by (each sample grows its plantlets), the paper markers of the
// classification and, at the end, the grown plants with a paper flag over each pot used.
// Everything is built at the start (and again at a reset) and hidden; show(t) sets the picture for experiment time t
// from the event log only (it never changes the lab's state), so it can be called any number of times per frame.
import { createModels, TABLE_Y, type Models } from '$lib/models';
import { SPOTS } from '$lib/world/garden';
import { progress, type Timeline } from '$lib/core/clock';
import type { Box } from '$lib/world/pick';
import type { V3 } from '$lib/models/kit';
import TEXT from '$lib/content/exp6';
import { marker, placePad } from './models';

const md = TEXT.md;
const Y = TABLE_Y;
/** the four places, left to right (the spot's own frame); the pots stand on the back part of their pads */
export const POT_X = [-0.9, -0.3, 0.3, 0.9] as const;
export const POT_Z = 0;
export const PAD_Z = 0.1;
export const PAD = { w: 0.44, d: 0.52 };
/** the clay pots (common.pot): top radius and height; the soil's top is SOIL_Y over the table */
export const POT_R = 0.13, POT_H = 0.24, SOIL_Y = POT_H - 0.035;
/** seconds of experiment time: a pot or a sample falling in, the can's visit, one day of md.days, one stage of the
 *  growing up (md.stages), a marker card going in, the flags at the end */
export const DUR = { pot: 0.6, sample: 0.7, water: 2.2, day: 2.2, settle: 0.8, stage: 2.0, card: 0.5, end: 1.4 };
/** the moments of the animations, as fractions of their length: a pot lands, the can pours */
export const AT = { land: 0.7, pour: [0.22, 0.74] } as const;
/** how far each look has grown (sprouts.ts: 0 the sample, 1 the plantlets of NGÀY 14, 2 a grown plant): the days of
 *  md.days (NGÀY 0, 2, 4, 7, 14), then CÂY LỚN DẦN and CÂY TRƯỞNG THÀNH (CÂY CON is the look of NGÀY 14) */
export const GROW = [0, 0.2, 0.42, 0.68, 1, 1.5, 2];
export const LOOKS = GROW.length;
/** the looks are drawn a little larger as they grow, so the young plants read from the wide shot */
const SIZE = GROW.map((g) => 1 + 0.15 * g);
/** the run of the days lasts this long: four days after NGÀY 0, and a moment on NGÀY 14 */
export const RUN = (md.days.length - 1) * DUR.day + DUR.settle;
/** the growing up: CÂY CON, CÂY LỚN DẦN, CÂY TRƯỞNG THÀNH, and a moment on the last */
export const GROW_RUN = (Object.keys(md.stages).length - 1) * DUR.stage + DUR.settle;
/** each sample turned a little on its soil, so its shape reads from the front */
const TURN = [0.3, 0.25, 0.5, 0.6];
/** where the marker card stands in its pot (in front of the plant, to its right) and where the flag's pin is */
const MARKER_AT: V3 = [0.06, SOIL_Y - 0.004, 0.075];
const FLAG_AT: V3 = [-0.1, SOIL_Y, -0.08];
/** the flags' size (the kit's default 0.22 is for a garden, not a table of pots 0.6 apart) */
const FLAG_SCALE = 0.16;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** a fall with one small bounce: 1 up high, 0 down */
const fall = (k: number) => (k < AT.land ? 1 - (k / AT.land) ** 2 : 0.06 * Math.sin(((k - AT.land) / (1 - AT.land)) * Math.PI));

/** the boxes of the drop zones and the hotspots (the spot's own frame) */
export const placeBox = (i: number): Box => [[POT_X[i] - PAD.w / 2, Y - 0.01, PAD_Z - PAD.d / 2], [POT_X[i] + PAD.w / 2, Y + 0.3, PAD_Z + PAD.d / 2]];
export const potBox = (i: number): Box => [[POT_X[i] - 0.17, Y, POT_Z - 0.17], [POT_X[i] + 0.17, Y + POT_H + 0.08, POT_Z + 0.17]];
export const plantBox = (i: number): Box => [[POT_X[i] - 0.2, Y, POT_Z - 0.2], [POT_X[i] + 0.2, Y + POT_H + 0.26, POT_Z + 0.2]];
/** where the close-ups look: a pot's soil (the magnifier), a pot and its plant (a pot clicked) */
export const soilAt = (i: number): V3 => [POT_X[i], Y + SOIL_Y + 0.03, POT_Z];
export const plantAt = (i: number): V3 => [POT_X[i], Y + POT_H + 0.08, POT_Z];

/** which look a pot shows at time t of a run (−1: none yet): the day reached, then the stage of the growing up */
export function lookAt(t: number, run?: { t0: number }, grow?: { t0: number }): { look: number; since: number } {
  if (grow && t >= grow.t0) {
    const k = Math.min(2, Math.floor((t - grow.t0) / DUR.stage));
    return { look: 4 + k, since: grow.t0 + k * DUR.stage };
  }
  if (run && t >= run.t0) {
    const d = Math.min(md.days.length - 1, Math.floor((t - run.t0) / DUR.day));
    return { look: d, since: run.t0 + d * DUR.day };
  }
  return { look: 0, since: -Infinity };
}

type PotParts = { group: any; dry: any; wet: any; looks: any[]; marker: any; flag: any };

export class Scene6 {
  readonly group: any;
  private m: Models;
  private pots: PotParts[] = [];
  private can: any;
  private canPour: any;

  constructor(kits: any) {
    const m = (this.m = createModels(kits));
    const { M, common } = m;
    const g = (this.group = M.group());
    const sp = SPOTS[5];
    g.position.set(sp.x, 0, sp.z);
    g.rotation.y = sp.yaw;

    for (let i = 0; i < 4; i++) {
      const word = md.places[i].split('–').pop()!.trim();
      const pad = placePad(m, i + 1, word, PAD);
      pad.position.set(POT_X[i], Y, PAD_Z);
      g.add(pad);
      this.pots.push(this.buildPot(i));
    }
    this.can = common.wateringCan({ pour: false });
    this.canPour = common.wateringCan({ pour: true });
    for (const o of [this.can, this.canPour]) {
      o.visible = false;
      g.add(o);
    }
  }

  private buildPot(i: number): PotParts {
    const { M, common, sprouts } = this.m, seed = i + 1;
    const p = common.pot({ r: POT_R, h: POT_H, soil: 'dry', seed }), g = p.group;
    // common.pot adds the soil's top last: the dry look; the wet one takes its place once the can has poured
    const dry = g.children[g.children.length - 1];
    const wet = common.soilTop(POT_R - 0.014, p.soilY, 'wet', seed);
    wet.visible = false;
    g.add(wet);
    const grow = [sprouts.beanSprout, sprouts.sweetPotato, sprouts.potato, sprouts.kalanchoe][i];
    const looks = GROW.map((k) => {
      const o = grow(k);
      o.position.y = p.soilY + 0.002;
      o.rotation.y = TURN[i];
      o.visible = false;
      g.add(o);
      return o;
    });
    const mk = marker(this.m, md.classify.cards[i]);
    mk.position.set(MARKER_AT[0], MARKER_AT[1], MARKER_AT[2]);
    mk.rotation.y = -0.25;
    mk.visible = false;
    g.add(mk);
    // the flag's words copy the panel's list md.compare (the picture is decorative), as big as four flags allow inside
    // the picture: the last pot's flag points left, and neighbours stand at two heights (0.56 and 0.40 above the soil)
    // so they never meet
    const side = i === 3 ? -1 : 1;
    const flag = M.label(i + 1, md.compare[i], { height: (i % 2 ? 0.4 : 0.56) / FLAG_SCALE, scale: FLAG_SCALE, side });
    flag.position.set(side * FLAG_AT[0], FLAG_AT[1], FLAG_AT[2]);
    flag.visible = false;
    g.add(flag);
    g.position.set(POT_X[i], Y, POT_Z);
    g.visible = false;
    this.group.add(g);
    return { group: g, dry, wet, looks, marker: mk, flag };
  }

  /** the picture at experiment time t */
  show(t: number, tl: Timeline) {
    const run = tl.last('days', t), growUp = tl.last('grow', t), end = tl.last('end', t);
    const active: boolean[] = run?.data.active ?? [false, false, false, false];
    let order = 0;
    this.pots.forEach((P, i) => {
      // the pot drops onto its place with a small bounce
      const ev = tl.last('pot' + i, t);
      P.group.visible = !!ev;
      if (!ev) return;
      const k = progress(ev, t);
      P.group.position.y = Y + 0.35 * fall(k);
      P.group.scale.setScalar(lerp(0.92, 1, easeOut(k)));

      // the soil darkens as the can pours into it
      const wet = tl.all('water').some((w) => w.data.i === i && t >= w.t0 + ((AT.pour[0] + AT.pour[1]) / 2) * w.dur);
      P.dry.visible = !wet;
      P.wet.visible = wet;

      // the sample falls in; the pots that grow change their look each day (and each stage), with a small pop
      const s = tl.last('sample' + i, t);
      const { look, since } = active[i] ? lookAt(t, run, growUp) : { look: 0, since: -Infinity };
      const pop = lerp(0.94, 1, easeOut(clamp((t - since) / 0.35)));
      P.looks.forEach((o, j) => {
        o.visible = !!s && j === look;
        if (!o.visible) return;
        const ks = progress(s, t);
        o.position.y = SOIL_Y + 0.002 + 0.3 * fall(ks);
        o.scale.setScalar((j > 0 ? pop : 1) * SIZE[j]);
      });

      // the classification's marker card goes into the soil, in front of the plant
      const c = tl.last('card' + i, t);
      P.marker.visible = !!c;
      if (c) P.marker.position.y = MARKER_AT[1] + 0.25 * fall(progress(c, t));

      // at the end, a paper flag over each pot used, one after the other
      const flag = P.flag.userData.flag;
      if (end && active[i]) flag.pop(t, end.t0 + 0.2 * order++);
      else P.flag.visible = false;
    });

    // the watering can comes down beside its pot, pours, and lifts away; a visit that follows another one straight
    // away slides over from the pot before instead of appearing
    const water = tl.last('water', t), kw = progress(water, t);
    const [p0, p1] = AT.pour, pouring = !!water && kw > p0 && kw < p1;
    this.can.visible = !!water && kw < 1 && !pouring;
    this.canPour.visible = pouring;
    if (water && kw < 1) {
      const lift = kw < p0 ? 1 - easeOut(kw / p0) : kw > p1 ? easeInOut((kw - p1) / (1 - p1)) : 0;
      const before = tl.all('water').filter((w) => w.t0 < water.t0).pop();
      const to = POT_X[water.data.i], from = before && Math.abs(before.t0 + before.dur - water.t0) < 0.05 ? POT_X[before.data.i] : to;
      const x = lerp(from, to, kw < p0 ? easeInOut(kw / p0) : 1);
      (pouring ? this.canPour : this.can).position.set(x - 0.31, Y + 0.29 + 0.55 * lift, POT_Z);
    }
  }
}
