// Experiment 5: the pure parts of the lab screen (src/lib/experiments/exp5): how zones map to the logic's words, that
// the drop zones and the dots hold the parts they stand for, that the pollen tube and the two cells are drawn from the
// timeline alone, that the progress bar follows the logic through a whole play, and that every message key the
// screen can meet resolves to a text of APPENDIX B.
import { describe, it, expect } from 'vitest';
import * as L from '../../src/lib/logic/exp5.js';
import TEXT from '../../src/lib/content/exp5';
import { resolveMsg } from '../../src/lib/core/messages';
import { Timeline } from '../../src/lib/core/clock';
import { TABLE_Y } from '../../src/lib/models';
import { FLOWER } from '../../src/lib/models/tomato';
import {
  DOTS, FLOWER_BOX, FRUIT_BOX, PART_BOX, PISTIL_BOX, POLLEN_BOX, TABLE, UPRIGHT_BOX, closeUpBox, closeUpFraming, dayName, ovuleBox, ovuleOf,
  partText, toSteps, toolZone, type Room,
} from '../../src/lib/experiments/exp5/lab.svelte';
import { DUR, FRUIT_AT, MEET, PARTS, femalePath, headPt, malePath, poseAt, tubePath, type Look } from '../../src/lib/experiments/exp5/scene';
import { T5 } from '../../src/lib/experiments/exp5/texts';
import type { Box } from '../../src/lib/world/pick';
import type { V3 } from '../../src/lib/models/kit';

const md = TEXT.md, app = TEXT.app, F = FLOWER;
type S = ReturnType<typeof L.initialState>;
const inside = ([lo, hi]: Box, p: number[]) => p.every((v, i) => v >= lo[i] && v <= hi[i]);
const overlap = ([a0, a1]: Box, [b0, b1]: Box) => [0, 1, 2].every((i) => a0[i] < b1[i] && b0[i] < a1[i]);
const resolves = (key: string | null | undefined) => key == null || resolveMsg(5, TEXT, key) != null;
/** a point of the upright head in the scene */
const up = (p: V3) => headPt(p, 0);
/** a timeline on a stage clock the test moves by hand */
function timeline() {
  const clock = { h: 0 };
  return { tl: new Timeline(() => clock.h), clock };
}
const near = (a: number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const look = (o: Partial<Look> = {}): Look => ({ lit: null, clear: false, ovule: -1, liveTube: 0, liveTip: null, closed: false, ...o });

describe('exp5: zones → the logic', () => {
  it('passes the bench, the flower and its parts on, and nothing else', () => {
    expect(['bench', 'flower', 'petal', 'anther', 'ovary', 'style', 'stigma'].map(toolZone)).toEqual(['bench', 'flower', 'petal', 'anther', 'ovary', 'style', 'stigma']);
    expect([toolZone(null), toolZone('ovule3'), toolZone('pistil'), toolZone('fruit')]).toEqual([null, null, null, null]);
  });
  it('reads the ovules of the tip\'s places', () => {
    expect([ovuleOf('ovule0'), ovuleOf('ovule7'), ovuleOf('ovule'), ovuleOf('ovary'), ovuleOf(null)]).toEqual([0, 7, -1, -1, -1]);
  });
  it('says each part\'s name and what it is; the anther also what it does', () => {
    for (const p of PARTS) {
      const t = partText(p);
      expect(t.startsWith(md.parts[p] + ': ')).toBe(true);
      expect(t.length).toBeGreaterThan(md.parts[p].length + 12);
    }
    expect(partText('anther')).toContain(md.right.anther);
    expect(partText('stigma')).toBe(`${md.parts.stigma}: ${md.desc.stigma}`);
    expect(partText('ovule')).toBe(`${md.parts.ovule}: ${T5.desc.ovule}`);
  });
  it('names the days of the fast forward', () => {
    expect(L.DAYS.map(dayName)).toEqual([...md.days]);
  });
});

describe('exp5: the drop zones and the dots hold their parts', () => {
  it('the flower stands on the table; the upright head and its parts are inside the flower\'s places', () => {
    const over = (b: Box) => [0, 2].every((i) => b[0][i] >= TABLE[0][i] && b[1][i] <= TABLE[1][i]) && b[0][1] >= TABLE[0][1];
    for (const b of [FLOWER_BOX, UPRIGHT_BOX, ...Object.values(PART_BOX)]) expect(over(b)).toBe(true);
    expect(inside(PART_BOX.stigma, up(F.grain))).toBe(true);
    expect(inside(PART_BOX.ovary, up(F.ovary))).toBe(true);
    expect(inside(PART_BOX.style, up(F.styleIn)) || inside(PART_BOX.stigma, up(F.styleIn))).toBe(true);
    expect(inside(PART_BOX.style, up([0, (F.entry[1] + F.styleIn[1]) / 2, 0]))).toBe(true);
    expect(inside(PISTIL_BOX, up(F.ovary)) && inside(POLLEN_BOX, up(F.grain))).toBe(true);
    // the stick over the anthers is not over the stigma
    expect(overlap(PART_BOX.anther, PART_BOX.stigma)).toBe(false);
  });
  it('each ovule is a place of its own, inside the ovary', () => {
    expect(F.ovules).toHaveLength(8);
    F.ovules.forEach((o, i) => {
      expect(inside(ovuleBox(i), up([o[0], o[1], o[2]]))).toBe(true);
      expect(inside(PART_BOX.ovary, ovuleBox(i)[0]) && inside(PART_BOX.ovary, ovuleBox(i)[1])).toBe(true);
      for (let j = i + 1; j < 8; j++) expect(overlap(ovuleBox(i), ovuleBox(j))).toBe(false);
    });
  });
  it('the dots sit beside the flower, on the side of their names, each line going in to its part', () => {
    for (const p of PARTS) {
      const d = DOTS[p];
      expect(Math.sign(d.at[0])).toBe(d.side);
      expect(Math.abs(d.to[0])).toBeLessThan(Math.abs(d.at[0]));
      expect(inside(UPRIGHT_BOX, up(d.to))).toBe(true);
    }
    // the dots of one side are far enough apart for a 44 px button each
    for (const side of [-1, 1]) {
      const ys = PARTS.filter((p) => DOTS[p].side === side).map((p) => DOTS[p].at[1]).sort((a, b) => a - b);
      for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThan(0.05);
    }
  });
  it('the fruit on the plant can be clicked, and stays above the table', () => {
    expect(inside(FRUIT_BOX, FRUIT_AT)).toBe(true);
    expect(FRUIT_AT[1]).toBeGreaterThan(TABLE_Y + 0.2);
  });
});

describe('exp5: the tube and the cells come from the timeline alone', () => {
  it('the head turns upright for the structure view and back for the fast forward', () => {
    const { tl, clock } = timeline();
    expect(poseAt(tl, 0)).toEqual({ tilt: F.tilt, open: false });
    tl.add('cut', {}, DUR.cut);
    clock.h = DUR.cut;
    expect(poseAt(tl, tl.now)).toEqual({ tilt: 0, open: true });
    tl.add('restore', {}, DUR.restore);
    clock.h += DUR.restore;
    expect(poseAt(tl, tl.now)).toEqual({ tilt: F.tilt, open: false });
  });
  it('the tube grows from the grain down the style to the ovary, to its ovule; the pointer only draws it further', () => {
    const { tl, clock } = timeline();
    tl.add('cut', {}, DUR.cut);
    expect(tubePath(tl, 5, look())).toBeNull();
    tl.add('germ', {}, DUR.germ, 1);
    clock.h = 1 + DUR.germ + 0.01;
    let tp = tubePath(tl, tl.now, look())!;
    expect(near(tp.tip, F.styleIn)).toBe(true);
    expect(tp.parts[1]).toBeNull();
    // halfway down the style with the pointer
    tp = tubePath(tl, tl.now, look({ liveTube: 0.5 }))!;
    expect(tp.tip[1]).toBeCloseTo((F.styleIn[1] + F.entry[1]) / 2, 5);
    // let go there: the tube grows on by itself to the ovary
    tl.add('tube', { from: 0.5, to: 1 }, DUR.tube);
    clock.h += DUR.tube;
    tp = tubePath(tl, tl.now, look({ liveTube: 0.5 }))!;
    expect(near(tp.tip, F.entry)).toBe(true);
    // in the ovary the tip follows the pointer, then goes to the chosen ovule
    const live: V3 = [0.01, 0.03, 0.004];
    expect(tubePath(tl, tl.now, look({ liveTube: 1, liveTip: live }))!.tip).toEqual(live);
    tl.add('ovule', { from: live }, DUR.ovule);
    clock.h += DUR.ovule;
    tp = tubePath(tl, tl.now, look({ liveTube: 1, ovule: 3 }))!;
    expect(near(tp.parts[2]![0], F.entry)).toBe(true);
    expect(tp.tip[0]).toBeCloseTo(F.ovules[3][0], 5);
    // the fast forward closes the flower: no tube any more
    tl.add('restore', {}, DUR.restore);
    expect(tubePath(tl, tl.now + 0.01, look({ liveTube: 1, ovule: 3 }))).toBeNull();
  });
  it('the male cell waits at the tube\'s mouth, goes into the ovule and joins the female cell, which then stays', () => {
    const { tl, clock } = timeline();
    tl.add('cut', {}, DUR.cut);
    expect(malePath(tl, 1, 3)).toBeNull();
    tl.add('ovule', { from: F.entry }, DUR.ovule, 2);
    clock.h = 2.01;
    const wait = malePath(tl, tl.now, 3)!;
    expect(wait[1]).toBeLessThan(F.entry[1]);
    expect(femalePath(tl, tl.now, 3)).toBeNull();
    expect(malePath(tl, tl.now, -1)).toBeNull();
    clock.h = 5;
    const meet = tl.add('meet', {}, DUR.meet);
    expect(malePath(tl, meet.t0, 3)).toEqual(wait);
    expect(femalePath(tl, meet.t0, 3)).not.toBeNull();
    // in the ovule, on its way to the female cell
    const mid = meet.t0 + DUR.meet * (MEET.join[0] + MEET.join[1]) / 2, m = malePath(tl, mid, 3)!, f = femalePath(tl, mid, 3)!;
    expect(Math.hypot(m[0] - f[0], m[1] - f[1], m[2] - f[2])).toBeLessThan(0.006);
    // joined: one cell (the female one) until the flash and after it
    expect(malePath(tl, meet.t0 + DUR.meet * MEET.join[1] + 0.01, 3)).toBeNull();
    expect(femalePath(tl, meet.t0 + DUR.meet, 3)).toEqual(f);
    tl.add('restore', {}, DUR.restore, DUR.meet + 1);
    expect(femalePath(tl, meet.t0 + DUR.meet + 1.01, 3)).toBeNull();
  });
});

/** the lab's order of calls through a whole play (lab.svelte.ts), with a wrong move before each right one */
function play(s: S, seen: (s: S) => void) {
  const ok = (d: { ok: boolean; msg?: string | null }, want = true) => {
    expect(resolves(d.msg)).toBe(true);
    expect(d.ok).toBe(want);
    return d as any;
  };
  ok(L.decideTool(s, 'lens', 'flower'), false);
  ok(L.decideTool(s, 'flower', null), false);
  L.applyTool(s, ok(L.decideTool(s, 'flower', 'bench')).action);
  seen(s);
  expect(L.decideTool(s, 'flower', 'bench')).toEqual({ ok: false, msg: null });
  ok(L.decideTool(s, 'lens', 'bench'), false);
  L.applyTool(s, ok(L.decideTool(s, 'lens', 'flower')).action);
  ok(L.decideTool(s, 'stick', 'anther'), false);
  expect(L.canOpenStructure(s)).toBe(true);
  L.openStructure(s);
  seen(s);
  ok(L.decideObserve(s, 'anther'), false);
  for (const p of PARTS) {
    L.applyObserve(s, ok(L.decideObserve(s, p)).part);
    seen(s);
  }
  expect(L.canStartPollination(s)).toBe(true);
  L.startPollination(s);
  seen(s);
  ok(L.decideTool(s, 'stick', 'stigma'), false);
  L.applyTool(s, ok(L.decideTool(s, 'stick', 'anther')).action);
  expect(L.decideTool(s, 'stick', 'anther')).toEqual({ ok: false, msg: null });
  expect(ok(L.decideTool(s, 'stick', 'petal'), false).fall).toBe(true);
  L.applyTool(s, ok(L.decideTool(s, 'stick', 'stigma')).action);
  seen(s);
  ok(L.decideTool(s, 'stick', 'stigma'), false);
  ok(L.decideGerminate(s, 'pistil'), false);
  L.applyGerminate(s);
  ok(L.decideTubeRelease(s, 0.4, true), false);
  L.applyTube(s, 0.4);
  expect(s.tubeAtOvary).toBe(false);
  ok(L.decideTubeRelease(s, 0.98, false));
  L.applyTube(s, 0.98);
  expect(s.tubeAtOvary).toBe(true);
  ok(L.decideOvule(s, false), false);
  ok(L.decideOvule(s, true));
  L.applyOvule(s);
  ok(L.decideMale(s, false), false);
  ok(L.decideMale(s, true));
  L.applyMale(s);
  seen(s);
  expect(L.startLapse(s)).toBe(true);
  seen(s);
  for (const day of [7, 14, 30]) {
    expect(L.arrive(s)).toEqual({ day });
    seen(s);
    const d = ok(L.decideFruitClick(s), day !== 7);
    if (day === 7) {
      L.continueLapse(s);
      continue;
    }
    L.applyFruitClick(s, d.action);
    seen(s);
    if (day === 14) L.continueLapse(s);
  }
}

describe('exp5: the progress bar and the messages through a whole play', () => {
  it('opens the steps in order and leaves Cây con locked', () => {
    const s = L.initialState();
    const bars: string[][] = [];
    play(s, (x) => bars.push(toSteps(x as any)));
    expect(bars[0]).toEqual(['active', 'locked', 'locked', 'locked', 'locked', 'locked']);
    expect(bars.find((b) => b[1] === 'open')).toBeDefined();
    expect(bars.at(-1)).toEqual(['done', 'done', 'done', 'done', 'done', 'locked']);
    // never back: a step done stays done
    for (let i = 1; i < bars.length; i++) bars[i - 1].forEach((st, k) => st === 'done' && expect(bars[i][k]).toBe('done'));
    expect(s.finished).toBe(true);
  });
  it('every message the screen can meet has its text', () => {
    for (const k of Object.keys(md.msg)) expect(resolves(k)).toBe(true);
    for (const k of ['flowerOff', 'lensOff', 'stickLocked', 'stickDone', 'obsOrder', 'placeFirst']) expect(resolves(k)).toBe(true);
    expect(resolveMsg(5, TEXT, 'obsOrder', { part: md.parts.stamen })).toBe(app.obsOrder.replace('{0}', md.parts.stamen));
    const s = L.initialState();
    const keys = new Set<string>();
    play(s, (x) => {
      const k = L.promptKey(x);
      if (k) keys.add(k);
    });
    for (const k of keys) expect(resolves(k)).toBe(true);
  });
});

describe('the close-up of a part looked at (step 4)', () => {
  const room = (w: number, h: number, name = 90): Room => ({ w, h, x0: 0, x1: w, y0: 0, y1: h, names: Object.fromEntries(PARTS.map((p) => [p, name])) });
  it('holds the part, the point its line goes to and the next dot (the ovary whole for the last two), smaller than the flower', () => {
    PARTS.forEach((p, i) => {
      const next = PARTS[i + 1] ?? null, box = closeUpBox(p, next);
      for (const q of [DOTS[p].at, DOTS[p].to, ...(next ? [DOTS[next].at] : [])]) expect(inside(box, q), `${p}`).toBe(true);
      if (p === 'ovary' || p === 'ovule') expect(inside(box, [0.045, 0.085, 0.045]) && inside(box, [-0.045, 0, -0.045])).toBe(true);
      expect(box[1][0] - box[0][0]).toBeLessThan(0.4);
      expect(box[1][1] - box[0][1]).toBeLessThan(0.35);
    });
  });
  it('keeps room for the name on the side it goes, and gives up in a room too small', () => {
    const f = closeUpFraming('stamen', 'filament', room(800, 600), [])!, g = closeUpFraming('pistil', 'stigma', room(800, 600), [])!;
    // (the stamen's name goes left of its dot, the pistil's right)
    expect(f.rect!.x0 * 800).toBeGreaterThan(90);
    expect(800 - f.rect!.x1 * 800).toBeLessThan(40);
    expect(800 - g.rect!.x1 * 800).toBeGreaterThan(90);
    expect(closeUpFraming('stamen', 'filament', room(160, 600), [])).toBeNull();
    expect(closeUpFraming('stamen', 'filament', room(800, 80), [])).toBeNull();
  });
});
