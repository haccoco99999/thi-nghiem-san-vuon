// Experiment 3: the pure parts of the lab screen (src/lib/experiments/exp3): the drop zones hold the places they stand
// for, every message the screen can meet resolves to a text of APPENDIX B, the progress bar follows the logic, the
// words chosen for an outcome, how an outcome looks (cage 2's air, the chicks' weights and calls), the bounded lively
// motion, and the tray's own icons (no emoji anywhere).
import { beforeAll, describe, it, expect, vi } from 'vitest';
import * as L from '../../src/lib/logic/exp3.js';
import TEXT from '../../src/lib/content/exp3';
import { resolveMsg } from '../../src/lib/core/messages';
import { SFX } from '../../src/lib/core/sfx';
import { TABLE_Y } from '../../src/lib/models';
import { Timeline } from '../../src/lib/core/clock';
import { loadKits } from '../../src/lib/kit';
import { BENCH, Exp3Lab, ITEMS, TOOLS, TOOL_OK, callOf, cageBox, dayCues } from '../../src/lib/experiments/exp3/lab.svelte';
import { AT, CAGE_X, DAYS, DUR, LIVELY, Scene3, airLook, fall, livelyClock, livelyUntil, roundAt, sizeOf, weightAt } from '../../src/lib/experiments/exp3/scene';
import { comboText, grams, joinNames, missingLine, missingNames, resultText, tempText, weightText } from '../../src/lib/experiments/exp3/texts';
import { FACTOR_ICONS, ICONS } from '../../src/lib/experiments/exp3/icons';
import { SOUNDS } from '../../src/lib/experiments/exp3/sounds';
import { CAGE } from '../../src/lib/experiments/exp3/models';
import type { Box } from '../../src/lib/world/pick';

const md = TEXT.md, app = TEXT.app;
type S = ReturnType<typeof L.initialState>;
type C = Parameters<typeof L.evaluate>[0];
const inside = ([lo, hi]: Box, p: number[]) => p.every((v, i) => v >= lo[i] && v <= hi[i]);
const ZONES = ['bench', 'cage1', 'cage2', null] as const;
const ALL: C = { food: true, water: true, oxygen: true, light: true, temperature: 33 };
const of = (c: Partial<C>) => L.evaluate({ ...ALL, ...c });

/** a drop the way the screen makes it (lab.svelte.ts dropped): decide first, apply only a move the logic accepts */
function drop(s: S, item: string, zone: string | null) {
  const d = L.decideDrop(s, item, zone) as { ok: boolean; msg?: string | null; action?: string };
  if (d.ok && d.action) L.apply(s, d.action);
  return d;
}
/** every state the student can reach while setting up, as a short list of moves from the start */
function* setups(): Generator<S> {
  const s0 = L.initialState();
  yield s0;
  const s1 = L.initialState();
  drop(s1, 'cage1', 'bench');
  yield s1;
  const s2 = structuredClone(s1);
  drop(s2, 'cage2', 'bench');
  yield s2;
  const s3 = structuredClone(s2);
  drop(s3, 'chickB', 'cage2');
  yield s3;
  const s4 = structuredClone(s3);
  drop(s4, 'chickA', 'cage1');
  yield s4;
  for (const tool of TOOLS) {
    const s5 = structuredClone(s4);
    drop(s5, tool, 'cage2');
    yield s5;
  }
}

describe('exp3: the drop zones', () => {
  it('lays both cages inside the table, apart, and each in its own zone', () => {
    for (const n of [1, 2] as const) {
      const [lo, hi] = cageBox(n);
      expect(inside(BENCH, lo) && inside(BENCH, hi)).toBe(true);
      expect(inside(cageBox(n), [CAGE_X[n], TABLE_Y + CAGE.h / 2, 0])).toBe(true);
    }
    expect(cageBox(1)[1][0]).toBeLessThan(cageBox(2)[0][0]);
  });
  it('has the tray of md.tray, in its order, and a tool for each of cage 2\'s four things', () => {
    expect(ITEMS).toEqual(['cage1', 'cage2', 'chickA', 'chickB', 'lid', 'food', 'water', 'lamp']);
    expect(ITEMS.map((i) => md.tray[i])).toEqual(['Chuồng 1', 'Chuồng 2', 'Gà con A', 'Gà con B', 'Nắp chuồng', 'Khay thức ăn', 'Bát nước', 'Đèn chiếu sáng']);
    expect([...TOOLS].sort()).toEqual(['food', 'lamp', 'lid', 'water']);
  });
});

describe('exp3: every message resolves to a text', () => {
  it('for every drop of every item on every place, in every set-up state', () => {
    const keys = new Set<string>();
    for (const s of setups()) {
      for (const item of ITEMS) {
        for (const zone of ZONES) {
          const d = L.decideDrop(structuredClone(s), item, zone) as { ok: boolean; msg?: string | null };
          if (d.ok || d.msg == null) continue;
          keys.add(d.msg);
          expect(resolveMsg(3, TEXT, d.msg), `${item} → ${zone}: ${d.msg}`).toBeTruthy();
        }
      }
      const locked = L.lockedKey(s);
      if (locked) expect(resolveMsg(3, TEXT, locked)).toBeTruthy();
    }
    // the wrong moves of PART 2 are all met
    for (const k of ['placeCages', 'placeChicks', 'chickWrong', 'cage1Fixed', 'lidOnly2']) expect(keys).toContain(k);
  });
  it('the wrong moves say what PART 2 says', () => {
    const s = L.initialState();
    expect(drop(s, 'chickA', 'cage1').msg).toBe('placeCages');
    expect(drop(s, 'food', 'bench').msg).toBe('placeCages');
    drop(s, 'cage1', 'bench');
    drop(s, 'cage2', 'cage1');
    expect(s.cages).toEqual({ 1: true, 2: true });
    expect(drop(s, 'lamp', 'cage2').msg).toBe('placeChicks');
    expect(drop(s, 'chickA', 'cage2').msg).toBe('chickWrong');
    expect(drop(s, 'chickB', 'cage1').msg).toBe('chickWrong');
    drop(s, 'chickA', 'cage1');
    drop(s, 'chickB', 'cage2');
    expect(drop(s, 'food', 'cage1').msg).toBe('cage1Fixed');
    expect(drop(s, 'lid', 'cage1').msg).toBe('lidOnly2');
    expect(drop(s, 'water', 'bench').msg).toBe('water');
    expect(resolveMsg(3, TEXT, 'fixedTemp')).toBe(md.msg.fixedTemp);
  });
  it('each tool put into cage 2 has its own answer', () => {
    for (const t of TOOLS) expect(TOOL_OK[t]).toMatch(/\S/);
    expect(new Set(Object.values(TOOL_OK)).size).toBe(TOOLS.length);
  });
  it('nothing can change after the start: a drop is only "locked" (the wrong sound, no text)', () => {
    const s = [...setups()].at(-1)!;
    L.start(s);
    for (const item of ITEMS) for (const zone of ZONES) {
      const d = L.decideDrop(s, item, zone) as { ok: boolean; msg?: string | null };
      expect(d.ok).toBe(false);
      expect(resolveMsg(3, TEXT, d.msg)).toBeNull();
    }
    expect(L.canChangeTemperature(s)).toBe(false);
    expect(L.canOpenLid(s)).toBe(false);
  });
});

describe('exp3: the progress bar follows the logic', () => {
  it('goes through the four steps of md.steps', () => {
    expect(md.steps).toHaveLength(4);
    const s = L.initialState();
    const bar = () => L.stepStates(s);
    expect(bar()).toEqual(['active', 'locked', 'locked', 'locked']);
    drop(s, 'cage1', 'bench');
    drop(s, 'cage2', 'bench');
    drop(s, 'chickA', 'cage1');
    expect(bar()).toEqual(['active', 'locked', 'locked', 'locked']);
    drop(s, 'chickB', 'cage2');
    expect(bar()).toEqual(['done', 'active', 'locked', 'locked']);
    L.start(s);
    expect(bar()).toEqual(['done', 'done', 'active', 'locked']);
    L.finish(s);
    expect(bar()).toEqual(['done', 'done', 'done', 'active']);
  });
});

describe('exp3: the words for an outcome', () => {
  it('joins names the Vietnamese way', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames(['O₂'])).toBe('O₂');
    expect(joinNames(['O₂', 'ánh sáng'])).toBe(`O₂ ${app.and} ánh sáng`);
    expect(joinNames(['a', 'b', 'c'])).toBe(`a, b ${app.and} c`);
  });
  it('names what cage 2 lacks, a temperature out of its band once', () => {
    expect(missingNames(of({}))).toBe('');
    expect(missingLine(of({}))).toBe(app.nothingMissing);
    const two = of({ oxygen: false, light: false });
    expect(missingNames(two)).toBe(joinNames([app.factorNames.oxygen, app.factorNames.light]));
    expect(missingLine(two)).toBe(`${app.missingLabel}: ${missingNames(two)}`);
    for (const t of [20, 30, 37, 45]) expect(missingNames(of({ temperature: t }))).toBe(app.factorNames[of({ temperature: t }).causes[0] as keyof typeof app.factorNames]);
  });
  it('says each level\'s result, and "Không sống được sau 7 ngày" for a chick that does not survive', () => {
    expect(resultText(of({}))).toBe(md.compare.healthy);
    expect(resultText(of({ light: false }))).toBe(md.temp.cool.result);
    expect(resultText(of({ food: false }))).toBe(app.levelText.weak);
    expect(resultText(of({ water: false }))).toBe(app.levelText.dying);
    expect(resultText(of({ temperature: 45 }))).toBe('Không sống được sau 7 ngày');
    expect(resultText(of({ temperature: 10 }))).toBe('Không sống được sau 7 ngày');
  });
  it('explains several causes together, never one alone', () => {
    expect(comboText(of({ food: false }))).toBeNull();
    const two = of({ oxygen: false, light: false });
    expect(comboText(two)).toBe(`${md.combo.lead} ${missingNames(two)}. ${md.combo.tail}`);
    expect(comboText(of({ food: false, water: false, light: false, temperature: 37 }))).toBe(md.combo.dead);
  });
  it('writes temperatures and weights as the texts do', () => {
    expect(tempText(of({ temperature: 33 }))).toBe(`33°C (${md.temp.ideal.range})`);
    expect(grams(64.6)).toBe('65g');
    expect(weightText(of({}))).toBe('65g → 75g');
    expect(weightText(of({ light: false }))).toBe('65g → 72g');
    expect(weightText(of({ temperature: 50 }))).toBeNull();
  });
});

describe('exp3: how an outcome looks', () => {
  const air = (c: Partial<C>, day: number) => airLook(L.envAt(of(c), day));
  it('a healthy cage 2 stays clear, lit and mild', () => {
    for (const d of [0, 3.5, 7]) expect(air({}, d)).toEqual({ glass: 0.1, dusk: 0, drops: 0, drips: false, dark: 0, warm: 0, cool: 0, frost: false, ribbons: 0 });
  });
  it('a sealed cage fogs up day by day until the drops run down', () => {
    const days = [0, 2, 4, 7].map((d) => air({ oxygen: false }, d));
    for (let i = 1; i < days.length; i++) expect(days[i].glass).toBeGreaterThanOrEqual(days[i - 1].glass);
    expect(days[0].drops).toBe(0);
    expect(days.at(-1)).toMatchObject({ drops: 3, drips: true });
  });
  it('a cage without its lamp darkens; cold air frosts; hot air rises in ribbons, warm in fewer', () => {
    // no lamp: a deep veil, and the fogged glass turns dusky instead of shining white (it stays fogged as much)
    const unlit = air({ light: false, oxygen: false }, 7), lit = air({ oxygen: false }, 7);
    expect(unlit.dark).toBeGreaterThan(0.6);
    expect(unlit.dusk).toBeGreaterThan(0.6);
    expect(lit.dusk).toBe(0);
    expect(unlit.glass).toBeGreaterThanOrEqual(lit.glass);
    expect(air({ temperature: 60 }, 7).warm).toBeGreaterThan(0.25);
    expect(air({ temperature: 10 }, 7)).toMatchObject({ frost: true, ribbons: 0 });
    expect(air({ temperature: 30 }, 7)).toMatchObject({ frost: false });
    expect(air({ temperature: 30 }, 7).cool).toBeGreaterThan(0);
    expect(air({ temperature: 50 }, 7).ribbons).toBe(4);
    expect(air({ temperature: 37 }, 7).ribbons).toBe(2);
  });
  it('several causes show together', () => {
    const a = air({ oxygen: false, light: false, temperature: 50 }, 7);
    expect(a.drops > 0 && a.dark > 0 && a.ribbons > 0).toBe(true);
  });
  it('cage 1 grows from 65 g to 75 g; cage 2 to the weight of its level; a chick that dies does not grow', () => {
    expect(weightAt(null, 0)).toBe(65);
    expect(weightAt(null, DAYS)).toBe(75);
    expect(weightAt(of({ food: false }), DAYS)).toBe(L.WEIGHT_AFTER.weak);
    expect(weightAt(of({ temperature: 50 }), DAYS)).toBe(65);
    for (let d = 1; d <= DAYS; d++) expect(weightAt(null, d)).toBeGreaterThanOrEqual(weightAt(null, d - 1));
    expect(sizeOf(65)).toBe(1);
    expect(sizeOf(75)).toBeGreaterThan(1.1);
  });
  it('the chick calls as it feels: a peep when well, loud chirps without water, quiet once it lies down', () => {
    const call = (c: Partial<C>, d: number) => callOf(L.profileAt(of(c), d) as unknown as Record<string, number>);
    expect(call({}, 3.5)).toBe('peep');
    expect(call({ water: false }, 6.5)).toBe('chirp');
    expect(call({ temperature: 10 }, 1)).toBe('peep');
    expect(call({ temperature: 10 }, 4.5)).toBe('peepWeak');
    expect(call({ temperature: 10 }, 6.5)).toBeNull();
    expect(call({ temperature: 50 }, 7)).toBeNull();
  });
  it('the seven days turn a page each day, and every sound of the days is in the catalog', () => {
    const cues = dayCues(of({ water: false, light: false }));
    expect(cues.filter((c) => c.sfx === 'page').map((c) => c.at)).toEqual(Array.from({ length: DAYS }, (_, i) => i * DUR.day));
    const catalog = { ...SFX, ...SOUNDS } as Record<string, unknown>;
    for (const c of cues) {
      expect(catalog[c.sfx], c.sfx).toBeTypeOf('function');
      expect(c.at).toBeGreaterThanOrEqual(0);
      expect(c.at).toBeLessThan(DAYS * DUR.day);
    }
  });
  it('a cage falls onto the table with one small bounce and stays down', () => {
    expect(fall(0)).toBe(1);
    expect(fall(AT.land)).toBe(0);
    expect(fall(1)).toBeCloseTo(0, 10);
    for (let k = AT.land; k <= 1; k += 0.05) expect(fall(k)).toBeGreaterThanOrEqual(0);
    for (let k = AT.land; k <= 1; k += 0.05) expect(fall(k)).toBeLessThanOrEqual(0.06);
  });
  it('a chick\'s round stays on its cage floor and never jumps', () => {
    let prev = roundAt(0);
    for (let u = 0.02; u < 40; u += 0.02) {
      const w = roundAt(u);
      expect(Math.abs(w.x)).toBeLessThan(CAGE.w / 2 - 0.1);
      expect(Math.abs(w.z)).toBeLessThan(CAGE.d / 2 - 0.1);
      expect(Math.hypot(w.x - prev.x, w.z - prev.z)).toBeLessThan(0.015);
      prev = w;
    }
  });
  it('turns continuously, including on the frame where a new lap begins', () => {
    let prev = roundAt(0), peak = 0;
    for (let frame = 1; frame <= 1800; frame++) {
      const next = roundAt(frame / 60), delta = next.yaw - prev.yaw;
      peak = Math.max(peak, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))));
      prev = next;
    }
    expect(peak * 180 / Math.PI).toBeLessThan(7);
  });
});

describe('exp3: the lively motion ends, so the stage can sleep', () => {
  const ev = (t0: number, dur: number) => ({ t0, dur });
  it('is lively until LIVELY seconds after the last thing that happened', () => {
    expect(livelyUntil([], 5)).toBe(-Infinity);
    const evs = [ev(0, 1), ev(3, 0.5)];
    expect(livelyUntil(evs, 2)).toBe(1 + LIVELY);
    expect(livelyUntil(evs, 4)).toBe(3.5 + LIVELY);
  });
  it('its clock runs inside the lively windows only, and never jumps', () => {
    expect(livelyClock([], 10)).toBe(0);
    const evs = [ev(0, 1), ev(30, 1)];
    expect(livelyClock(evs, 5)).toBe(5);
    expect(livelyClock(evs, 20)).toBe(1 + LIVELY);
    expect(livelyClock(evs, 30)).toBe(1 + LIVELY);
    expect(livelyClock(evs, 32)).toBe(1 + LIVELY + 2);
    // overlapping windows count once
    expect(livelyClock([ev(0, 1), ev(2, 1)], 100)).toBe(3 + LIVELY);
    for (let t = 0; t < 50; t += 0.25) expect(livelyClock(evs, t + 0.25) - livelyClock(evs, t)).toBeLessThanOrEqual(0.25 + 1e-9);
  });
  it('uses plain moving frames for the chicks but still updates shadows for a moving prop', () => {
    const lab = new Exp3Lab();
    lab.tl.add('chickA', {}, DUR.chick);
    expect(lab.motion(1)).toBe('unshadowed');
    expect(lab.motion(1 + LIVELY)).toBe('none');
    lab.tl.add('lamp', {}, DUR.lamp, 10);
    lab.tl.add('days', {}, DUR.day * DAYS, 12);
    expect(lab.motion(10.5)).toBe('active');
    expect(lab.motion(13)).toBe('unshadowed');
    lab.tl.pause();
    expect(lab.motion(13)).toBe('none');
  });
});

describe('exp3: the animated chick rig', () => {
  let scene: Scene3;
  beforeAll(async () => {
    // The classic sound kit registers on window, even though no canvas or audio device is needed for posing.
    vi.stubGlobal('window', globalThis);
    try { scene = new Scene3(await loadKits()); } finally { vi.unstubAllGlobals(); }
  });
  const timeline = () => {
    const tl = new Timeline(() => 0);
    tl.add('cage1', {}, DUR.cage);
    tl.add('chickA', {}, DUR.chick, DUR.cage);
    return tl;
  };
  it('lands once on the peep, then alternates feet without lifting the whole bird off the bedding', () => {
    const tl = timeline(), c = scene.chicks.A, feetUp = [false, false];
    scene.show(DUR.cage, tl);
    expect(c.root.position.y).toBeGreaterThan(CAGE.floor);
    for (let f = 0; f <= 240; f++) {
      scene.show(DUR.cage + AT.land * DUR.chick + f / 60, tl);
      expect(c.root.position.y).toBeCloseTo(CAGE.floor, 8);
      expect(Math.min(...c.legs.map(l => l.position.y))).toBeCloseTo(0, 8);
      c.legs.forEach((l, i) => { if (l.position.y > 0.005) feetUp[i] = true; });
    }
    expect(feetUp).toEqual([true, true]);
  });
  it('seeks to the same pose out of order, and rests with both feet planted across an idle gap', () => {
    const tl = timeline(), c = scene.chicks.A;
    const pose = (t: number) => {
      scene.show(t, tl);
      return [...c.root.position.toArray(), c.root.rotation.y, c.head.rotation.y, c.body.position.y,
        ...c.legs.flatMap(l => [l.position.x, l.position.y])];
    };
    const midStep = DUR.cage + DUR.chick + 1.95, before = pose(midStep), asleep = pose(20);
    expect(c.legs.map(l => l.position.y)).toEqual([0, 0]);
    tl.add('food', {}, DUR.food, 25);
    expect(pose(25)).toEqual(asleep);
    expect(pose(midStep)).toEqual(before);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    try {
      expect(pose(midStep)).toEqual(pose(midStep + 1));
      expect(c.legs.map(l => l.position.y)).toEqual([0, 0]);
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('exp3: the tray draws its own icons', () => {
  it('an SVG for every card, and five for the five factors', () => {
    for (const i of ITEMS) expect(ICONS[i], i).toMatch(/^<svg [^>]*aria-hidden="true"/);
    expect(FACTOR_ICONS).toHaveLength(md.done.items.length);
  });
  it('no emoji anywhere (not even from app.icons)', () => {
    const emoji = /\p{Extended_Pictographic}/u;
    for (const s of [...Object.values(ICONS), ...FACTOR_ICONS]) expect(s).not.toMatch(emoji);
  });
});
