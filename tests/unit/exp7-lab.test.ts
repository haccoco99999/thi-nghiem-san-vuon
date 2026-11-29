// Experiment 7: the pure parts of the lab screen (src/lib/experiments/exp7): how zones map to the logic's words, that
// the drop zones hold the places they stand for, that the caterpillar and the butterflies are drawn from the timeline
// alone, that the progress bar follows the logic through a whole play, and that every message key the screen can meet
// resolves to a text of APPENDIX B.
import { describe, it, expect } from 'vitest';
import * as L from '../../src/lib/logic/exp7.js';
import TEXT from '../../src/lib/content/exp7';
import { resolveMsg } from '../../src/lib/core/messages';
import { Timeline } from '../../src/lib/core/clock';
import { STAGE_ORDER, biteAt, butterflyZone, foodAt, lensTarget, slotOf, stageId, stageOf, toSteps } from '../../src/lib/experiments/exp7/lab.svelte';
import {
  AREA, CLUSTER, DUR, EGGS_BOX, FEMALE_BOX, FEMALE_SPOT, GROW, HATCH, LEAF_BOX, MALE_SPOT, MATE_SPOT, PAD_AT, PART_NAMES, PUPA_BOX,
  PUPA_MID, SKIN_AT, SIZES, bodyBox, femalePose, larvaBody, malePose, padBox, partAt,
} from '../../src/lib/experiments/exp7/scene';
import type { Box } from '../../src/lib/world/pick';
import type { V3 } from '../../src/lib/models/kit';

type S = ReturnType<typeof L.initialState>;
const inside = ([lo, hi]: Box, p: number[]) => p.every((v, i) => v >= lo[i] && v <= hi[i]);
const resolves = (key: string | null | undefined) => key == null || resolveMsg(7, TEXT, key) != null;
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** a timeline on a stage clock the test moves by hand */
function timeline() {
  const clock = { h: 0 };
  return { tl: new Timeline(() => clock.h), clock };
}

describe('exp7: zones → the logic', () => {
  it('maps the stage cards, the pads, the butterflies\' places and the magnifier\'s targets', () => {
    expect([0, 1, 2, 3].map((i) => stageOf(stageId(i)))).toEqual([0, 1, 2, 3]);
    expect([stageOf('male'), stageOf('stage4'), stageOf('stage')]).toEqual([-1, -1, -1]);
    expect([slotOf('slot0'), slotOf('slot3'), slotOf('slot4'), slotOf('leaf'), slotOf(null)]).toEqual([0, 3, null, null, null]);
    expect([butterflyZone('area'), butterflyZone('leaf'), butterflyZone('female'), butterflyZone(null)]).toEqual(['area', 'leaf', null, null]);
    expect([lensTarget('eggs'), lensTarget('larva'), lensTarget('pupa'), lensTarget('leaf'), lensTarget(null)]).toEqual(['eggs', 'larva', 'pupa', null, null]);
  });
  it('mixes the four stage cards in the tray (all four, never in the right order)', () => {
    expect([...STAGE_ORDER].sort()).toEqual([0, 1, 2, 3]);
    expect(STAGE_ORDER.some((s, i) => s === i)).toBe(false);
  });
});

describe('exp7: the drop zones hold their places', () => {
  it('the garden holds both perches and the leaf; the female\'s zone holds her, not the male where he landed', () => {
    for (const p of [MALE_SPOT, FEMALE_SPOT, MATE_SPOT, CLUSTER]) expect(inside(AREA, p)).toBe(true);
    expect(inside(FEMALE_BOX, FEMALE_SPOT)).toBe(true);
    expect(inside(FEMALE_BOX, MALE_SPOT)).toBe(false);
  });
  it('the eggs lie under the leaf in their zone; the pupa\'s zone holds it and its four parts', () => {
    expect(inside(LEAF_BOX, CLUSTER) && inside(EGGS_BOX, CLUSTER)).toBe(true);
    expect(inside(PUPA_BOX, PUPA_MID)).toBe(true);
    for (const p of PART_NAMES) expect(inside(PUPA_BOX, partAt(p)), p).toBe(true);
  });
  it('each pad holds its own place only', () => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) expect(inside(padBox(i), PAD_AT[j]), `${i} ${j}`).toBe(i === j);
  });
  it('the moulted skins lie on the leaf', () => {
    for (const p of SKIN_AT) expect(inside(LEAF_BOX, p)).toBe(true);
  });
});

describe('exp7: the caterpillar', () => {
  /** hatched at 0, fed (growth started) at the end of the hatching */
  function grown() {
    const { tl, clock } = timeline();
    tl.add('hatch', {}, DUR.hatch);
    clock.h = DUR.hatch + 1;
    const g = tl.add('grow', {}, DUR.grow);
    return { tl, g };
  }
  it('comes out of a shell at the crack and is gone into the pupa at the end', () => {
    const { tl, g } = grown();
    expect(larvaBody(tl, HATCH.crack - 0.01)).toBeNull();
    expect(larvaBody(tl, HATCH.crack + 0.01)).not.toBeNull();
    expect(larvaBody(tl, g.t0 + GROW.pupa[1])).toBeNull();
  });
  it('never shrinks while it grows, and ends as big as the last size', () => {
    const { tl, g } = grown();
    let last = 0;
    for (let k = 0; k < GROW.walk[0]; k += 0.1) {
      const b = larvaBody(tl, g.t0 + k)!;
      expect(b.L, `at ${k.toFixed(1)}`).toBeGreaterThanOrEqual(last - 1e-9);
      last = b.L;
    }
    expect(last).toBeCloseTo(SIZES[4], 3);
  });
  it('eats at the edge of the big leaf, and the fresh leaf lands near the bite it eats', () => {
    const { tl, g } = grown();
    for (let i = 0; i < GROW.bites.length; i++) {
      const k = GROW.bites[i], b = larvaBody(tl, g.t0 + k)!, head = b.p[b.p.length - 1];
      expect(biteAt(k), `bite ${i}`).toBe(i);
      expect(inside(LEAF_BOX, head), `bite ${i}`).toBe(true);
      expect(dist(foodAt(biteAt(k)), head), `bite ${i}`).toBeLessThan(0.15);
    }
  });
  it('its drop zone holds its whole body at every moment', () => {
    const { tl, g } = grown();
    for (let k = 0; k < GROW.hang[1]; k += 0.25) {
      const b = larvaBody(tl, g.t0 + k);
      if (b) for (const p of b.p) expect(inside(bodyBox(b), p)).toBe(true);
    }
  });
});

describe('exp7: the butterflies are drawn from the timeline alone', () => {
  it('the same time gives the same pose, whatever was drawn before', () => {
    const { tl, clock } = timeline();
    tl.add('arriveMale', {}, DUR.arrive);
    tl.add('arriveFemale', {}, DUR.arrive, 0.2);
    clock.h = DUR.arrive + 1;
    tl.add('mate', {}, DUR.mate);
    const at = [0.5, DUR.arrive + 1.3, DUR.arrive + 2.4, DUR.arrive + 5];
    const first = at.map((t) => [malePose(tl, t), femalePose(tl, t)]);
    const again = [...at].reverse().map((t) => [malePose(tl, t), femalePose(tl, t)]).reverse();
    expect(again).toEqual(first);
    expect(malePose(tl, -1)).toBeNull();
  });
  it('the pair ends tail to tail at the mating place', () => {
    const { tl, clock } = timeline();
    tl.add('arriveMale', {}, DUR.arrive);
    tl.add('arriveFemale', {}, DUR.arrive);
    clock.h = DUR.arrive;
    const m = tl.add('mate', {}, DUR.mate);
    const male = malePose(tl, m.t0 + DUR.mate)!, female = femalePose(tl, m.t0 + DUR.mate)!;
    expect(dist(male.p, MATE_SPOT)).toBeLessThan(1e-6);
    expect(dist(female.p, FEMALE_SPOT)).toBeLessThan(1e-6);
    // facing (-sin yaw, 0, -cos yaw): the male (on the left) faces left, the female faces right
    expect(-Math.sin(male.yaw)).toBeLessThan(-0.99);
    expect(-Math.sin(female.yaw)).toBeGreaterThan(0.99);
  });
});

/** the lab's order of calls through a whole play (lab.svelte.ts), checking each answer and the progress bar */
describe('exp7: the progress bar follows the logic', () => {
  it('from the two butterflies to the sorted stages', () => {
    const s = L.initialState();
    expect(toSteps(s)).toEqual(['active', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked']);
    expect(L.decideButterfly(s, 'male', null).msg).toBe('maleOff');
    L.applyButterfly(s, L.decideButterfly(s, 'male', 'area').action);
    L.applyButterfly(s, L.decideButterfly(s, 'female', 'leaf').action);
    expect(toSteps(s).slice(0, 2)).toEqual(['done', 'active']);
    expect(L.decideMating(s, false).msg).toBe('maleFar');
    L.applyMating(s);
    L.applyFertilization(s);
    expect(toSteps(s).slice(2, 4)).toEqual(['done', 'open']);
    L.applyContinue(s);
    expect(L.decideButterfly(s, 'female', 'area').msg).toBe('femaleLeaf');
    L.applyButterfly(s, L.decideButterfly(s, 'female', 'leaf').action);
    expect(toSteps(s).slice(3, 5)).toEqual(['done', 'active']);
    L.applyLens(s, L.decideLens(s, 'eggs').action);
    L.startHatching(s);
    for (const d of [3, 7]) L.arriveDay(s, d);
    expect(toSteps(s).slice(4, 6)).toEqual(['done', 'active']);
    L.applyFeed(s);
    for (let i = 0; i < 3; i++) expect(L.applyMolt(s)).toBe(true);
    expect(L.applyGrown(s) && L.applyPupation(s)).toBe(true);
    expect(toSteps(s).slice(5, 7)).toEqual(['done', 'active']);
    L.openCutaway(s);
    L.arriveDay(s, 18);
    expect(L.observeCutaway(s) && L.startMetamorphosis(s) && L.applyAdult(s)).toBe(true);
    expect(L.decideSort(s, 1, 0).msg).toBe('sortWrong');
    for (let c = 0; c < 4; c++) L.applySort(s, L.decideSort(s, c, c).card);
    expect(s.complete).toBe(true);
    expect(toSteps(s).every((x) => x === 'done')).toBe(true);
  });
});

describe('exp7: every message key the screen meets has its text', () => {
  /** every answer the logic can give in state s */
  function keysOf(s: S) {
    const keys: (string | null | undefined)[] = [L.promptKey(s)];
    for (const sex of ['male', 'female']) for (const z of ['area', 'leaf', null]) keys.push(L.decideButterfly(s, sex, z).msg);
    for (const near of [true, false]) keys.push(L.decideMating(s, near).msg, L.decideLeaf(s, near).msg, L.decideRuler(s, near).msg);
    for (const t of ['eggs', 'larva', 'pupa', null]) keys.push(L.decideLens(s, t).msg);
    for (const p of [...L.PARTS, null]) keys.push(L.decidePart(s, p).msg);
    for (let c = 0; c < 4; c++) for (const slot of [0, 1, 2, 3, null]) keys.push(L.decideSort(s, c, slot).msg);
    return keys;
  }
  it('in every state of a whole play', () => {
    const seen = new Set<string>();
    const s = L.initialState();
    const check = () => keysOf(s).forEach((k) => { if (k) seen.add(k); expect(resolves(k), String(k)).toBe(true); });
    const steps: (() => unknown)[] = [
      () => L.applyButterfly(s, 'placeMale'), () => L.applyButterfly(s, 'placeFemale'), () => L.applyMating(s),
      () => L.applyFertilization(s), () => L.applyContinue(s), () => L.applyButterfly(s, 'layEggs'), () => L.applyLens(s, 'lensEggs'),
      () => L.startHatching(s), () => L.arriveDay(s, 3), () => L.arriveDay(s, 7), () => L.applyFeed(s), () => L.applyMolt(s),
      () => L.applyMolt(s), () => L.applyMolt(s), () => L.applyGrown(s), () => L.applyPupation(s), () => L.applyLens(s, 'lensPupa'),
      () => L.openCutaway(s), () => L.applyPart(s, 'wing'), () => L.observeCutaway(s), () => L.arriveDay(s, 18),
      () => L.startMetamorphosis(s), () => L.applyAdult(s), ...[0, 1, 2, 3].map((c) => () => L.applySort(s, c)),
    ];
    check();
    for (const step of steps) { step(); check(); }
    expect(s.complete).toBe(true);
    expect([...seen].sort()).toEqual(expect.arrayContaining([
      'cutTask', 'feedTask', 'femaleLeaf', 'femaleOff', 'hatchTask', 'layTask', 'leafFar', 'lensEggsOff', 'lensNothing', 'lensPupaOff',
      'maleFar', 'maleOff', 'mateTask', 'partOff', 'placeTask', 'rulerFar', 'sortTask', 'sortWrong',
    ]));
  });
});
