// Experiment 6: the pure parts of the lab screen (src/lib/experiments/exp6): how tray items and zones map to the
// logic's words, that the drop zones hold the places they stand for, which look each pot shows at a time of the runs,
// that the progress bar follows the logic through a play with all four pots and with fewer, and that every message
// key the screen can meet resolves to a text (a null key to nothing).
import { describe, it, expect } from 'vitest';
import * as L from '../../src/lib/logic/exp6.js';
import TEXT from '../../src/lib/content/exp6';
import { fill, resolveMsg } from '../../src/lib/core/messages';
import { SHARED } from '../../src/lib/content/shared';
import { STAGES, backText, classAllText, itemOf, targetOf, toSteps } from '../../src/lib/experiments/exp6/lab.svelte';
import { DUR, GROW, LOOKS, POT_X, POT_Z, RUN, GROW_RUN, lookAt, placeBox, plantAt, plantBox, potBox, soilAt } from '../../src/lib/experiments/exp6/scene';
import { T6 } from '../../src/lib/experiments/exp6/texts';
import { ICONS } from '../../src/lib/experiments/exp6/icons';
import { TRAY_ICONS, trayIcon } from '../../src/lib/ui/tray-icons';
import { SOUNDS } from '../../src/lib/experiments/exp6/sounds';
import { TABLE_Y } from '../../src/lib/models';
import type { Box } from '../../src/lib/world/pick';

const md = TEXT.md, app = TEXT.app;
type S = ReturnType<typeof L.initialState>;
const inside = ([lo, hi]: Box, p: number[]) => p.every((v, i) => v >= lo[i] && v <= hi[i]);
const overlap = ([a0, a1]: Box, [b0, b1]: Box) => [0, 1, 2].every((k) => a0[k] < b1[k] && b0[k] < a1[k]);
const text = (key: string | null | undefined) => resolveMsg(6, TEXT, key);

/** a drop the way the screen makes it (lab.svelte.ts dropped): the zone's id → the logic's target, decide, then apply
 *  only a move the logic accepts; returns the logic's answer */
function drop(s: S, item: string, zone: string | null) {
  const it = itemOf(item)!;
  if (it.kind === 'pot') {
    const d = L.decidePot(s, it.i, targetOf(zone, 'place'));
    if (d.ok) L.applyPot(s, it.i);
    return d;
  }
  if (it.kind === 'sample') {
    const d = L.decideSample(s, it.i, targetOf(zone, 'in'));
    return d.ok ? { ...d, msg: L.applySample(s, it.i).msg } : d;
  }
  if (it.kind === 'can') {
    const d = L.decideWater(s, targetOf(zone, 'in'));
    if (d.ok) L.applyWater(s, d.pot);
    return d;
  }
  if (it.kind === 'lens') return L.decideLens(s, targetOf(zone, 'in'));
  const d = L.decideClass(s, it.i, targetOf(zone, 'plant'));
  return d.ok ? { ...d, done: L.applyClass(s, it.i).done } : d;
}
/** pot, sample and water for each pot of the list */
function setUp(s: S, pots: number[]) {
  for (const i of pots) {
    expect(drop(s, 'pot' + i, 'place' + i).ok).toBe(true);
    expect(drop(s, 'sample' + i, 'in' + i)).toMatchObject({ ok: true, msg: 'right' + i });
    expect(drop(s, 'can', 'in' + i).ok).toBe(true);
  }
}
/** the lab's run of the days (start, then each day of md.days arrives) */
function runDays(s: S) {
  expect(L.start(s)).toBe(true);
  for (const d of L.DAYS) L.arrive(s, d);
}

describe('exp6: tray items and zones → the logic', () => {
  it('reads the tray ids', () => {
    expect(itemOf('pot2')).toEqual({ kind: 'pot', i: 2 });
    expect(itemOf('sample0')).toEqual({ kind: 'sample', i: 0 });
    expect(itemOf('card3')).toEqual({ kind: 'card', i: 3 });
    expect(itemOf('can')).toEqual({ kind: 'can' });
    expect(itemOf('lens')).toEqual({ kind: 'lens' });
    expect([itemOf('pot4'), itemOf('soil'), itemOf('')]).toEqual([null, null, null]);
  });
  it('reads the zone ids as the index the logic calls its target; the bench and no zone are null', () => {
    expect([targetOf('place1', 'place'), targetOf('in3', 'in'), targetOf('plant0', 'plant')]).toEqual([1, 3, 0]);
    expect([targetOf('bench', 'place'), targetOf(null, 'in'), targetOf('in2', 'place'), targetOf('place2', 'in')]).toEqual([null, null, null, null]);
  });
  it('every tray item has an SVG picture (its own, or the shared can), no emoji; every sound of the lab is a function', () => {
    for (const id of ['pot0', 'pot1', 'pot2', 'pot3', 'sample0', 'sample1', 'sample2', 'sample3', 'can', 'lens', 'card0', 'card1', 'card2', 'card3']) {
      const svg = trayIcon(ICONS[id]);
      expect(svg, id).toMatch(/^<svg[\s\S]*<\/svg>$/);
      expect(svg, id).not.toBe(TRAY_ICONS.paper);
      expect(svg).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    expect(Object.keys(SOUNDS).sort()).toEqual(['card', 'claypot', 'grow', 'lens', 'plop', 'pour', 'sprout']);
    for (const f of Object.values(SOUNDS)) expect(typeof f).toBe('function');
  });
});

describe('exp6: the drop zones hold their places', () => {
  it('each place holds its own pot and no other; the places do not overlap', () => {
    for (let i = 0; i < 4; i++) {
      expect(inside(placeBox(i), [POT_X[i], TABLE_Y + 0.01, POT_Z])).toBe(true);
      for (let j = 0; j < 4; j++) if (j !== i) {
        expect(inside(placeBox(i), [POT_X[j], TABLE_Y + 0.01, POT_Z])).toBe(false);
        expect(overlap(placeBox(i), placeBox(j))).toBe(false);
        expect(overlap(potBox(i), potBox(j))).toBe(false);
        expect(overlap(plantBox(i), plantBox(j))).toBe(false);
      }
    }
  });
  it('a pot holds its soil (the magnifier) and its plant (the cards, the close-up)', () => {
    for (let i = 0; i < 4; i++) {
      expect(inside(potBox(i), soilAt(i))).toBe(true);
      expect(inside(plantBox(i), plantAt(i))).toBe(true);
      expect(inside(plantBox(i), soilAt(i))).toBe(true);
    }
  });
});

describe('exp6: the look of a pot at a time of the runs (scene.ts lookAt)', () => {
  const run = { t0: 10 }, grow = { t0: 40 };
  it('before the start a pot shows its sample', () => {
    expect(lookAt(5).look).toBe(0);
    expect(lookAt(9.9, run).look).toBe(0);
  });
  it('each day of md.days brings the next look, NGÀY 14 stays until the growing up', () => {
    md.days.forEach((_, d) => {
      expect(lookAt(run.t0 + d * DUR.day + 0.01, run)).toEqual({ look: d, since: run.t0 + d * DUR.day });
      expect(lookAt(run.t0 + (d + 1) * DUR.day - 0.01, run).look).toBe(d);
    });
    expect(lookAt(run.t0 + RUN + 20, run).look).toBe(md.days.length - 1);
  });
  it('the stages of the growing up follow NGÀY 14: CÂY CON, CÂY LỚN DẦN, CÂY TRƯỞNG THÀNH, which stays', () => {
    STAGES.forEach((k, s) => {
      expect(md.stages[k]).toBeTruthy();
      expect(lookAt(grow.t0 + s * DUR.stage + 0.01, run, grow).look).toBe(4 + s);
    });
    expect(lookAt(grow.t0 + GROW_RUN + 30, run, grow).look).toBe(LOOKS - 1);
  });
  it('the looks grow step by step: the sample, the days to the plantlets (1), then the grown plant (2)', () => {
    expect(LOOKS).toBe(md.days.length + STAGES.length - 1);
    expect(GROW[0]).toBe(0);
    expect(GROW[md.days.length - 1]).toBe(1);
    expect(GROW[LOOKS - 1]).toBe(2);
    for (let j = 1; j < LOOKS; j++) expect(GROW[j]).toBeGreaterThan(GROW[j - 1]);
  });
  // (that TẠM DỪNG holds them, WCAG 2.2.2, is checked in the browser: tests/e2e/exp6.spec.ts)
  it('the runs that move by themselves: the days last their four steps and the settling, over 5 s; the growing up its two steps and the settling', () => {
    expect(RUN).toBeCloseTo((md.days.length - 1) * DUR.day + DUR.settle);
    expect(RUN).toBeGreaterThan(5);
    expect(GROW_RUN).toBeCloseTo((STAGES.length - 1) * DUR.stage + DUR.settle);
  });
});

describe('exp6: the progress bar follows the logic', () => {
  it('all four pots: each step opens and ends in order, to HOÀN THÀNH', () => {
    const s = L.initialState();
    expect(toSteps(s)).toEqual(['active', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked', 'locked']);
    drop(s, 'pot0', 'place0');
    expect(toSteps(s).slice(0, 3)).toEqual(['done', 'active', 'locked']);
    drop(s, 'sample0', 'in0');
    expect(toSteps(s).slice(0, 4)).toEqual(['done', 'done', 'active', 'locked']);
    setUp(s, [1, 2, 3]);
    drop(s, 'can', 'in0');
    expect(toSteps(s).slice(0, 5)).toEqual(['done', 'done', 'done', 'open', 'locked']);
    expect(L.canStart(s)).toBe(true);
    L.start(s);
    expect(toSteps(s).slice(3, 6)).toEqual(['active', 'active', 'locked']);
    for (const d of L.DAYS) L.arrive(s, d);
    expect(toSteps(s).slice(3, 7)).toEqual(['done', 'done', 'active', 'locked']);
    for (let i = 0; i < 4; i++) drop(s, 'card' + i, 'plant' + i);
    expect(toSteps(s).slice(5, 8)).toEqual(['done', 'active', 'locked']);
    expect(L.grow(s) && L.finish(s)).toBe(true);
    expect(toSteps(s)).toEqual(Array(8).fill('done'));
  });
  it('two pots (1 and 3): only those grow, get a card and show in the results', () => {
    const s = L.initialState();
    setUp(s, [0, 2]);
    drop(s, 'pot1', 'place1');
    runDays(s);
    expect(L.cards(s)).toEqual([0, 2]);
    expect(s.active).toEqual([true, false, true, false]);
    expect(drop(s, 'card1', 'plant1')).toEqual({ ok: false, msg: null });
    expect(drop(s, 'card0', 'plant0')).toMatchObject({ ok: true, done: false });
    expect(drop(s, 'card2', 'plant2')).toMatchObject({ ok: true, done: true });
    expect(L.canGrow(s)).toBe(true);
  });
});

describe('exp6: the wrong drops and their messages', () => {
  it('a pot off its place, a sample before its pot or in another pot, the can on an empty pot or off the pots', () => {
    const s = L.initialState();
    expect(drop(s, 'pot0', 'place1')).toEqual({ ok: false, msg: 'potWrong' });
    expect(drop(s, 'pot0', 'bench')).toEqual({ ok: false, msg: 'potWrong' });
    expect(drop(s, 'sample1', 'bench')).toEqual({ ok: false, msg: 'potFirst' });
    drop(s, 'pot0', 'place0');
    drop(s, 'pot1', 'place1');
    expect(drop(s, 'sample0', 'in1')).toEqual({ ok: false, msg: 'wrong0' });
    expect(drop(s, 'sample1', 'in0')).toEqual({ ok: false, msg: 'wrong1' });
    expect(drop(s, 'can', 'in0')).toEqual({ ok: false, msg: 'waterOff' });
    expect(drop(s, 'lens', 'in0')).toEqual({ ok: false, msg: 'lensEmpty' });
    expect(drop(s, 'lens', 'bench')).toEqual({ ok: false, msg: 'lensOff' });
    drop(s, 'sample0', 'in0');
    expect(drop(s, 'can', 'bench')).toEqual({ ok: false, msg: 'waterOff' });
    expect(drop(s, 'lens', 'in0')).toMatchObject({ ok: true, pot: 0 });
    drop(s, 'can', 'in0');
    // done already: nothing to say (a null key)
    expect(drop(s, 'can', 'in0')).toEqual({ ok: false, msg: null });
    expect(drop(s, 'pot0', 'place0')).toEqual({ ok: false, msg: null });
    expect(drop(s, 'sample0', 'in0')).toEqual({ ok: false, msg: null });
  });
  it('after the start the table is locked; the magnifier still looks; a card on another plant is wrong', () => {
    const s = L.initialState();
    setUp(s, [0, 1]);
    runDays(s);
    expect(drop(s, 'pot2', 'place2')).toEqual({ ok: false, msg: 'locked' });
    expect(drop(s, 'sample0', 'in0')).toEqual({ ok: false, msg: 'locked' });
    expect(drop(s, 'can', 'in1')).toEqual({ ok: false, msg: 'locked' });
    expect(drop(s, 'lens', 'in1')).toMatchObject({ ok: true, pot: 1 });
    expect(drop(s, 'card0', 'plant1')).toEqual({ ok: false, msg: 'classWrong' });
    expect(drop(s, 'card0', 'bench')).toEqual({ ok: false, msg: 'classWrong' });
  });
});

describe('exp6: every message key the screen meets has its text', () => {
  /** every answer the logic can give in state s, for every item on every kind of zone */
  function keysOf(s: S) {
    const keys: (string | null | undefined)[] = [L.promptKey(s)];
    const zones = ['bench', null, 'place0', 'place1', 'place2', 'place3', 'in0', 'in1', 'in2', 'in3', 'plant0', 'plant1', 'plant2', 'plant3'];
    for (const item of ['pot0', 'pot1', 'pot2', 'pot3', 'sample0', 'sample1', 'sample2', 'sample3', 'can', 'lens', 'card0', 'card1', 'card2', 'card3'])
      for (const z of zones) {
        const it = itemOf(item)!;
        const t = (k: 'place' | 'in' | 'plant') => targetOf(z, k);
        if (it.kind === 'pot') keys.push(L.decidePot(s, it.i, t('place')).msg);
        if (it.kind === 'sample') keys.push(L.decideSample(s, it.i, t('in')).msg);
        if (it.kind === 'can') keys.push(L.decideWater(s, t('in')).msg);
        if (it.kind === 'lens') keys.push(L.decideLens(s, t('in')).msg);
        if (it.kind === 'card') keys.push(L.decideClass(s, it.i, t('plant')).msg);
      }
    return keys;
  }
  it('in every state of a play with all four pots and of one with two', () => {
    const seen = new Set<string>();
    const check = (s: S) => {
      for (const k of keysOf(s)) {
        expect(text(k) != null || k == null, String(k)).toBe(true);
        if (k) seen.add(k);
      }
    };
    for (const pots of [[0, 1, 2, 3], [1, 3]]) {
      const s = L.initialState();
      check(s);
      for (const i of pots) {
        drop(s, 'pot' + i, 'place' + i);
        check(s);
        const r = drop(s, 'sample' + i, 'in' + i);
        expect(text(r.msg), String(r.msg)).toBe(md.right[('sample' + i) as 'sample0']);
        check(s);
        drop(s, 'can', 'in' + i);
        check(s);
      }
      L.start(s);
      check(s);
      for (const d of L.DAYS) {
        L.arrive(s, d);
        check(s);
      }
      for (const i of pots) {
        drop(s, 'card' + i, 'plant' + i);
        check(s);
      }
      L.grow(s);
      check(s);
      L.finish(s);
      check(s);
      expect(L.promptKey(s)).toBeNull();
    }
    for (const k of ['potWrong', 'potFirst', 'wrong0', 'wrong3', 'waterOff', 'lensOff', 'lensEmpty', 'locked', 'classWrong', 'potsTask', 'sampleTask', 'waterTask', 'startTask', 'classTask', 'growTask'])
      expect(seen.has(k), k).toBe(true);
  });
  it('a null key shows nothing; the right sample keys and the water text name the pot', () => {
    expect(text(null)).toBeNull();
    expect(text(undefined)).toBeNull();
    for (let i = 0; i < 4; i++) expect(text('right' + i)).toBe(md.right[('sample' + i) as 'sample0']);
    expect(fill(md.right.water, { pot: 3 })).toBe('Đã cung cấp nước cho Chậu 3.');
    expect(fill(md.right.water, { pot: 3 })).not.toContain('[số]');
  });
  it('the texts the screen shows by itself exist (no key falls back to a raw id)', () => {
    for (const s of [app.lensOn, app.tapPot, app.tableTitle, app.diagramTitle, app.conclusionTitle, md.right.germ, md.right.classOne, md.plantlets, md.start])
      expect(typeof s === 'string' && s.length > 0).toBe(true);
    for (const list of [md.right.made, md.zoom, md.lens, md.compare, md.places, md.pots, md.samples, md.classify.cards]) expect(list).toHaveLength(4);
    for (const s of Object.values(T6)) expect(s.length).toBeGreaterThan(0);
    expect(SHARED.scene.fastForward).toContain('{0}');
  });
  it('the sentence when every card is placed, and the back button, say "4" only when all four pots grow', () => {
    expect(classAllText(4)).toBe(md.right.classAll);
    expect(classAllText(2)).toBe(app.classAllSome);
    expect(backText(4)).toBe(md.back);
    expect(backText(3)).toBe(app.backSome);
    expect(app.classAllSome).not.toMatch(/4/);
    expect(app.backSome).not.toMatch(/4/);
  });
});
