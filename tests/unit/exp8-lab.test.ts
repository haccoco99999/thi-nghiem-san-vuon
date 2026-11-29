// Experiment 8: the pure parts of the lab screen (src/lib/experiments/exp8): how ids and zones map to the logic, that
// the drop zones and the boxes hold the places they stand for, that the cells and the piglet are drawn from the
// timeline alone, that the progress bar follows the logic through a whole play, that every message key the screen can
// meet resolves to a text (a null key to nothing), and that every sound the screen names is in its catalog.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as L from '../../src/lib/logic/exp8.js';
import TEXT from '../../src/lib/content/exp8';
import { resolveMsg } from '../../src/lib/core/messages';
import { Timeline } from '../../src/lib/core/clock';
import { SFX } from '../../src/lib/core/sfx';
import { SOUNDS } from '../../src/lib/experiments/exp8/sounds';
import { T8 } from '../../src/lib/experiments/exp8/texts';
import {
  CARD_ORDER, LENS_LABEL, REVIEW, barOf, cardId, cardOf, slotOf, swimmerId, swimmerOf, toSteps, viewOf,
} from '../../src/lib/experiments/exp8/lab.svelte';
import {
  DUR, EGG_BOX, EGG_FROM, EGG_TO, FEMALE_AREA_BOX, FEMALE_AT, FEMALE_BOX, FETUS_BOX, MALE_AREA_BOX, MALE_AT, MALE_BOX, NEAR_EGG_BOX, PH,
  SPERM_FROM, SPERM_N, SPERM_TO, SWIM_FOR, TABLE_BOX, cellAt, cellBox, fetusPartAt, pigletPose, ringAt, slotAt, slotBox, stepDur,
  swimClock, swimPose, swimming,
} from '../../src/lib/experiments/exp8/scene';
import type { Box } from '../../src/lib/world/pick';

type S = ReturnType<typeof L.initialState>;
const md = TEXT.md;
const inside = ([lo, hi]: Box, p: readonly number[]) => p.every((v, i) => v >= lo[i] - 1e-9 && v <= hi[i] + 1e-9);
const meet = (a: Box, b: Box) => [0, 1, 2].every((i) => a[0][i] < b[1][i] && b[0][i] < a[1][i]);
const resolves = (key: string | null | undefined) => key == null || resolveMsg(8, TEXT, key) != null;
/** a timeline on a stage clock the test moves by hand */
function timeline() {
  const clock = { h: 0 };
  return { tl: new Timeline(() => clock.h), clock };
}

describe('exp8: ids and zones → the logic', () => {
  it('maps the stage cards, the slots, the ten sperm and the time bars', () => {
    expect([0, 3, 7].map((i) => cardOf(cardId(i)))).toEqual([0, 3, 7]);
    expect([cardOf('card8'), cardOf('male'), cardOf('lens')]).toEqual([-1, -1, -1]);
    expect([slotOf('slot0'), slotOf('slot7'), slotOf('slot8'), slotOf('table'), slotOf(null)]).toEqual([0, 7, null, null, null]);
    expect([swimmerOf(swimmerId(0)), swimmerOf(swimmerId(9)), swimmerOf('sperm'), swimmerOf('egg')]).toEqual([0, 9, -1, -1]);
    expect([PH.embryo, PH.fetus, PH.growth, PH.adult, PH.cells, PH.kitten, PH.sort].map(barOf)).toEqual(['embryo', 'fetus', 'growth', 'adult', null, null, null]);
  });
  it('chooses the view of each phase (the three piglets have their own)', () => {
    const views = [PH.place, PH.identify, PH.cells, PH.fertilize, PH.zygote, PH.embryo, PH.fetus, PH.kitten, PH.growth, PH.adult, PH.sort, PH.done].map((p) => viewOf(p));
    expect(views).toEqual(['start', 'start', 'cells', 'fert', 'inside', 'inside', 'inside', 'table', 'table', 'table', 'sort', 'sort']);
    expect(viewOf(PH.growth, true)).toBe('compare');
  });
  it('mixes the eight stage cards in the tray (all eight, none at its own place)', () => {
    expect([...CARD_ORDER].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(CARD_ORDER.some((c, i) => c === i)).toBe(false);
  });
});

describe('exp8: the drop zones hold their places', () => {
  it('the table holds both pigs; each pig\'s box holds it and not the other', () => {
    for (const p of [MALE_AT, FEMALE_AT]) expect(inside(TABLE_BOX, p)).toBe(true);
    expect(inside(MALE_BOX, MALE_AT) && !inside(MALE_BOX, FEMALE_AT)).toBe(true);
    expect(inside(FEMALE_BOX, FEMALE_AT) && !inside(FEMALE_BOX, MALE_AT)).toBe(true);
  });
  it('the sperm goes to the male\'s area and the egg to the female\'s; in the dish the magnifier can tell them apart', () => {
    expect(inside(MALE_AREA_BOX, SPERM_TO) && !inside(FEMALE_AREA_BOX, SPERM_TO)).toBe(true);
    expect(inside(FEMALE_AREA_BOX, EGG_TO) && !inside(MALE_AREA_BOX, EGG_TO)).toBe(true);
    for (const p of [SPERM_FROM, EGG_FROM, SPERM_TO, EGG_TO]) expect(inside(cellBox(p), p)).toBe(true);
    expect(meet(cellBox(SPERM_FROM), cellBox(EGG_FROM))).toBe(false);
    // the dish is not in either area: a cell let go where it lies is not on a pig's area
    for (const p of [SPERM_FROM, EGG_FROM]) expect(inside(MALE_AREA_BOX, p) || inside(FEMALE_AREA_BOX, p)).toBe(false);
  });
  it('a sperm let go where it lies is not near the egg; the egg\'s box is inside the near box', () => {
    // the zone is the near box's outline on screen; its front face is drawn a little bigger (perspective),
    // so each waiting sperm must lie outside the box even when the box is 15% wider and taller
    const [[x0, y0], [x1, y1]] = NEAR_EGG_BOX, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = 1.15;
    for (let i = 0; i < SPERM_N; i++) {
      const p = ringAt(i).p;
      const far = Math.abs(p[0] - cx) > ((x1 - x0) / 2) * k || Math.abs(p[1] - cy) > ((y1 - y0) / 2) * k;
      expect(far, `sperm ${i}`).toBe(true);
    }
    expect(inside(NEAR_EGG_BOX, EGG_BOX[0]) && inside(NEAR_EGG_BOX, EGG_BOX[1])).toBe(true);
  });
  it('the fetus\'s parts stay in its box as it grows', () => {
    for (const x of [0, 1, 2]) for (const p of ['head', 'body', 'legs', 'tail', 'ears'] as const) expect(inside(FETUS_BOX, fetusPartAt(p, x)), `${p} ${x}`).toBe(true);
  });
  it('each slot holds its own card\'s place only', () => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) expect(inside(slotBox(i), slotAt(j)), `${i} ${j}`).toBe(i === j);
  });
});

describe('exp8: drawn from the timeline alone', () => {
  it('a cell hops from the dish to its pig\'s area, over the table, and lies there', () => {
    const { tl, clock } = timeline();
    expect(cellAt(tl, 0, 'sperm')).toEqual(SPERM_FROM);
    clock.h = 1;
    const e = tl.add('cell', { cell: 'sperm' }, DUR.cell);
    expect(cellAt(tl, e.t0, 'sperm')).toEqual(SPERM_FROM);
    expect(cellAt(tl, e.t0 + DUR.cell / 2, 'sperm')[1]).toBeGreaterThan(Math.max(SPERM_FROM[1], SPERM_TO[1]) + 0.1);
    expect(cellAt(tl, e.t0 + DUR.cell, 'sperm').map((v, i) => v - SPERM_TO[i]).every((d) => Math.abs(d) < 1e-9)).toBe(true);
    // the egg has not moved
    expect(cellAt(tl, e.t0 + DUR.cell, 'egg')).toEqual(EGG_FROM);
  });
  it('the sperm swim for under 5 s after the dish or the ten come and after each click, then lie still where they are; not once one is let go', () => {
    const { tl, clock } = timeline();
    expect(SWIM_FOR).toBeLessThan(5);
    expect(swimming(tl, 0)).toBe(false);
    tl.add('set', { phase: PH.cells }, DUR.set);
    expect(swimming(tl, 1)).toBe(true);
    expect(swimming(tl, SWIM_FOR)).toBe(false);
    // their clock stands still between the windows: the same picture until the next click
    expect(swimClock(tl, SWIM_FOR)).toBeCloseTo(SWIM_FOR);
    expect(swimClock(tl, 19)).toBe(swimClock(tl, SWIM_FOR));
    // a click on a cell: again for a moment, the clock going on from where it stood
    clock.h = 20;
    tl.add('observe', { cell: 'sperm' }, 0.6);
    expect(swimming(tl, 21)).toBe(true);
    expect(swimClock(tl, 21)).toBeCloseTo(SWIM_FOR + 1);
    // a second click while they swim: they stop 4.5 s after it (never later than that after any click)
    clock.h = 23;
    tl.add('observe', { cell: 'egg' }, 0.6);
    expect(swimming(tl, 23 + SWIM_FOR - 0.01)).toBe(true);
    expect(swimming(tl, 23 + SWIM_FOR)).toBe(false);
    expect(swimClock(tl, 40)).toBeCloseTo(SWIM_FOR + 3 + SWIM_FOR);
    // inside the mother: once the ten have swum in (their own event) until 4.5 s after the view opened; after a click
    clock.h = 50;
    tl.add('set', { phase: PH.fertilize }, DUR.enter);
    expect(swimming(tl, 50 + DUR.enter / 2)).toBe(false);
    expect(swimClock(tl, 50 + DUR.enter)).toBe(0);
    expect(swimming(tl, 50 + DUR.enter + 0.1)).toBe(true);
    expect(swimming(tl, 50 + SWIM_FOR)).toBe(false);
    clock.h = 60;
    tl.add('stir', {}, 0);
    expect(swimming(tl, 61)).toBe(true);
    // a sperm let go by the egg: they stop at once where they are, and a click does not start them again
    clock.h = 62;
    tl.add('fert', { i: 0 }, DUR.fert);
    expect(swimming(tl, 62)).toBe(false);
    const c = swimClock(tl, 62);
    expect(c).toBeCloseTo(SWIM_FOR - DUR.enter + 2);
    clock.h = 63;
    tl.add('stir', {}, 0);
    expect(swimming(tl, 63.5)).toBe(false);
    expect(swimClock(tl, 70)).toBe(c);
  });
  it('the sperm\'s swim never jumps: their clock is continuous, their pose at rest at 0 and small', () => {
    const { tl, clock } = timeline();
    tl.add('set', { phase: PH.cells }, DUR.set);
    for (const at of [3, 6.2, 9]) {
      clock.h = at;
      tl.add('observe', { cell: 'egg' }, 0.6);
    }
    for (let t = 0, dt = 0.01; t < 20; t += dt) expect(swimClock(tl, t + dt) - swimClock(tl, t)).toBeLessThanOrEqual(dt + 1e-9);
    for (let i = 0; i < SPERM_N; i++) {
      const p = swimPose(0, i, 0.01, 0.12);
      expect(Math.max(Math.abs(p.dx), Math.abs(p.dy), Math.abs(p.turn)), `sperm ${i}`).toBeLessThan(1e-12);
      for (let c = 0; c < 30; c += 0.37) {
        const q = swimPose(c, i, 0.01, 0.12);
        expect(Math.max(Math.abs(q.dx), Math.abs(q.dy))).toBeLessThanOrEqual(0.01);
        expect(Math.abs(q.turn)).toBeLessThanOrEqual(0.12);
        expect([0, 1, 2]).toContain(q.tail);
      }
    }
  });
  it('under reduced motion the sperm never swim (the stage does not draw on for them)', () => {
    const { tl } = timeline();
    tl.add('set', { phase: PH.cells }, DUR.set);
    const g = globalThis as any, was = g.matchMedia;
    g.matchMedia = (q: string) => ({ matches: q.includes('prefers-reduced-motion: reduce') });
    try {
      expect(swimming(tl, 1)).toBe(false);
      expect(swimClock(tl, 1)).toBe(0);
    } finally {
      if (was === undefined) delete g.matchMedia;
      else g.matchMedia = was;
    }
    expect(swimming(tl, 1)).toBe(true);
  });
  it('the piglet: none before its birth; the same time gives the same pose; it never shrinks and stays on the table', () => {
    const { tl, clock } = timeline();
    tl.add('set', { phase: PH.fetus }, 0);
    expect(pigletPose(tl, 0)).toBeNull();
    clock.h = 1;
    tl.add('set', { phase: PH.kitten }, 0);
    clock.h = 2;
    tl.add('set', { phase: PH.growth }, DUR.set);
    tl.add('bar', { tl: 'growth', from: 0, to: 0, intro: true }, DUR.intro);
    clock.h = 2 + DUR.intro + 0.5;
    const move = tl.add('bar', { tl: 'growth', from: 0, to: 3 }, stepDur(3));
    const end = move.t0 + move.dur;
    const at = Array.from({ length: 30 }, (_, i) => 1 + ((end + 0.5 - 1) * i) / 29);
    const first = at.map((t) => pigletPose(tl, t));
    const again = [...at].reverse().map((t) => pigletPose(tl, t)).reverse();
    expect(again).toEqual(first);
    let size = 0;
    for (const p of first) {
      expect(p).not.toBeNull();
      expect(p!.s).toBeGreaterThanOrEqual(size - 1e-9);
      size = p!.s;
      expect(inside(TABLE_BOX, p!.p)).toBe(true);
    }
  });
});

/** the lab's order of calls through a whole play (lab.svelte.ts), with the steps it can go wrong at */
describe('exp8: the progress bar follows the logic', () => {
  it('from the two pigs to the sorted cards', () => {
    const s = L.initialState();
    const steps = () => toSteps(s);
    expect(steps()).toEqual(['active', ...Array(8).fill('locked')]);
    expect(L.decideCat(s, 'male', null).msg).toBe('maleOff');
    L.applyCat(s, L.decideCat(s, 'male', 'table').action);
    expect(L.canStart(s)).toBe(false);
    L.applyCat(s, L.decideCat(s, 'female', 'table').action);
    expect(L.canStart(s) && L.advance(s)).toBe(true);
    expect(L.decideIdentify(s, null).msg).toBe('identifyWrong');
    L.applyIdentify(s, 'male');
    L.applyIdentify(s, 'female');
    expect(steps().slice(0, 2)).toEqual(['done', 'active']);
    L.advance(s);
    expect(L.decideCell(s, 'sperm', 'female').msg).toBe('spermWrong');
    expect(L.decideCell(s, 'egg', 'male').msg).toBe('eggWrong');
    for (const c of ['sperm', 'egg']) {
      L.observeCell(s, c);
      L.applyCell(s, c);
    }
    expect(steps().slice(1, 3)).toEqual(['done', 'active']);
    L.advance(s);
    expect(L.decideFertilize(s, false).msg).toBe('spermFar');
    L.applyFertilize(s);
    L.advance(s);
    expect(L.applyZygoteClick(s)).toBe(false);
    expect(L.decideLens(s, null).msg).toBe('lensZygoteOff');
    L.applyLens(s, 'zygote');
    expect(L.applyZygoteClick(s) && L.advance(s)).toBe(true);
    expect(steps().slice(3, 5)).toEqual(['done', 'active']);
    expect(L.decideMark(s, 'embryo', 1).msg).toBe('markLocked');
    expect(L.lensEarly(s, 'embryo')).toBe('lensEmbryoEarly');
    for (let i = 0; i < 4; i++) L.applyMark(s, 'embryo', i);
    expect(L.applyLens(s, 'embryo').credit).toBe('embryo');
    L.advance(s);
    for (let i = 0; i < 3; i++) L.applyMark(s, 'fetus', i);
    for (const p of L.PARTS) L.applyPart(s, p);
    L.applyLens(s, 'fetus');
    expect(steps().slice(4, 7)).toEqual(['done', 'done', 'active']);
    L.advance(s);
    expect(L.decideKitten(s, false).msg).toBe('kittenOff');
    expect(L.lensEarly(s, 'kitten')).toBe('kittenFirst');
    L.applyKitten(s);
    L.applyLens(s, 'kitten');
    L.advance(s);
    for (let i = 0; i < 4; i++) L.applyMark(s, 'growth', i);
    expect(L.canCompare(s)).toBe(true);
    for (let i = 0; i < 3; i++) L.applyCompare(s, i);
    L.advance(s);
    for (let i = 0; i < 3; i++) L.applyMark(s, 'adult', i);
    expect(steps().every((x) => x === 'done')).toBe(true);
    L.advance(s);
    expect(L.decideSort(s, 1, 0).msg).toBe('sortWrong');
    for (const c of CARD_ORDER) L.applySort(s, L.decideSort(s, c, c).card);
    expect(s.complete).toBe(true);
  });
});

describe('exp8: every message key the screen meets has its text', () => {
  /** every answer the logic can give in state s */
  function keysOf(s: S) {
    const keys: (string | null | undefined)[] = [L.promptKey(s)];
    for (const sex of ['male', 'female']) for (const z of ['table', null]) keys.push(L.decideCat(s, sex, z).msg);
    for (const t of ['male', 'female', null]) keys.push(L.decideIdentify(s, t).msg);
    for (const c of ['sperm', 'egg']) for (const a of ['male', 'female', null]) keys.push(L.decideCell(s, c, a).msg);
    for (const near of [true, false]) keys.push(L.decideFertilize(s, near).msg, L.decideKitten(s, near).msg);
    keys.push(L.clickEgg(s).msg);
    for (const t of ['male', 'female', 'sperm', 'egg', 'zygote', 'embryo', 'fetus', 'kitten', null]) keys.push(L.decideLens(s, t).msg, L.lensEarly(s, t));
    for (const tl of ['embryo', 'fetus', 'growth', 'adult']) for (let i = 0; i < 4; i++) keys.push(L.decideMark(s, tl, i).msg);
    for (let c = 0; c < 8; c++) for (const slot of [0, 7, null]) keys.push(L.decideSort(s, c, slot).msg);
    return keys;
  }
  it('in every state of a whole play', () => {
    const seen = new Set<string>();
    const s = L.initialState();
    const check = () => keysOf(s).forEach((k) => {
      if (k) seen.add(k);
      expect(resolves(k), String(k)).toBe(true);
    });
    const steps: (() => unknown)[] = [
      () => L.applyCat(s, 'placeMale'), () => L.applyCat(s, 'placeFemale'), () => L.advance(s), () => L.applyIdentify(s, 'male'),
      () => L.applyIdentify(s, 'female'), () => L.advance(s), () => L.observeCell(s, 'sperm'), () => L.applyCell(s, 'sperm'),
      () => L.observeCell(s, 'egg'), () => L.applyCell(s, 'egg'), () => L.advance(s), () => L.applyFertilize(s), () => L.advance(s),
      () => L.applyLens(s, 'zygote'), () => L.applyZygoteClick(s), () => L.advance(s),
      ...[0, 1, 2, 3].map((i) => () => L.applyMark(s, 'embryo', i)), () => L.applyLens(s, 'embryo'), () => L.advance(s),
      ...[0, 1, 2].map((i) => () => L.applyMark(s, 'fetus', i)), ...L.PARTS.map((p: string) => () => L.applyPart(s, p)),
      () => L.applyLens(s, 'fetus'), () => L.advance(s), () => L.applyKitten(s), () => L.applyLens(s, 'kitten'), () => L.advance(s),
      ...[0, 1, 2, 3].map((i) => () => L.applyMark(s, 'growth', i)), ...[0, 1, 2].map((i) => () => L.applyCompare(s, i)), () => L.advance(s),
      ...[0, 1, 2].map((i) => () => L.applyMark(s, 'adult', i)), () => L.advance(s), ...CARD_ORDER.map((c) => () => L.applySort(s, c)),
    ];
    check();
    for (const step of steps) {
      step();
      check();
    }
    expect(s.complete).toBe(true);
    expect(L.promptKey(s)).toBeNull();
    expect([...seen].sort()).toEqual(expect.arrayContaining([
      'cellsTask', 'eggClick', 'eggWrong', 'embryoLensTask', 'femaleOff', 'fertilizeTask', 'fetusLensTask', 'fetusPartsTask', 'identifyTask',
      'identifyWrong', 'kittenFirst', 'kittenLensTask', 'kittenOff', 'kittenTask', 'lensEmbryoEarly', 'lensFetusEarly', 'lensOff',
      'lensZygoteOff', 'maleOff', 'markLocked', 'markTask', 'placeFemaleTask', 'placeMaleTask', 'sortTask', 'sortWrong', 'spermFar',
      'spermWrong', 'startTask', 'zygoteClickTask', 'zygoteLensTask', 'compareTask',
    ]));
  });
  it('a null key shows nothing; the screen\'s own texts exist', () => {
    expect(resolveMsg(8, TEXT, null)).toBeNull();
    expect(resolveMsg(8, TEXT, undefined)).toBeNull();
    for (const v of Object.values(T8)) expect(typeof v === 'string' ? v.length : (v as readonly string[]).length).toBeGreaterThan(0);
    for (const v of Object.values(LENS_LABEL)) expect(v.length).toBeGreaterThan(0);
    expect(REVIEW).toHaveLength(md.steps.length);
    for (const lines of REVIEW) for (const l of lines) expect(l && !/undefined|\{\d\}/.test(l), l).toBe(true);
  });
});

describe('exp8: the sounds', () => {
  it('every sound the screen names is in its catalog', () => {
    const catalog = { ...SFX, ...SOUNDS } as Record<string, unknown>;
    const dir = 'src/lib/experiments/exp8/';
    const src = ['lab.svelte.ts', 'Overlay.svelte', 'Controls.svelte', 'Panel.svelte'].map((f) => readFileSync(dir + f, 'utf8')).join('\n');
    const names = new Set([...src.matchAll(/(?:play\(|sfx: |sound: )'([a-zA-Z]+)'/g)].map((m) => m[1]));
    expect(names.size).toBeGreaterThan(8);
    for (const n of names) expect(n in catalog, n).toBe(true);
  });
});
