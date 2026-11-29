// Play-through tests (GOAL.md task 1.5): each experiment's logic is played from initialState() to its end the way
// the UI uses it (decide first, apply only when the decision is ok), checking the progress bar, the exact message
// keys of the wrong moves in docs/PROMPT.md PART 2, and the rules "kept on purpose, do not fix".
// The logic is the source of truth: where PART 2 says something else, the test follows the logic and says why in a
// "NOTE (spec mismatch)" comment.
import { describe, it, expect } from 'vitest';
import * as bands from '../../src/lib/logic/temperature-bands.js';
import * as e1 from '../../src/lib/logic/exp1.js';
import * as e2 from '../../src/lib/logic/exp2.js';
import * as e3 from '../../src/lib/logic/exp3.js';
import * as e4 from '../../src/lib/logic/exp4.js';
import * as e5 from '../../src/lib/logic/exp5.js';
import * as e6 from '../../src/lib/logic/exp6.js';
import * as e7 from '../../src/lib/logic/exp7.js';
import * as e8 from '../../src/lib/logic/exp8.js';
import t1 from '../../src/lib/content/exp1';
import t2 from '../../src/lib/content/exp2';
import t3 from '../../src/lib/content/exp3';
import t4 from '../../src/lib/content/exp4';
import t5 from '../../src/lib/content/exp5';
import t6 from '../../src/lib/content/exp6';
import t7 from '../../src/lib/content/exp7';
import t8 from '../../src/lib/content/exp8';
import { lookupKey, resolveMsg, fill } from '../../src/lib/core/messages';

const T: any[] = [null, t1, t2, t3, t4, t5, t6, t7, t8];

/** Keys the logic returns on purpose without any text (the drop is just ignored). */
const SILENT: Record<number, string[]> = { 1: ['locked'], 3: ['locked'] };

/** A key returned by the logic must have a non-empty text, unless it is one of the intentionally silent ones. */
function expectText(n: number, key: string | null | undefined): void {
  if (key == null) return;
  const s = lookupKey(n, T[n], key);
  if (SILENT[n]?.includes(key)) {
    expect(s, `exp${n}: '${key}' should show nothing`).toBeNull();
    return;
  }
  expect(typeof s === 'string' && s.trim().length > 0, `exp${n}: no text for the key '${key}'`).toBe(true);
}

/** The decision refuses the move with exactly `key` (null: silently ignored), and that key has a text. */
function expectRefused(n: number, d: any, key: string | null): void {
  expect(d.ok, `expected a refusal with '${key}'`).toBe(false);
  expect(d.msg ?? null).toBe(key);
  expectText(n, key);
}

/** The UI rule: ask decide first and apply only when it says ok. Returns the decision. */
function act(d: any, apply: (d: any) => unknown): any {
  if (d.ok) apply(d);
  return d;
}

/** "Ngày 7" / "NGÀY 7" → 7 */
const dayNumbers = (days: readonly string[]): number[] => days.map((d) => Number(/\d+/.exec(d)![0]));

const snapshot = (o: unknown): unknown => JSON.parse(JSON.stringify(o));

/* =============================================================================================================
   EXPERIMENT 1: plant needs (mung bean, pot A = control, pot B = changed)
   ============================================================================================================= */
describe('Experiment 1 – play-through (exp1)', () => {
  const E: any = e1;
  const t: any = t1;
  const TOOLS = ['water', 'gravel', 'blackBin', 'clearBin'];
  const IDEAL = { water: true, minerals: true, air: true, light: true, temperature: 33 };
  const drop = (s: any, item: string, zone: string | null) => act(E.decideDrop(s, item, zone), (d) => E.apply(s, d.action));
  const bothPots = () => {
    const s = E.initialState();
    drop(s, 'potA', 'bench');
    drop(s, 'potB', 'bench');
    return s;
  };

  it('plays from the empty table to the observation', () => {
    const s = E.initialState();
    expect(s.phase).toBe('initial');
    expect(s.B).toEqual({ water: false, minerals: true, air: true, light: true, temperature: 28 });
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.canStart(s)).toBe(false);

    // pots in any order; each lands in its own place wherever it is dropped on the table
    expect(drop(s, 'potB', 'potA')).toEqual({ ok: true, action: 'placeB' });
    expect(s.placed).toEqual({ A: false, B: true });
    expect(s.phase).toBe('plantPlacement');
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.canStart(s)).toBe(false);

    expect(drop(s, 'potA', 'potB')).toEqual({ ok: true, action: 'placeA' });
    expect(s.phase).toBe('conditionSetup');
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'locked']);
    expect(E.setupSoil(s.B)).toBe('rich');

    // pot B starts without water: the student waters it and sets the ideal temperature
    expect(drop(s, 'water', 'potB')).toEqual({ ok: true, action: 'water' });
    expect(s.B.water).toBe(true);
    expect(s.tools.watered).toBe(true);
    expect(E.setupSoil(s.B)).toBe('moist');
    for (let i = 0; i < 5; i++) expect(E.changeTemperature(s, +1)).toBe(true);
    expect(s.B.temperature).toBe(33);
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'locked']);

    expect(E.canStart(s)).toBe(true);
    expect(E.start(s)).toBe(true);
    expect(s.phase).toBe('experimentRunning');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', 'locked']);

    // fast forward through md.days; pot B reaches its outcome on the last day
    const out = E.evaluate(s.B);
    expect(out).toMatchObject({ key: 'healthy', level: 'healthy', causes: [], score: 0, deadDay: null, soil: 'moist' });
    expect(out.visual.height).toBe(25);
    const days = dayNumbers(t.md.days);
    expect(days).toEqual([1, 3, 7, 14]);
    const k = [0, ...days].map((d) => E.progressAt(d, out));
    expect(k[0]).toBe(0);
    for (let i = 1; i < k.length; i++) expect(k[i]).toBeGreaterThan(k[i - 1]);
    expect(k[k.length - 1]).toBe(1);

    expect(E.finish(s)).toBe(true);
    expect(s.phase).toBe('observation');
    // the logic's end: the first three steps done, the results step active
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active']);
    expect(E.finish(s)).toBe(false);
  });

  it('pots: off the table → potOffTable; a pot already placed is ignored', () => {
    const s = E.initialState();
    expectRefused(1, E.decideDrop(s, 'potA', null), 'potOffTable');
    expectRefused(1, E.decideDrop(s, 'potB', null), 'potOffTable');
    for (const zone of ['bench', 'potA', 'potB']) expect(E.decideDrop(s, 'potA', zone)).toEqual({ ok: true, action: 'placeA' });
    drop(s, 'potA', 'bench');
    expectRefused(1, E.decideDrop(s, 'potA', 'bench'), null);
    expect(s.placed).toEqual({ A: true, B: false });
  });

  it('tools: before both pots → placePotsFirst, on pot A → toolOnControl, elsewhere → md.msg.<tool>', () => {
    const s = E.initialState();
    for (const tool of TOOLS) expectRefused(1, E.decideDrop(s, tool, 'potB'), 'placePotsFirst');
    drop(s, 'potA', 'bench');
    for (const tool of TOOLS) expectRefused(1, E.decideDrop(s, tool, 'potB'), 'placePotsFirst');
    drop(s, 'potB', 'bench');
    const before = snapshot(s);
    for (const tool of TOOLS) {
      expectRefused(1, E.decideDrop(s, tool, 'potA'), 'toolOnControl');
      expectRefused(1, E.decideDrop(s, tool, 'bench'), tool);
      expectRefused(1, E.decideDrop(s, tool, null), tool);
      expect(t.md.msg[tool]).toBeTruthy();
    }
    expect(s).toEqual(before);
  });

  it('tools act on pot B: the can and the gravel can be used again, each bin goes on once and stays', () => {
    const s = bothPots();
    for (const tool of TOOLS) expect(drop(s, tool, 'potB')).toEqual({ ok: true, action: tool });
    expect(s.B).toEqual({ water: true, minerals: false, air: false, light: false, temperature: 28 });
    expect(s.tools).toEqual({ watered: true, gravelUsed: true, blackBin: true, clearBin: true });
    expect(E.setupSoil(s.B)).toBe('gravelMoist');

    expect(drop(s, 'water', 'potB').ok).toBe(true);
    expect(drop(s, 'gravel', 'potB').ok).toBe(true);
    expectRefused(1, E.decideDrop(s, 'blackBin', 'potB'), null);
    expectRefused(1, E.decideDrop(s, 'clearBin', 'potB'), null);
    // washed gravel cannot be undone (only a reset brings the minerals back), whatever comes after it
    expect(s.B.minerals).toBe(false);
    expect(s.phase).toBe('conditionSetup');
  });

  it('the soil look while setting up follows setupSoil(B)', () => {
    expect(E.setupSoil({ minerals: true, water: false })).toBe('rich');
    expect(E.setupSoil({ minerals: true, water: true })).toBe('moist');
    expect(E.setupSoil({ minerals: false, water: false })).toBe('gravel');
    expect(E.setupSoil({ minerals: false, water: true })).toBe('gravelMoist');
  });

  it('thermostat: ±1 °C, 0–60 °C, starts at 28 °C, locked before both pots and after the start', () => {
    expect(E.DEFAULT_TEMP).toBe(28);
    const s = E.initialState();
    expect(s.B.temperature).toBe(28);
    expect(E.canChangeTemperature(s)).toBe(false);
    expect(E.changeTemperature(s, +1)).toBe(false);
    drop(s, 'potA', 'bench');
    expect(E.canChangeTemperature(s)).toBe(false);
    expect(E.changeTemperature(s, -1)).toBe(false);
    expect(s.B.temperature).toBe(28);
    expect(t.app.unlockHint).toBeTruthy();

    drop(s, 'potB', 'bench');
    expect(E.canChangeTemperature(s)).toBe(true);
    expect(E.changeTemperature(s, +1)).toBe(true);
    expect(s.B.temperature).toBe(29);
    expect(E.changeTemperature(s, -1)).toBe(true);
    expect(s.B.temperature).toBe(28);
    for (let i = 0; i < 28; i++) E.changeTemperature(s, -1);
    expect(s.B.temperature).toBe(0);
    expect(E.changeTemperature(s, -1)).toBe(false);
    expect(s.B.temperature).toBe(bands.MIN);
    for (let i = 0; i < 60; i++) E.changeTemperature(s, +1);
    expect(s.B.temperature).toBe(60);
    expect(E.changeTemperature(s, +1)).toBe(false);
    expect(s.B.temperature).toBe(bands.MAX);

    E.start(s);
    expect(E.canChangeTemperature(s)).toBe(false);
    expect(E.changeTemperature(s, -1)).toBe(false);
    E.finish(s);
    expect(E.changeTemperature(s, -1)).toBe(false);
    expect(s.B.temperature).toBe(60);
  });

  it('start is locked until both pots are on the table; after it nothing can be changed', () => {
    const s = E.initialState();
    expect(E.start(s)).toBe(false);
    drop(s, 'potA', 'bench');
    expect(E.start(s)).toBe(false);
    expect(s.phase).toBe('plantPlacement');
    drop(s, 'potB', 'bench');
    drop(s, 'blackBin', 'potB');
    expect(E.start(s)).toBe(true);
    const frozen = snapshot(s);
    for (const phase of ['experimentRunning', 'observation']) {
      expect(s.phase).toBe(phase);
      for (const item of ['potA', 'potB', ...TOOLS]) {
        for (const zone of ['potA', 'potB', 'bench', null]) expectRefused(1, E.decideDrop(s, item, zone), 'locked');
      }
      expect(E.canStart(s)).toBe(false);
      expect(E.start(s)).toBe(false);
      expect({ ...s, phase: 'experimentRunning' }).toEqual(frozen);
      E.finish(s);
    }
  });

  it('kept on purpose: the temperature table 0–27 dies, 28–31 not normal, 32–35 healthy, 36–39 not normal, 40–60 dies by day 7', () => {
    const rows: [number, number, string, string, number | null][] = [
      [0, 27, 'cold', 'dead', 14],
      [28, 31, 'cool', 'abnormal', null],
      [32, 35, 'ideal', 'healthy', null],
      [36, 39, 'warm', 'abnormal', null],
      [40, 60, 'hot', 'dead', 7]
    ];
    for (const [lo, hi, band, level, deadDay] of rows) {
      for (let c = lo; c <= hi; c++) {
        const r = E.evaluate({ ...IDEAL, temperature: c });
        expect(r.band, `${c} °C`).toBe(band);
        expect(r.level, `${c} °C`).toBe(level);
        expect(r.deadDay, `${c} °C`).toBe(deadDay);
        expect(r.causes).toEqual(band === 'ideal' ? [] : [band]);
      }
      expect(t.md.temp[band].range).toBe(bands.rangeLabel(band));
    }
    // even the default 28 °C is "alive but not normal"
    expect(E.evaluate({ ...IDEAL, temperature: E.DEFAULT_TEMP })).toMatchObject({ band: 'cool', level: 'abnormal', key: 'cool' });
    // heat kills by day 7 and the change is complete on day 7; cold takes the full 14 days
    const hot = E.evaluate({ ...IDEAL, temperature: 45 });
    expect(hot.deadDay).toBe(7);
    expect(E.progressAt(7, hot)).toBe(1);
    const cold = E.evaluate({ ...IDEAL, temperature: 20 });
    expect(cold.deadDay).toBe(14);
    expect(E.progressAt(7, cold)).toBeLessThan(1);
    expect(E.progressAt(14, cold)).toBe(1);
    // the surroundings: frost when cold, shimmer when warm or hot
    expect(cold.env).toEqual({ cold: true, hot: false, dark: false, sealed: false });
    expect(E.evaluate({ ...IDEAL, temperature: 37 }).env.hot).toBe(true);
    expect(hot.env.hot).toBe(true);
  });

  it('one missing factor: its own result, look and text (md.obs.<cause>)', () => {
    const cases: [string, string, number | null, string][] = [
      ['water', 'dead', 14, 'dry'],
      ['air', 'dead', 14, 'soggy'],
      ['light', 'dying', null, 'moist'],
      ['minerals', 'weak', null, 'gravelMoist']
    ];
    for (const [f, level, deadDay, soil] of cases) {
      const r = E.evaluate({ ...IDEAL, [f]: false });
      expect(r).toMatchObject({ causes: [f], key: f, level, deadDay, soil });
      expect(r.visual).toEqual(E.FX[f]);
      expect(t.md.obs[f]).toBeTruthy();
    }
    expect(E.evaluate({ ...IDEAL, light: false }).env.dark).toBe(true);
    expect(E.evaluate({ ...IDEAL, air: false }).env.sealed).toBe(true);
    const ok = E.evaluate(IDEAL);
    expect(ok).toMatchObject({ key: 'healthy', level: 'healthy', score: 0, deadDay: null });
    expect(ok.visual).toEqual(E.FX.healthy);
    expect(t.md.healthy).toBeTruthy();
  });

  it('kept on purpose: several missing factors are combined and every cause is listed', () => {
    const all = E.evaluate({ water: false, minerals: false, air: false, light: false, temperature: 0 });
    expect(all.causes).toEqual(['water', 'air', 'light', 'minerals', 'cold']);
    expect(all).toMatchObject({ key: 'combo', level: 'dead', deadDay: 14, soil: 'gravel' });
    // with heat among the causes the plant dies by day 7
    expect(E.evaluate({ ...IDEAL, water: false, temperature: 45 })).toMatchObject({ causes: ['water', 'hot'], deadDay: 7 });
    // the starting pot B (no water, 28 °C) is a combination too
    expect(E.evaluate(E.initialState().B)).toMatchObject({ causes: ['water', 'cool'], key: 'combo', level: 'dead' });

    // NOTE (spec mismatch): PART 2 says "the worst effect decides"; the logic ADDS the scores of all the causes
    // (SCORE: abnormal 1, weak 2, dying 3, dead 5; 5+ dead, 3+ dying, 2 weak, 1 abnormal), so two milder causes
    // can end worse than the worst of them alone. Only the look (visual) starts from the worst cause.
    expect(E.SCORE).toEqual({ healthy: 0, abnormal: 1, weak: 2, dying: 3, dead: 5 });
    const lightMinerals = E.evaluate({ ...IDEAL, light: false, minerals: false });
    expect(lightMinerals).toMatchObject({ causes: ['light', 'minerals'], key: 'combo', score: 5, level: 'dead', deadDay: 14 });
    expect(E.evaluate({ ...IDEAL, minerals: false, temperature: 28 })).toMatchObject({ score: 3, level: 'dying' });
    expect(E.evaluate({ ...IDEAL, light: false, temperature: 28 })).toMatchObject({ score: 4, level: 'dying' });
    expect(lightMinerals.visual.height).toBe(Math.min(E.FX.light.height, E.FX.minerals.height));
    // the result card texts for combinations
    expectText(1, 'comboDead');
    expectText(1, 'comboWeak');
  });
});

/* =============================================================================================================
   EXPERIMENT 2: gas, water and minerals exchange of a potted plant (two topics, either order)
   ============================================================================================================= */
describe('Experiment 2 – play-through (exp2)', () => {
  const E: any = e2;
  const t: any = t2;
  /** a tool drop that must be accepted; returns what applyTool reports */
  const useTool = (s: any, tool: string, zone: string | null) => {
    const d = E.decideTool(s, tool, zone);
    expect(d.ok, `${tool} on ${zone}`).toBe(true);
    return E.applyTool(s, d.action);
  };
  /** a gas move that must be accepted; returns what applyGas reports */
  const moveGas = (s: any, gas: string, from: string, to: string) => {
    const d = E.decideGas(s, gas, from, to);
    expect(d.ok, `${gas} ${from}→${to}`).toBe(true);
    return E.applyGas(s);
  };
  const promptNow = (s: any, key: string | null) => {
    expect(E.promptKey(s)).toBe(key);
    expectText(2, key);
  };
  const placed = () => {
    const s = E.initialState();
    useTool(s, 'pot', 'table');
    return s;
  };

  it('plays the air topic first, then water and minerals, to the finish', () => {
    const s = E.initialState();
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.topicState(s, 'air')).toBe('locked');
    expect(E.selectTopic(s, 'air')).toBe(false);

    expect(useTool(s, 'pot', 'table')).toEqual({ airDone: false, wmDone: false, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'open', 'open', 'locked']);
    expect(E.nextTopic(s)).toBeNull();

    expect(E.selectTopic(s, 'air')).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'active', 'open', 'locked']);
    promptNow(s, null);

    // respiration (dark): O₂ into the leaf, then CO₂ from the leaf out
    expect(E.selectProcess(s, 'resp')).toBe(true);
    expect(E.subState(s, 'resp')).toBe('active');
    expect(E.subState(s, 'photo')).toBe('open');
    promptNow(s, 'respPrompt1');
    expect(moveGas(s, 'o2', 'env', 'leaf')).toEqual({ processDone: null, airDone: false, finished: false });
    promptNow(s, 'respPrompt2');
    expect(moveGas(s, 'co2', 'leaf', 'env')).toEqual({ processDone: 'resp', airDone: false, finished: false });
    expect(s.resp).toEqual({ step: 2, o2In: true, co2Out: true, done: true });
    expect(s.process).toBeNull();
    expect(E.subState(s, 'resp')).toBe('done');
    expect(E.selectProcess(s, 'resp')).toBe(false);
    expect(E.stepStates(s)).toEqual(['done', 'active', 'open', 'locked']);

    // photosynthesis (light): CO₂ into the leaf, then O₂ from the leaf out
    expect(E.selectProcess(s, 'photo')).toBe(true);
    promptNow(s, 'photoPrompt1');
    moveGas(s, 'co2', 'env', 'leaf');
    promptNow(s, 'photoPrompt2');
    expect(moveGas(s, 'o2', 'leaf', 'env')).toEqual({ processDone: 'photo', airDone: true, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'done', 'open', 'locked']);
    expect(E.nextTopic(s)).toBe('water');
    expect(t.md.airDone.next).toBeTruthy();

    expect(E.selectTopic(s, 'water')).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', 'locked']);
    expect(E.selectPart(s, 'water')).toBe(true);
    expect(E.subState(s, 'water')).toBe('active');
    expect(useTool(s, 'water', 'soil')).toEqual({ airDone: false, wmDone: false, finished: false });
    expect(s.part).toBeNull();
    expect(E.subState(s, 'water')).toBe('done');
    expect(E.selectPart(s, 'water')).toBe(false);
    expect(E.selectPart(s, 'minerals')).toBe(true);
    expect(useTool(s, 'minerals', 'soil')).toEqual({ airDone: false, wmDone: true, finished: true });

    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done']);
    expect(E.nextTopic(s)).toBeNull();
    expect(E.canOpenSynthesis(s)).toBe(true);
  });

  it('plays water and minerals first, then the air topic (either order)', () => {
    const s = placed();
    expect(E.canOpenSynthesis(s)).toBe(false);
    E.selectTopic(s, 'water');
    expect(E.stepStates(s)).toEqual(['done', 'open', 'active', 'locked']);
    E.selectPart(s, 'minerals');
    useTool(s, 'minerals', 'soil');
    E.selectPart(s, 'water');
    expect(useTool(s, 'water', 'soil')).toEqual({ airDone: false, wmDone: true, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'open', 'done', 'locked']);
    expect(E.nextTopic(s)).toBe('air');
    expectText(2, 'nextAir');

    E.selectTopic(s, 'air');
    expect(E.stepStates(s)).toEqual(['done', 'active', 'done', 'locked']);
    E.selectProcess(s, 'photo');
    moveGas(s, 'co2', 'env', 'leaf');
    moveGas(s, 'o2', 'leaf', 'env');
    E.selectProcess(s, 'resp');
    moveGas(s, 'o2', 'env', 'leaf');
    expect(moveGas(s, 'co2', 'leaf', 'env')).toEqual({ processDone: 'resp', airDone: true, finished: true });
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done']);
    expect(E.canOpenSynthesis(s)).toBe(true);
  });

  it('switching topics keeps what was done; a half-done process goes on where it stopped', () => {
    const s = placed();
    E.selectTopic(s, 'air');
    E.selectProcess(s, 'resp');
    moveGas(s, 'o2', 'env', 'leaf');
    expect(E.selectTopic(s, 'water')).toBe(true);
    expect(s.process).toBeNull();
    expect(E.selectProcess(s, 'resp')).toBe(false);
    expect(E.selectPart(s, 'water')).toBe(true);
    expect(E.selectTopic(s, 'air')).toBe(true);
    expect(s.part).toBeNull();
    expect(E.selectPart(s, 'water')).toBe(false);
    expect(E.selectTopic(s, 'nothing')).toBe(false);
    expect(E.selectProcess(s, 'resp')).toBe(true);
    promptNow(s, 'respPrompt2');
    expect(s.resp.o2In).toBe(true);
  });

  it('gas moves: the exact decideGas message for every wrong move', () => {
    const s = placed();
    E.selectTopic(s, 'air');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'leaf'), 'chooseProcess');

    E.selectProcess(s, 'resp');
    expectRefused(2, E.decideGas(s, 'co2', 'env', 'leaf'), 'respWrongIn');
    expectRefused(2, E.decideGas(s, 'o2', 'leaf', 'env'), 'respPrompt1');
    expectRefused(2, E.decideGas(s, 'co2', 'leaf', 'env'), 'respPrompt1');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'off'), null);
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'env'), null);
    moveGas(s, 'o2', 'env', 'leaf');
    expectRefused(2, E.decideGas(s, 'o2', 'leaf', 'env'), 'respWrongOut');
    expectRefused(2, E.decideGas(s, 'co2', 'env', 'leaf'), 'respPrompt2');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'leaf'), 'respPrompt2');
    expectRefused(2, E.decideGas(s, 'co2', 'leaf', 'leaf'), null);
    moveGas(s, 'co2', 'leaf', 'env');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'leaf'), 'chooseProcess');

    E.selectProcess(s, 'photo');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'leaf'), 'photoWrongIn');
    expectRefused(2, E.decideGas(s, 'co2', 'leaf', 'env'), 'photoPrompt1');
    moveGas(s, 'co2', 'env', 'leaf');
    expectRefused(2, E.decideGas(s, 'co2', 'leaf', 'env'), 'photoWrongOut');
    expectRefused(2, E.decideGas(s, 'o2', 'env', 'leaf'), 'photoPrompt2');
    expectRefused(2, E.decideGas(s, 'o2', 'leaf', 'off'), null);
  });

  it('tools: potOff before the pot; the can and the mineral bag only for their chosen part and on the soil', () => {
    const s = E.initialState();
    expectRefused(2, E.decideTool(s, 'pot', null), 'potOff');
    expectRefused(2, E.decideTool(s, 'pot', 'leaf'), 'potOff');
    for (const tool of ['water', 'minerals', 'magnifier', 'box']) expectRefused(2, E.decideTool(s, tool, 'soil'), 'potOff');
    expect(E.decideTool(s, 'pot', 'plant')).toEqual({ ok: true, action: 'place' });
    useTool(s, 'pot', 'table');
    expectRefused(2, E.decideTool(s, 'pot', 'table'), null);

    expectRefused(2, E.decideTool(s, 'water', 'soil'), 'waterWhen');
    expectRefused(2, E.decideTool(s, 'minerals', 'soil'), 'mineralsWhen');
    E.selectTopic(s, 'air');
    expectRefused(2, E.decideTool(s, 'water', 'soil'), 'waterWhen');
    E.selectTopic(s, 'water');
    expectRefused(2, E.decideTool(s, 'water', 'soil'), 'waterWhen');
    expectRefused(2, E.decideTool(s, 'minerals', 'soil'), 'mineralsWhen');

    E.selectPart(s, 'minerals');
    expectRefused(2, E.decideTool(s, 'water', 'soil'), 'waterWhen');
    for (const zone of ['leaf', 'stem', 'plant', 'table', null]) expectRefused(2, E.decideTool(s, 'minerals', zone), 'mineralsWrong');
    useTool(s, 'minerals', 'soil');
    expectRefused(2, E.decideTool(s, 'minerals', 'soil'), null);

    E.selectPart(s, 'water');
    for (const zone of ['leaf', 'stem', 'plant', 'table', null]) expectRefused(2, E.decideTool(s, 'water', zone), 'waterWrong');
    useTool(s, 'water', 'soil');
    expectRefused(2, E.decideTool(s, 'water', 'soil'), null);
    expect(s.wmDone).toBe(true);
    expectRefused(2, E.decideTool(s, 'spoon', 'soil'), null);
  });

  it('magnifier: leaf, stem or soil open a close-up (the plant counts as the leaf), elsewhere magOff; it changes nothing', () => {
    const s = placed();
    expect(E.decideTool(s, 'magnifier', 'plant')).toEqual({ ok: true, action: 'magnify', target: 'leaf' });
    for (const zone of ['leaf', 'stem', 'soil']) expect(E.decideTool(s, 'magnifier', zone)).toEqual({ ok: true, action: 'magnify', target: zone });
    for (const key of ['magLeaf', 'magStem', 'magSoil']) expectText(2, key);
    expectRefused(2, E.decideTool(s, 'magnifier', 'table'), 'magOff');
    expectRefused(2, E.decideTool(s, 'magnifier', null), 'magOff');
    const before = snapshot(s);
    E.applyTool(s, 'magnify');
    expect(s).toEqual(before);
  });

  it('transparent box: on the plant only, once; clicking it lifts it', () => {
    const s = placed();
    expectRefused(2, E.decideTool(s, 'box', 'table'), 'boxOff');
    expect(E.liftBox(s)).toBe(false);
    useTool(s, 'box', 'leaf');
    expect(s.box).toBe(true);
    expectText(2, 'boxOn');
    expectRefused(2, E.decideTool(s, 'box', 'plant'), null);
    // NOTE (spec mismatch): PART 2 says the box "lifts itself when a topic is chosen"; selectTopic does not touch
    // state.box, so the UI has to call liftBox when a topic is chosen.
    E.selectTopic(s, 'air');
    expect(s.box).toBe(true);
    expect(E.liftBox(s)).toBe(true);
    expect(s.box).toBe(false);
    expectText(2, 'boxLifted');
    expect(E.liftBox(s)).toBe(false);
  });
});

/* =============================================================================================================
   EXPERIMENT 3: the five needs of chicks (cage 1 = control at 37 °C, cage 2 = changed)
   ============================================================================================================= */
describe('Experiment 3 – play-through (exp3)', () => {
  const E: any = e3;
  const t: any = t3;
  const ITEMS = ['food', 'water', 'lamp', 'lid'];
  const ALL = { food: true, water: true, oxygen: true, light: true };
  const drop = (s: any, item: string, zone: string | null) => act(E.decideDrop(s, item, zone), (d) => E.apply(s, d.action));
  const ready = () => {
    const s = E.initialState();
    drop(s, 'cage1', 'bench');
    drop(s, 'cage2', 'bench');
    drop(s, 'chickA', 'cage1');
    drop(s, 'chickB', 'cage2');
    expect(s.phase).toBe('setup');
    return s;
  };
  const expectCloseTo = (got: Record<string, number>, want: Record<string, number>) => {
    expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
    for (const k of Object.keys(want)) expect(got[k], k).toBeCloseTo(want[k], 9);
  };

  it('plays from the empty table to the results', () => {
    const s = E.initialState();
    expect(s.cage2).toEqual({ food: false, water: false, oxygen: true, light: false, temperature: 37 });
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.lockedKey(s)).toBe('placeCages');

    // each cage lands in its own place wherever it is dropped on the table
    expect(drop(s, 'cage2', 'cage1')).toEqual({ ok: true, action: 'placeCage2' });
    expect(s.phase).toBe('initial');
    expect(drop(s, 'cage1', 'bench')).toEqual({ ok: true, action: 'placeCage1' });
    expect(s.phase).toBe('cagesPlaced');
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.lockedKey(s)).toBe('placeChicks');

    expect(drop(s, 'chickB', 'cage2')).toEqual({ ok: true, action: 'placeChickB' });
    expect(s.phase).toBe('cagesPlaced');
    expect(drop(s, 'chickA', 'cage1')).toEqual({ ok: true, action: 'placeChickA' });
    expect(s.phase).toBe('setup');
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'locked']);
    expect(E.lockedKey(s)).toBeNull();

    // cage 2 gets food, water and the lamp, no lid, and 33 °C
    for (const item of ['food', 'water', 'lamp']) expect(drop(s, item, 'cage2')).toEqual({ ok: true, action: item });
    for (let i = 0; i < 4; i++) expect(E.changeTemperature(s, -1)).toBe(true);
    expect(s.cage2).toEqual({ food: true, water: true, oxygen: true, light: true, temperature: 33 });

    expect(E.canStart(s)).toBe(true);
    expect(E.start(s)).toBe(true);
    expect(s.phase).toBe('running');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', 'locked']);

    const out = E.evaluate(s.cage2);
    expect(out).toMatchObject({ key: 'healthy', level: 'healthy', causes: [], score: 0, alive: true, weight: 75 });
    expect(dayNumbers(t.md.days)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(E.DAYS).toBe(7);
    const k = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => E.progressAt(d));
    expect(k[0]).toBe(0);
    for (let i = 1; i < k.length; i++) expect(k[i]).toBeGreaterThan(k[i - 1]);
    expect(k[7]).toBe(1);
    for (const d of [0, 4, 7]) expectCloseTo(E.profileAt(out, d), E.BASE);

    expect(E.finish(s)).toBe(true);
    expect(s.phase).toBe('result');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active']);
    expect(E.finish(s)).toBe(false);
  });

  it('cages and chicks: placeCages before both cages, chickWrong for the wrong cage, placeChicks before both chicks', () => {
    const s = E.initialState();
    expectRefused(3, E.decideDrop(s, 'cage1', null), 'placeCages');
    for (const item of ['chickA', 'chickB', ...ITEMS]) expectRefused(3, E.decideDrop(s, item, 'cage2'), 'placeCages');
    drop(s, 'cage1', 'bench');
    expectRefused(3, E.decideDrop(s, 'cage1', 'bench'), null);
    expectRefused(3, E.decideDrop(s, 'chickA', 'cage1'), 'placeCages');
    drop(s, 'cage2', 'bench');

    expectRefused(3, E.decideDrop(s, 'chickA', 'cage2'), 'chickWrong');
    expectRefused(3, E.decideDrop(s, 'chickA', 'bench'), 'chickWrong');
    expectRefused(3, E.decideDrop(s, 'chickB', 'cage1'), 'chickWrong');
    expectRefused(3, E.decideDrop(s, 'chickB', null), 'chickWrong');
    for (const item of ITEMS) expectRefused(3, E.decideDrop(s, item, 'cage2'), 'placeChicks');
    drop(s, 'chickA', 'cage1');
    expectRefused(3, E.decideDrop(s, 'chickA', 'cage1'), null);
    for (const item of ITEMS) expectRefused(3, E.decideDrop(s, item, 'cage2'), 'placeChicks');
    expect(s.chicks).toEqual({ A: true, B: false });
  });

  it('items: cage1Fixed for food, bowl or lamp on cage 1; lidOnly2 for the lid on cage 1; md.msg.<item> elsewhere', () => {
    const s = ready();
    const before = snapshot(s);
    for (const item of ['food', 'water', 'lamp']) expectRefused(3, E.decideDrop(s, item, 'cage1'), 'cage1Fixed');
    expectRefused(3, E.decideDrop(s, 'lid', 'cage1'), 'lidOnly2');
    for (const item of ITEMS) {
      expectRefused(3, E.decideDrop(s, item, 'bench'), item);
      expectRefused(3, E.decideDrop(s, item, null), item);
    }
    expect(s).toEqual(before);
    // each item goes into cage 2 once and cannot be taken out again
    for (const item of ITEMS) expect(drop(s, item, 'cage2').ok).toBe(true);
    for (const item of ITEMS) expectRefused(3, E.decideDrop(s, item, 'cage2'), null);
    expect(s.cage2).toEqual({ food: true, water: true, oxygen: false, light: true, temperature: 37 });
  });

  it('the lid seals cage 2 (no O₂, fogged glass) and can be lifted off again only before the start', () => {
    const s = ready();
    expect(E.canOpenLid(s)).toBe(false);
    expect(E.openLid(s)).toBe(false);
    drop(s, 'lid', 'cage2');
    expect(s.cage2.oxygen).toBe(false);
    expect(E.evaluate(s.cage2).env.mist).toBe(true);
    expect(E.canOpenLid(s)).toBe(true);
    expect(E.openLid(s)).toBe(true);
    expectText(3, 'lidOpened');
    expect(s.items.lid).toBe(false);
    expect(s.cage2.oxygen).toBe(true);
    expect(drop(s, 'lid', 'cage2').ok).toBe(true);
    E.start(s);
    expect(E.canOpenLid(s)).toBe(false);
    expect(E.openLid(s)).toBe(false);
    expect(s.cage2.oxygen).toBe(false);
  });

  it("cage 2's thermostat: ±1 °C, 0–60 °C, starts at 37 °C, locked until both chicks are in and after the start", () => {
    expect(E.DEFAULT_TEMP).toBe(37);
    expect(E.CAGE1_TEMP).toBe(37);
    const s = E.initialState();
    expect(E.changeTemperature(s, +1)).toBe(false);
    expect(E.lockedKey(s)).toBe('placeCages');
    drop(s, 'cage1', 'bench');
    drop(s, 'cage2', 'bench');
    expect(E.changeTemperature(s, +1)).toBe(false);
    expect(E.lockedKey(s)).toBe('placeChicks');
    drop(s, 'chickA', 'cage1');
    expect(E.canChangeTemperature(s)).toBe(false);
    expect(E.lockedKey(s)).toBe('placeChicks');
    drop(s, 'chickB', 'cage2');
    expect(E.canChangeTemperature(s)).toBe(true);
    expect(E.lockedKey(s)).toBeNull();
    expect(s.cage2.temperature).toBe(37);
    expect(E.changeTemperature(s, +1)).toBe(true);
    expect(s.cage2.temperature).toBe(38);
    for (let i = 0; i < 38; i++) E.changeTemperature(s, -1);
    expect(s.cage2.temperature).toBe(0);
    expect(E.changeTemperature(s, -1)).toBe(false);
    for (let i = 0; i < 60; i++) E.changeTemperature(s, +1);
    expect(s.cage2.temperature).toBe(60);
    expect(E.changeTemperature(s, +1)).toBe(false);

    // NOTE (spec mismatch): PART 2 says cage 1's buttons show md.msg.fixedTemp; the logic has no function for
    // cage 1's buttons and never returns 'fixedTemp': the UI shows that key itself (the text exists).
    expectText(3, 'fixedTemp');

    E.start(s);
    expect(E.canChangeTemperature(s)).toBe(false);
    expect(E.changeTemperature(s, -1)).toBe(false);
    expect(s.cage2.temperature).toBe(60);
    // after the start lockedKey gives no reason (null), although the controls are locked
    expect(E.lockedKey(s)).toBeNull();
  });

  it('after the start nothing can be changed: every drop is silently locked', () => {
    const s = ready();
    drop(s, 'food', 'cage2');
    expect(E.start(s)).toBe(true);
    const frozen = snapshot(s);
    for (const phase of ['running', 'result']) {
      expect(s.phase).toBe(phase);
      for (const item of ['cage1', 'cage2', 'chickA', 'chickB', ...ITEMS]) {
        for (const zone of ['bench', 'cage1', 'cage2', null]) expectRefused(3, E.decideDrop(s, item, zone), 'locked');
      }
      expect(E.start(s)).toBe(false);
      expect(E.openLid(s)).toBe(false);
      expect(E.changeTemperature(s, +1)).toBe(false);
      expect({ ...s, phase: 'running' }).toEqual(frozen);
      E.finish(s);
    }
  });

  it('kept on purpose: the same temperature table as Experiment 1, although cage 1 is kept at 37 °C', () => {
    const rows: [number, number, string, string][] = [
      [0, 27, 'cold', 'dead'],
      [28, 31, 'cool', 'abnormal'],
      [32, 35, 'ideal', 'healthy'],
      [36, 39, 'warm', 'abnormal'],
      [40, 60, 'hot', 'dead']
    ];
    for (const [lo, hi, band, level] of rows) {
      for (let c = lo; c <= hi; c++) {
        const r = E.evaluate({ ...ALL, temperature: c });
        expect(r.band, `${c} °C`).toBe(band);
        expect(r.level, `${c} °C`).toBe(level);
        expect(r.alive).toBe(level !== 'dead');
        expect(r.weight).toBe(E.WEIGHT_AFTER[level]);
      }
      expect(t.md.temp[band].range).toBe(bands.rangeLabel(band));
    }
    // 37 °C (cage 1, and cage 2 at the start) is "alive but not normal" …
    expect(E.evaluate({ ...ALL, temperature: E.CAGE1_TEMP })).toMatchObject({ band: 'warm', level: 'abnormal', weight: 72 });
    // … yet cage 1 is always shown healthy: healthyOutcome() is evaluated at 33 °C, 65 g → 75 g
    expect(E.healthyOutcome()).toMatchObject({ level: 'healthy', alive: true, weight: 75, temperature: 33 });
    expect(E.START_WEIGHT).toBe(65);
    expect(t.md.compare.temp1).toBe(`${E.CAGE1_TEMP}°C`);
    // hot or cold air around cage 2
    const tempOf = (c: number) => E.evaluate({ ...ALL, temperature: c }).env.temp;
    expect(tempOf(20)).toEqual({ kind: 'cold', amount: 1 });
    expect(tempOf(30)).toEqual({ kind: 'cold', amount: 0.35 });
    expect(tempOf(33)).toEqual({ kind: null, amount: 0 });
    expect(tempOf(37)).toEqual({ kind: 'hot', amount: 0.4 });
    expect(tempOf(45)).toEqual({ kind: 'hot', amount: 1 });
  });

  it('kept on purpose: LEVEL_OF scores light 1, food 2, water and O₂ 3, too cold or too hot 5, and they add up', () => {
    const scoreOf = (c: string) => E.SCORE[E.LEVEL_OF[c]];
    expect(Object.fromEntries(Object.keys(E.LEVEL_OF).map((c) => [c, scoreOf(c)]))).toEqual({
      light: 1, food: 2, water: 3, oxygen: 3, cool: 1, warm: 1, cold: 5, hot: 5
    });
    const C33 = { ...ALL, temperature: 33 };
    const singles: [string, string, number | null][] = [
      ['light', 'abnormal', 72],
      ['food', 'weak', 68],
      ['water', 'dying', 62],
      ['oxygen', 'dying', 62]
    ];
    for (const [f, level, weight] of singles) {
      const r = E.evaluate({ ...C33, [f]: false });
      expect(r).toMatchObject({ causes: [f], missing: [f], key: f, level, weight, alive: true });
      expect(t.md.obs[f]).toBeTruthy();
    }
    // 5 or more = does not survive, 3 or more = very weak, 2 = weak, 1 = not normal
    const combos: [any, number, string][] = [
      [{ light: false, temperature: 37 }, 2, 'weak'],
      [{ food: false, light: false }, 3, 'dying'],
      [{ food: false, light: false, temperature: 37 }, 4, 'dying'],
      [{ food: false, water: false }, 5, 'dead'],
      [{ water: false, oxygen: false }, 6, 'dead']
    ];
    for (const [change, score, level] of combos) {
      const r = E.evaluate({ ...C33, ...change });
      expect(r, JSON.stringify(change)).toMatchObject({ key: 'combo', score, level, weight: E.WEIGHT_AFTER[level] });
    }
    // cage 2 as it starts (nothing added, 37 °C): every cause is listed and the chick does not survive
    const start = E.evaluate(E.initialState().cage2);
    expect(start).toMatchObject({ causes: ['food', 'water', 'light', 'warm'], missing: ['food', 'water', 'light'], score: 7 });
    expect(start).toMatchObject({ key: 'combo', level: 'dead', alive: false, weight: null });
    expect(t.md.combo.dead).toBeTruthy();
  });

  it('day by day: the chick changes gradually and lies down only at the very end; the surroundings follow envAt', () => {
    const dead = E.evaluate({ ...ALL, oxygen: false, light: false, temperature: 20 });
    expect(dead).toMatchObject({ causes: ['oxygen', 'light', 'cold'], level: 'dead', alive: false });
    expect(dead.profile.lie).toBe(1);
    expectCloseTo(E.profileAt(dead, 0), E.BASE);
    for (const d of [0, 1, 2, 3, 4, 5]) expect(E.profileAt(dead, d).lie, `day ${d}`).toBe(0);
    expect(E.profileAt(dead, 6).lie).toBeGreaterThan(0);
    expect(E.profileAt(dead, 6).lie).toBeLessThan(1);
    expectCloseTo(E.profileAt(dead, 7), dead.profile);
    const activity = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => E.profileAt(dead, d).activity);
    for (let i = 1; i < activity.length; i++) expect(activity[i]).toBeLessThan(activity[i - 1]);

    const first = E.envAt(dead, 0);
    expect(first.tempKind).toBe('cold');
    expect(first.mist).toBeCloseTo(0.3, 9);
    expect(first.night).toBe(0);
    expect(first.temp).toBe(0);
    const end = E.envAt(dead, 7);
    expect(end.tempKind).toBe('cold');
    expect(end.mist).toBeCloseTo(1, 9);
    expect(end.night).toBe(1);
    expect(end.temp).toBe(1);
  });
});

/* =============================================================================================================
   EXPERIMENT 4: the white lab rat (air topic and water-food-waste topic, either order)
   ============================================================================================================= */
describe('Experiment 4 – play-through (exp4)', () => {
  const E: any = e4;
  const t: any = t4;
  const MARKS = ['o2', 'co2', 'food', 'water', 'waste', 'urine'];
  /** a tray drop that must be accepted; returns what applyTool reports */
  const useTool = (s: any, tool: string, zone: string | null) => {
    const d = E.decideTool(s, tool, zone);
    expect(d.ok, `${tool} on ${zone}`).toBe(true);
    return E.applyTool(s, d.action);
  };
  /** a gas move that must be accepted; returns what applyGas reports */
  const moveGas = (s: any, gas: string, from: string, to: string) => {
    const d = E.decideGas(s, gas, from, to);
    expect(d.ok, `${gas} ${from}→${to}`).toBe(true);
    return E.applyGas(s);
  };
  const promptsNow = (s: any, keys: string[]) => {
    expect(E.promptKeys(s)).toEqual(keys);
    keys.forEach((k) => expectText(4, k));
  };
  const placed = () => {
    const s = E.initialState();
    useTool(s, 'mouse', 'table');
    return s;
  };

  it('plays the air topic first, then food, water, waste and urine, to the finish', () => {
    const s = E.initialState();
    expect(E.stepStates(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    expect(E.stepStates(s)).toHaveLength(t.md.steps.length);
    expect(E.topicState(s, 'air')).toBe('locked');
    expect(E.topicState(s, 'wfw')).toBe('locked');
    promptsNow(s, []);

    expect(useTool(s, 'mouse', 'table')).toEqual({ finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'open', 'locked', 'open']);
    expect(E.topicState(s, 'air')).toBe('open');
    expect(E.topicState(s, 'wfw')).toBe('open');
    expect(E.nextTopic(s)).toBeNull();

    // TRAO ĐỔI KHÍ: O₂ into the body, then CO₂ from the lungs out
    expect(E.selectTopic(s, 'air')).toBe(true);
    expect(E.topicState(s, 'air')).toBe('active');
    expect(E.currentGasMove(s)).toEqual({ gas: 'o2', from: 'env', to: 'body' });
    promptsNow(s, ['o2Task']);
    expect(moveGas(s, 'o2', 'env', 'body')).toEqual({ airDone: false, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'open']);
    expect(E.currentGasMove(s)).toEqual({ gas: 'co2', from: 'lungs', to: 'env' });
    promptsNow(s, ['co2Ask', 'co2Task']);
    expect(moveGas(s, 'co2', 'lungs', 'env')).toEqual({ airDone: true, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'active']);
    expect(E.topicState(s, 'air')).toBe('done');
    expect(E.currentGasMove(s)).toBeNull();
    promptsNow(s, []);
    expect(E.nextTopic(s)).toBe('wfw');
    expectText(4, 'nextWfw');

    // TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI: food, then water
    expect(E.selectTopic(s, 'wfw')).toBe(true);
    expect(E.wfwStep(s)).toBe('food');
    promptsNow(s, ['foodTask']);
    expect(useTool(s, 'food', 'near')).toEqual({ finished: false });
    expect(E.wfwStep(s)).toBe('water');
    promptsNow(s, ['waterTask']);
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'active']);
    useTool(s, 'water', 'mouse');
    expect(E.wfwStep(s)).toBe('digest');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', 'active']);
    promptsNow(s, []);

    // "MỘT KHOẢNG THỜI GIAN SAU..." has played: the UI calls markDigested
    expect(E.markDigested(s)).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active']);
    expect(E.wfwStep(s)).toBe('waste');
    // waste and urine come out by themselves, so md.prompt.wasteTask / urineTask are never asked for
    promptsNow(s, []);
    // after the 3rd and the 4th line of app.bodyFlows the UI lets the waste, then the urine out
    expect(E.applyExcrete(s, 'waste')).toEqual({ wfwDone: false, finished: false });
    expect(E.wfwStep(s)).toBe('urine');
    promptsNow(s, []);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active']);
    expect(E.applyExcrete(s, 'urine')).toEqual({ wfwDone: true, finished: true });

    expect(s.finished).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done']);
    expect(E.topicState(s, 'wfw')).toBe('done');
    expect(E.wfwStep(s)).toBeNull();
    expect(E.nextTopic(s)).toBeNull();
    promptsNow(s, []);
    expect(MARKS.map((k) => E.subState(s, k))).toEqual(Array(6).fill('done'));
  });

  it('plays food and water first, then the air topic (either order)', () => {
    const s = placed();
    E.selectTopic(s, 'wfw');
    expect(E.topicState(s, 'wfw')).toBe('active');
    expect(E.topicState(s, 'air')).toBe('open');
    useTool(s, 'food', 'mouse');
    useTool(s, 'water', 'near');
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'open']);
    expect(E.markDigested(s)).toBe(true);
    // NOTE (spec mismatch): PART 2 says SỬ DỤNG is done after "MỘT KHOẢNG THỜI GIAN SAU..."; the logic keeps it
    // locked until LẤY VÀO is done (O₂ in as well), so in this order it stays locked until the O₂ move.
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'active']);
    expect(E.applyExcrete(s, 'waste')).toEqual({ wfwDone: false, finished: false });
    expect(E.applyExcrete(s, 'urine')).toEqual({ wfwDone: true, finished: false });
    expect(E.stepStates(s)).toEqual(['done', 'active', 'locked', 'active']);
    expect(E.topicState(s, 'wfw')).toBe('done');
    expect(E.nextTopic(s)).toBe('air');
    expectText(4, 'nextAir');

    E.selectTopic(s, 'air');
    moveGas(s, 'o2', 'env', 'body');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active']);
    expect(moveGas(s, 'co2', 'lungs', 'env')).toEqual({ airDone: true, finished: true });
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done']);
    expect(E.nextTopic(s)).toBeNull();
  });

  it('switching topics keeps what was done; each topic goes on where it stopped', () => {
    const s = placed();
    E.selectTopic(s, 'air');
    moveGas(s, 'o2', 'env', 'body');
    E.selectTopic(s, 'wfw');
    expect(E.currentGasMove(s)).toBeNull();
    expect(E.topicState(s, 'air')).toBe('open');
    useTool(s, 'food', 'near');
    E.selectTopic(s, 'air');
    expect(E.wfwStep(s)).toBeNull();
    expect(E.currentGasMove(s)).toEqual({ gas: 'co2', from: 'lungs', to: 'env' });
    promptsNow(s, ['co2Ask', 'co2Task']);
    E.selectTopic(s, 'wfw');
    expect(E.wfwStep(s)).toBe('water');
    expect(E.selectTopic(s, 'nothing')).toBe(false);
    expect(s.topic).toBe('wfw');
  });

  it('the rat first: mouseOff off the table; mouseFirst for the food tray, the bowl and the magnifier; topics locked', () => {
    const s = E.initialState();
    expectRefused(4, E.decideTool(s, 'mouse', null), 'mouseOff');
    for (const tool of ['food', 'water', 'magnifier']) {
      for (const zone of ['near', 'mouse', 'table']) expectRefused(4, E.decideTool(s, tool, zone), 'mouseFirst');
    }
    expect(E.selectTopic(s, 'air')).toBe(false);
    expect(E.selectTopic(s, 'wfw')).toBe(false);
    expect(s.topic).toBeNull();
    for (const zone of ['table', 'near', 'mouse']) expect(E.decideTool(s, 'mouse', zone)).toEqual({ ok: true, action: 'place' });
    useTool(s, 'mouse', 'table');
    expectRefused(4, E.decideTool(s, 'mouse', 'table'), null);
    expectRefused(4, E.decideTool(s, 'cheese', 'near'), null);
  });

  it('food and water: chooseWfw before the topic, foodTask for water first, foodOff / waterOff too far, then ignored', () => {
    const s = placed();
    expectRefused(4, E.decideTool(s, 'food', 'near'), 'chooseWfw');
    E.selectTopic(s, 'air');
    expectRefused(4, E.decideTool(s, 'water', 'near'), 'chooseWfw');
    E.selectTopic(s, 'wfw');
    expectRefused(4, E.decideTool(s, 'water', 'near'), 'foodTask');
    expectRefused(4, E.decideTool(s, 'water', 'table'), 'foodTask');
    expectRefused(4, E.decideTool(s, 'food', 'table'), 'foodOff');
    expectRefused(4, E.decideTool(s, 'food', null), 'foodOff');
    expect(E.decideTool(s, 'food', 'mouse')).toEqual({ ok: true, action: 'food' });
    useTool(s, 'food', 'near');
    expectRefused(4, E.decideTool(s, 'food', 'near'), null);
    expectRefused(4, E.decideTool(s, 'water', 'table'), 'waterOff');
    expectRefused(4, E.decideTool(s, 'water', null), 'waterOff');
    useTool(s, 'water', 'mouse');
    expectRefused(4, E.decideTool(s, 'water', 'near'), null);
    // while the rat walks, eats or drinks the UI itself sends every drop back with app.busy
    expectText(4, 'busy');
  });

  it('magnifier: on the rat, next to it or on the table it opens a close-up; elsewhere magOff; it changes nothing', () => {
    const s = placed();
    for (const zone of ['mouse', 'near', 'table']) {
      expect(E.decideTool(s, 'magnifier', zone)).toEqual({ ok: true, action: 'magnify', target: zone });
    }
    expectRefused(4, E.decideTool(s, 'magnifier', null), 'magOff');
    const before = snapshot(s);
    expect(E.applyTool(s, 'magnify')).toEqual({ finished: false });
    expect(s).toEqual(before);
  });

  it('gas moves: the exact decideGas message for every wrong move', () => {
    const s = placed();
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'body'), null);
    E.selectTopic(s, 'wfw');
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'body'), null);
    E.selectTopic(s, 'air');
    // the O₂ step: O₂ pulled the wrong way → o2Wrong; CO₂ moved at the O₂ step → o2Task
    expectRefused(4, E.decideGas(s, 'o2', 'lungs', 'env'), 'o2Wrong');
    expectRefused(4, E.decideGas(s, 'co2', 'env', 'body'), 'o2Task');
    expectRefused(4, E.decideGas(s, 'co2', 'lungs', 'env'), 'o2Task');
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'off'), null);
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'env'), null);
    moveGas(s, 'o2', 'env', 'body');
    // the CO₂ step: CO₂ pushed into the body → co2Wrong; anything else → co2Task
    expectRefused(4, E.decideGas(s, 'co2', 'env', 'body'), 'co2Wrong');
    expectRefused(4, E.decideGas(s, 'co2', 'lungs', 'body'), 'co2Wrong');
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'body'), 'co2Task');
    expectRefused(4, E.decideGas(s, 'o2', 'lungs', 'env'), 'co2Task');
    expectRefused(4, E.decideGas(s, 'co2', 'lungs', 'off'), null);
    expectRefused(4, E.decideGas(s, 'co2', 'env', 'env'), null);
    moveGas(s, 'co2', 'lungs', 'env');
    expectRefused(4, E.decideGas(s, 'o2', 'env', 'body'), null);
    expect(E.applyGas(s)).toEqual({ airDone: false, finished: false });
  });

  it('digestion and excretion: markDigested once after food and water; decideExcrete keeps the order and refuses "in"', () => {
    const s = placed();
    expect(E.markDigested(s)).toBe(false);
    E.selectTopic(s, 'wfw');
    expectRefused(4, E.decideExcrete(s, 'waste', 'out'), null);
    useTool(s, 'food', 'near');
    expect(E.markDigested(s)).toBe(false);
    useTool(s, 'water', 'near');
    expectRefused(4, E.decideExcrete(s, 'waste', 'out'), null);
    expect(E.markDigested(s)).toBe(true);
    expect(E.markDigested(s)).toBe(false);
    // decideExcrete stays in the logic although students no longer drag the waste (PART 2, step 5)
    expectRefused(4, E.decideExcrete(s, 'urine', 'out'), null);
    expectRefused(4, E.decideExcrete(s, 'waste', 'in'), 'wasteWrong');
    expectRefused(4, E.decideExcrete(s, 'waste', null), null);
    expect(E.decideExcrete(s, 'waste', 'out')).toEqual({ ok: true, action: 'waste' });
    E.applyExcrete(s, 'waste');
    expectRefused(4, E.decideExcrete(s, 'waste', 'out'), null);
    expectRefused(4, E.decideExcrete(s, 'urine', 'in'), 'urineWrong');
    expect(E.decideExcrete(s, 'urine', 'out')).toEqual({ ok: true, action: 'urine' });
    E.selectTopic(s, 'air');
    expectRefused(4, E.decideExcrete(s, 'urine', 'out'), null);

    // applyExcrete itself checks nothing: the UI may call it only at the right line of the body flows
    const early = placed();
    expect(E.applyExcrete(early, 'urine')).toEqual({ wfwDone: true, finished: false });
  });

  it('the small marks and the side panel: o2/co2 in the air topic, food → water → waste → urine in the other', () => {
    const s = placed();
    const marks = () => MARKS.map((k) => E.subState(s, k));
    expect(marks()).toEqual(Array(6).fill('locked'));
    E.selectTopic(s, 'wfw');
    expect(marks()).toEqual(['locked', 'locked', 'active', 'locked', 'locked', 'locked']);
    useTool(s, 'food', 'near');
    expect(marks()).toEqual(['locked', 'locked', 'done', 'active', 'locked', 'locked']);
    useTool(s, 'water', 'near');
    expect(marks()).toEqual(['locked', 'locked', 'done', 'done', 'locked', 'locked']);
    E.markDigested(s);
    expect(marks()).toEqual(['locked', 'locked', 'done', 'done', 'active', 'locked']);
    E.applyExcrete(s, 'waste');
    expect(marks()).toEqual(['locked', 'locked', 'done', 'done', 'done', 'active']);
    E.applyExcrete(s, 'urine');
    E.selectTopic(s, 'air');
    expect(marks()).toEqual(['active', 'locked', 'done', 'done', 'done', 'done']);
    moveGas(s, 'o2', 'env', 'body');
    expect(marks()).toEqual(['done', 'active', 'done', 'done', 'done', 'done']);

    expectText(4, 'bodyTitle');
    expect(t.app.bodyFlows).toHaveLength(4);
    for (const line of t.app.bodyFlows) expect(line.trim().length).toBeGreaterThan(0);
  });
});

/* =============================================================================================================
   EXPERIMENT 5: the tomato flower, pollination, fertilization, fruit and seeds (strictly in order)
   ============================================================================================================= */
describe('Experiment 5 – play-through (exp5)', () => {
  const E: any = e5;
  const t: any = t5;
  const FLOWER_ZONES = ['flower', 'anther', 'stigma', 'style', 'ovary', 'petal'];
  /** a tray drop that must be accepted; returns the decision */
  const useTool = (s: any, tool: string, zone: string | null) => {
    const d = E.decideTool(s, tool, zone);
    expect(d.ok, `${tool} on ${zone}`).toBe(true);
    E.applyTool(s, d.action);
    return d;
  };
  const promptNow = (s: any, key: string | null) => {
    expect(E.promptKey(s)).toBe(key);
    expectText(5, key);
  };
  const observeAll = (s: any) => {
    for (const part of E.OBS) act(E.decideObserve(s, part), () => E.applyObserve(s, part));
  };
  const placedFlower = () => {
    const s = E.initialState();
    useTool(s, 'flower', 'bench');
    return s;
  };
  const cutFlower = () => {
    const s = placedFlower();
    useTool(s, 'lens', 'flower');
    E.openStructure(s);
    return s;
  };
  const pollinatedFlower = () => {
    const s = cutFlower();
    observeAll(s);
    E.startPollination(s);
    useTool(s, 'stick', 'anther');
    useTool(s, 'stick', 'stigma');
    return s;
  };
  const fertilizedFlower = () => {
    const s = pollinatedFlower();
    act(E.decideGerminate(s, 'pollen'), () => E.applyGerminate(s));
    act(E.decideTubeRelease(s, 1, false), () => E.applyTube(s, 1));
    act(E.decideOvule(s, true), () => E.applyOvule(s));
    act(E.decideMale(s, true), () => E.applyMale(s));
    return s;
  };

  it('plays from the empty bench to the ripe tomato cut in half', () => {
    const s = E.initialState();
    const seen: string[][] = [];
    const bar = () => {
      const st = E.stepStates(s);
      seen.push(st);
      return st;
    };
    expect(bar()).toEqual(Array(6).fill('locked'));
    expect(E.stepStates(s)).toHaveLength(t.md.steps.length);
    promptNow(s, null);

    // 1–4: place the flower, put the magnifier on it, open the structure, look at the eight parts
    expect(useTool(s, 'flower', 'bench')).toEqual({ ok: true, action: 'place' });
    expect(bar()).toEqual(['active', 'locked', 'locked', 'locked', 'locked', 'locked']);
    promptNow(s, null);
    expect(E.canOpenStructure(s)).toBe(false);
    useTool(s, 'lens', 'flower');
    expect(E.canOpenStructure(s)).toBe(true);
    expect(E.openStructure(s)).toBe(true);
    for (const part of E.OBS) {
      expect(E.nextObs(s)).toBe(part);
      const d = E.decideObserve(s, part);
      expect(d).toEqual({ ok: true, part });
      expect(E.applyObserve(s, part)).toEqual({ first: true, unlocked: part === 'ovule' });
      if (part !== 'ovule') expect(bar()[0]).toBe('active');
    }
    expect(E.nextObs(s)).toBeNull();
    expect(bar()).toEqual(['done', 'open', 'locked', 'locked', 'locked', 'locked']);

    // 5–6: "THỰC HIỆN THỤ PHẤN", pollen from the anthers to the stigma
    expect(E.startPollination(s)).toBe(true);
    expect(bar()).toEqual(['done', 'active', 'locked', 'locked', 'locked', 'locked']);
    promptNow(s, 'toAnther');
    expect(useTool(s, 'stick', 'anther').action).toBe('collect');
    promptNow(s, 'toStigma');
    expect(useTool(s, 'stick', 'stigma').action).toBe('pollinate');
    expect(bar()).toEqual(['done', 'done', 'active', 'locked', 'locked', 'locked']);

    // 7: the pollen tube grows down to an ovule and the male cell goes in
    promptNow(s, 'clickPollen');
    act(E.decideGerminate(s, 'pollen'), () => E.applyGerminate(s));
    promptNow(s, 'tubeTask');
    expect(E.decideTubeRelease(s, 0.5, false)).toEqual({ ok: true, reached: false });
    expect(E.applyTube(s, 0.5)).toEqual({ atOvary: false });
    promptNow(s, 'tubeTask');
    expect(E.decideTubeRelease(s, 1, false)).toEqual({ ok: true, reached: true });
    expect(E.applyTube(s, 1)).toEqual({ atOvary: true });
    promptNow(s, 'ovuleTask');
    act(E.decideOvule(s, true), () => E.applyOvule(s));
    promptNow(s, 'maleTask');
    expect(E.decideMale(s, true)).toEqual({ ok: true });
    expect(E.applyMale(s)).toEqual({ fertilized: true });
    promptNow(s, null);
    // Quả and Hạt are both 'open' (not locked) as soon as fertilization is done
    expect(bar()).toEqual(['done', 'done', 'done', 'open', 'open', 'locked']);

    // 8–10: the fast forward stops at Ngày 7, 14 and 30
    expect(E.startLapse(s)).toBe(true);
    expect(bar()).toEqual(['done', 'done', 'done', 'active', 'open', 'locked']);
    expect(E.arrive(s)).toEqual({ day: 7 });
    expect(s.fruitFormed).toBe(true);
    expect(bar()).toEqual(['done', 'done', 'done', 'done', 'active', 'locked']);
    expect(E.continueLapse(s)).toEqual({ to: 14 });
    expect(E.arrive(s)).toEqual({ day: 14 });
    const seeds = E.decideFruitClick(s);
    expect(seeds).toEqual({ ok: true, action: 'seeds' });
    expect(E.applyFruitClick(s, seeds.action)).toEqual({ finished: false });
    expect(bar()).toEqual(['done', 'done', 'done', 'done', 'done', 'locked']);
    expect(E.continueLapse(s)).toEqual({ to: 30 });
    expect(E.arrive(s)).toEqual({ day: 30 });
    expect(s.ripe).toBe(true);
    const cut = E.decideFruitClick(s);
    expect(cut).toEqual({ ok: true, action: 'cut' });
    expect(E.applyFruitClick(s, cut.action)).toEqual({ finished: true });

    expect(s).toMatchObject({ lapse: 'done', fruitCut: true, finished: true });
    expect(bar()).toEqual(['done', 'done', 'done', 'done', 'done', 'locked']);
    promptNow(s, null);
    // "Cây con" always stays locked: the specification has no action there
    for (const st of seen) expect(st[5]).toBe('locked');
  });

  it('before the flower: app.flowerOff off the bench; md.msg.placeFirst for the magnifier and the stick', () => {
    const s = E.initialState();
    expectRefused(5, E.decideTool(s, 'flower', null), 'flowerOff');
    for (const zone of ['bench', ...FLOWER_ZONES]) expect(E.decideTool(s, 'flower', zone)).toEqual({ ok: true, action: 'place' });
    expectRefused(5, E.decideTool(s, 'lens', 'flower'), 'placeFirst');
    expectRefused(5, E.decideTool(s, 'stick', 'anther'), 'placeFirst');
    useTool(s, 'flower', 'petal');
    expectRefused(5, E.decideTool(s, 'flower', 'bench'), null);
    expectRefused(5, E.decideTool(s, 'pencil', 'flower'), null);
  });

  it('magnifier: only on the flower (app.lensOff elsewhere); "QUAN SÁT CẤU TẠO HOA" needs it and opens once', () => {
    const s = placedFlower();
    expectRefused(5, E.decideTool(s, 'lens', 'bench'), 'lensOff');
    expectRefused(5, E.decideTool(s, 'lens', null), 'lensOff');
    for (const zone of FLOWER_ZONES) expect(E.decideTool(s, 'lens', zone)).toEqual({ ok: true, action: 'lens' });
    expect(E.canOpenStructure(s)).toBe(false);
    expect(E.openStructure(s)).toBe(false);
    useTool(s, 'lens', 'ovary');
    expect(E.canOpenStructure(s)).toBe(true);
    expect(E.openStructure(s)).toBe(true);
    expect(E.canOpenStructure(s)).toBe(false);
    expect(E.openStructure(s)).toBe(false);
    expect(s.cut).toBe(true);
  });

  it('the eight parts in order (nhị … noãn); app.obsOrder names the part that comes first; a seen part can be clicked again', () => {
    expect(E.OBS).toEqual(['stamen', 'filament', 'anther', 'pistil', 'stigma', 'style', 'ovary', 'ovule']);
    for (const part of E.OBS) expect(t.md.parts[part]).toBeTruthy();

    const s = placedFlower();
    expectRefused(5, E.decideObserve(s, 'stamen'), null);
    useTool(s, 'lens', 'flower');
    E.openStructure(s);
    expectRefused(5, E.decideObserve(s, 'petal'), null);
    const skip = E.decideObserve(s, 'anther');
    expectRefused(5, skip, 'obsOrder');
    expect(skip.want).toBe('stamen');
    expect(resolveMsg(5, t, skip.msg, { part: t.md.parts[skip.want] })).toBe('Hãy quan sát NHỊ trước nhé.');

    E.OBS.forEach((part: string, i: number) => {
      if (i > 0) expect(E.decideObserve(s, E.OBS[0])).toEqual({ ok: true, again: true, part: E.OBS[0] });
      if (i < E.OBS.length - 1) {
        const ahead = E.decideObserve(s, E.OBS[i + 1]);
        expectRefused(5, ahead, 'obsOrder');
        expect(ahead.want).toBe(part);
      }
      act(E.decideObserve(s, part), () => E.applyObserve(s, part));
    });
    expect(s.obsDone).toBe(true);
    expect(E.applyObserve(s, 'stamen')).toEqual({ first: false, unlocked: false });
  });

  it('pollination: stickLocked before the button; collectWrong, pollenWrong (grains fall over a petal), stickDone', () => {
    const s = cutFlower();
    expect(E.canStartPollination(s)).toBe(false);
    expect(E.startPollination(s)).toBe(false);
    expectRefused(5, E.decideTool(s, 'stick', 'anther'), 'stickLocked');
    observeAll(s);
    expectRefused(5, E.decideTool(s, 'stick', 'anther'), 'stickLocked');
    expect(E.canStartPollination(s)).toBe(true);
    expect(E.startPollination(s)).toBe(true);
    expect(E.startPollination(s)).toBe(false);

    for (const zone of ['stigma', 'style', 'ovary', 'petal', 'flower', 'bench', null]) {
      expectRefused(5, E.decideTool(s, 'stick', zone), 'collectWrong');
    }
    useTool(s, 'stick', 'anther');
    expect(s.hasPollen).toBe(true);
    expectText(5, 'loaded');
    expectRefused(5, E.decideTool(s, 'stick', 'anther'), null);
    for (const zone of ['style', 'ovary', 'flower', 'bench', null]) {
      const d = E.decideTool(s, 'stick', zone);
      expectRefused(5, d, 'pollenWrong');
      expect(d.fall).toBe(false);
    }
    const petal = E.decideTool(s, 'stick', 'petal');
    expectRefused(5, petal, 'pollenWrong');
    expect(petal.fall).toBe(true);
    expect(s.hasPollen).toBe(true);

    useTool(s, 'stick', 'stigma');
    expect(s).toMatchObject({ pollinated: true, hasPollen: false });
    expectRefused(5, E.decideTool(s, 'stick', 'anther'), 'stickDone');
    expectRefused(5, E.decideTool(s, 'stick', 'stigma'), 'stickDone');
  });

  it('fertilization: clickPollen, tubeWrong keeps the last good length, ovuleWrong, maleWrong; each step once', () => {
    const s = pollinatedFlower();
    expectRefused(5, E.decideTubeRelease(s, 1, false), null);
    expectRefused(5, E.decideOvule(s, true), null);
    expectRefused(5, E.decideMale(s, true), null);
    expectRefused(5, E.decideGerminate(s, 'stigma'), 'clickPollen');
    expectRefused(5, E.decideGerminate(s, null), 'clickPollen');
    act(E.decideGerminate(s, 'pollen'), () => E.applyGerminate(s));
    expectRefused(5, E.decideGerminate(s, 'pollen'), null);

    E.applyTube(s, 0.4);
    expectRefused(5, E.decideTubeRelease(s, 0.8, true), 'tubeWrong');
    expect(s.tube).toBe(0.4);
    E.applyTube(s, 0.2);
    expect(s.tube).toBe(0.4);
    expectRefused(5, E.decideOvule(s, true), null);
    expect(E.decideTubeRelease(s, 0.97, false)).toEqual({ ok: true, reached: true });
    expect(E.applyTube(s, 0.97)).toEqual({ atOvary: true });
    expect(s.tube).toBe(1);
    expectRefused(5, E.decideTubeRelease(s, 1, false), null);

    expectRefused(5, E.decideMale(s, true), null);
    expectRefused(5, E.decideOvule(s, false), 'ovuleWrong');
    act(E.decideOvule(s, true), () => E.applyOvule(s));
    expectRefused(5, E.decideOvule(s, true), null);
    expectRefused(5, E.decideMale(s, false), 'maleWrong');
    expect(E.canStartLapse(s)).toBe(false);
    act(E.decideMale(s, true), () => E.applyMale(s));
    expectRefused(5, E.decideMale(s, true), null);
    expect(s.fertilized).toBe(true);
    expect(E.canStartLapse(s)).toBe(true);
  });

  it('fast forward: the time bar (md.days) moves on; the fruit can be clicked only at Ngày 14 and Ngày 30', () => {
    expect(dayNumbers(t.md.days)).toEqual(E.DAYS);
    const s = fertilizedFlower();
    const days = () => E.dayStates(s);
    expect(days()).toEqual(Array(6).fill('todo'));
    expect(E.arrive(s)).toBeNull();
    expect(E.canContinue(s)).toBe(false);
    expect(E.continueLapse(s)).toBeNull();
    expectRefused(5, E.decideFruitClick(s), null);

    expect(E.startLapse(s)).toBe(true);
    expect(E.startLapse(s)).toBe(false);
    expect(days()).toEqual(['active', 'todo', 'todo', 'todo', 'todo', 'todo']);
    expect(E.canContinue(s)).toBe(false);
    expectRefused(5, E.decideFruitClick(s), null);
    E.arrive(s);
    expect(days()).toEqual(['done', 'done', 'active', 'todo', 'todo', 'todo']);
    expectRefused(5, E.decideFruitClick(s), null);
    expect(E.arrive(s)).toBeNull();
    expect(E.canContinue(s)).toBe(true);
    E.continueLapse(s);
    expect(E.continueLapse(s)).toBeNull();
    E.arrive(s);
    expect(days()).toEqual(['done', 'done', 'done', 'active', 'todo', 'todo']);
    expect(E.canContinue(s)).toBe(false);
    E.applyFruitClick(s, E.decideFruitClick(s).action);
    expect(s.seedsFormed).toBe(true);
    expectRefused(5, E.decideFruitClick(s), null);
    expect(E.canContinue(s)).toBe(true);
    E.continueLapse(s);
    E.arrive(s);
    // Ngày 21 is only passed through on the way to Ngày 30
    expect(days()).toEqual(['done', 'done', 'done', 'done', 'done', 'active']);
    E.applyFruitClick(s, E.decideFruitClick(s).action);
    expect(s.finished).toBe(true);
    expectRefused(5, E.decideFruitClick(s), null);
    expect(E.arrive(s)).toBeNull();
    expect(E.canContinue(s)).toBe(false);
  });
});

/* =============================================================================================================
   EXPERIMENT 6: new plants from a seed, a root, a stem and a leaf (1 to 4 pots)
   ============================================================================================================= */
describe('Experiment 6 – play-through (exp6)', () => {
  const E: any = e6;
  const t: any = t6;
  const L = 'locked';
  const promptNow = (s: any, key: string | null) => {
    expect(E.promptKey(s)).toBe(key);
    expectText(6, key);
  };
  const pot = (s: any, i: number) => act(E.decidePot(s, i, i), (d) => E.applyPot(s, d.pot));
  const sample = (s: any, i: number) => act(E.decideSample(s, i, i), (d) => E.applySample(s, d.sample));
  const water = (s: any, i: number) => act(E.decideWater(s, i), (d) => E.applyWater(s, d.pot));
  const readyPots = (...idx: number[]) => {
    const s = E.initialState();
    for (const i of idx) {
      pot(s, i);
      sample(s, i);
      water(s, i);
    }
    return s;
  };
  const atDay14 = (...idx: number[]) => {
    const s = readyPots(...idx);
    E.start(s);
    E.arrive(s, 14);
    return s;
  };

  it('plays all four pots from the empty table to the grown plants', () => {
    const s = E.initialState();
    expect(E.stepStates(s)).toEqual(['active', L, L, L, L, L, L, L]);
    expect(E.stepStates(s)).toHaveLength(t.md.steps.length);
    expect(E.dayStates(s)).toEqual(Array(5).fill('todo'));
    expect(E.canStart(s)).toBe(false);
    promptNow(s, 'potsTask');

    for (let i = 0; i < 4; i++) {
      expect(E.decidePot(s, i, i)).toEqual({ ok: true, action: 'pot', pot: i });
      expect(E.applyPot(s, i)).toEqual({ all: i === 3 });
    }
    expect(E.stepStates(s)).toEqual(['done', 'active', L, L, L, L, L, L]);
    promptNow(s, 'sampleTask');

    for (let i = 0; i < 4; i++) {
      expect(E.decideSample(s, i, i)).toEqual({ ok: true, action: 'sample', sample: i });
      const r = E.applySample(s, i);
      expect(r).toEqual({ all: i === 3, msg: `right${i}` });
      expectText(6, r.msg);
    }
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', L, L, L, L, L]);
    promptNow(s, 'waterTask');

    for (let i = 0; i < 4; i++) {
      expect(E.decideWater(s, i)).toEqual({ ok: true, action: 'water', pot: i });
      expect(E.applyWater(s, i)).toEqual({ all: i === 3 });
      expect(E.canStart(s)).toBe(true);
      expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'open', L, L, L, L]);
      promptNow(s, i === 3 ? 'startTask' : 'waterTask');
    }

    // "▶ BẮT ĐẦU QUAN SÁT": the four ready pots grow through NGÀY 0, 2, 4, 7, 14
    expect(E.start(s)).toBe(true);
    expect(s.active).toEqual([true, true, true, true]);
    expect(E.activeCount(s)).toBe(4);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active', 'active', L, L, L]);
    expect(E.dayStates(s)).toEqual(['active', 'todo', 'todo', 'todo', 'todo']);
    promptNow(s, null);
    for (const day of [2, 4, 7]) {
      expect(E.arrive(s, day)).toEqual({ plantlets: false });
      expect(E.stepStates(s)[4]).toBe('active');
    }
    expect(E.arrive(s, 14)).toEqual({ plantlets: true });
    expect(E.dayStates(s)).toEqual(['done', 'done', 'done', 'done', 'active']);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'active', L, L]);
    promptNow(s, 'classTask');

    // classification: HẠT, RỄ, THÂN, LÁ onto the bean, the sweet potato, the potato and the kalanchoe
    expect(E.cards(s)).toEqual([0, 1, 2, 3]);
    expect(t.md.classify.cards).toHaveLength(4);
    for (let i = 0; i < 4; i++) {
      expect(E.decideClass(s, i, i)).toEqual({ ok: true, action: 'class', card: i });
      expect(E.applyClass(s, i)).toEqual({ done: i === 3 });
    }
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'done', 'active', L]);
    promptNow(s, 'growTask');

    // "TIẾP TỤC TUA NHANH", then the plants are grown up
    expect(E.grow(s)).toBe(true);
    expect(E.grow(s)).toBe(false);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'done', 'active', L]);
    promptNow(s, null);
    expect(E.finish(s)).toBe(true);
    expect(E.finish(s)).toBe(false);
    expect(s).toMatchObject({ lapse: 'done', mature: true, complete: true });
    expect(E.stepStates(s)).toEqual(Array(8).fill('done'));
    promptNow(s, null);
  });

  it('one pot is enough: a preparation step is done as soon as one pot has it; only the pots used grow and are classified', () => {
    const s = E.initialState();
    pot(s, 0);
    expect(E.stepStates(s)).toEqual(['done', 'active', L, L, L, L, L, L]);
    pot(s, 1);
    sample(s, 1);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', L, L, L, L, L]);
    // the first pot that still misses something decides the prompt: pot 1 has no sample yet
    promptNow(s, 'sampleTask');
    water(s, 1);
    expect(E.readyList(s)).toEqual([false, true, false, false]);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'open', L, L, L, L]);
    expect(E.canStart(s)).toBe(true);
    promptNow(s, 'sampleTask');

    expect(E.start(s)).toBe(true);
    expect(s.active).toEqual([false, true, false, false]);
    expect(E.activeCount(s)).toBe(1);
    expect(E.arrive(s, 14)).toEqual({ plantlets: true });
    expect(E.cards(s)).toEqual([1]);
    expectRefused(6, E.decideClass(s, 0, 0), null);
    expectRefused(6, E.decideClass(s, 1, 0), 'classWrong');
    act(E.decideClass(s, 1, 1), (d) => expect(E.applyClass(s, d.card)).toEqual({ done: true }));
    expect(s.classDone).toBe(true);
    // fewer than 4 pots: the UI shows app.classAllSome instead of md.right.classAll, and app.backSome
    expectText(6, 'classAllSome');
    expectText(6, 'backSome');
    E.grow(s);
    E.finish(s);
    expect(E.stepStates(s)).toEqual(Array(8).fill('done'));
  });

  it('pots: potWrong on another place or off the table; a pot already placed is ignored', () => {
    const s = E.initialState();
    for (let i = 0; i < 4; i++) {
      for (const target of [0, 1, 2, 3, null].filter((x) => x !== i)) expectRefused(6, E.decidePot(s, i, target), 'potWrong');
    }
    pot(s, 2);
    expect(s.pots).toEqual([false, false, true, false]);
    expectRefused(6, E.decidePot(s, 2, 2), null);
    expectRefused(6, E.decidePot(s, 2, 0), null);
    expect(t.md.right.pot).toBeTruthy();
  });

  it('samples: app.potFirst before its pot; wrong<i> names the right pot; right<i> is md.right.sample<i>', () => {
    const s = E.initialState();
    for (let i = 0; i < 4; i++) expectRefused(6, E.decideSample(s, i, i), 'potFirst');
    for (let i = 0; i < 4; i++) pot(s, i);
    for (let i = 0; i < 4; i++) {
      for (const target of [0, 1, 2, 3, null].filter((x) => x !== i)) {
        const d = E.decideSample(s, i, target);
        expectRefused(6, d, `wrong${i}`);
        expect(lookupKey(6, t, d.msg)).toContain(`CHẬU ${i + 1}`);
      }
      const r = E.applySample(s, i);
      expect(r.msg).toBe(`right${i}`);
      expect(lookupKey(6, t, r.msg)).toBe(t.md.right[`sample${i}`]);
      expectRefused(6, E.decideSample(s, i, i), null);
    }
  });

  it('water: waterOff off a pot, on a missing pot or on a pot without its sample; each pot once; md.right.water names the pot', () => {
    const s = E.initialState();
    expectRefused(6, E.decideWater(s, null), 'waterOff');
    expectRefused(6, E.decideWater(s, undefined), 'waterOff');
    expectRefused(6, E.decideWater(s, 3), 'waterOff');
    pot(s, 3);
    expectRefused(6, E.decideWater(s, 3), 'waterOff');
    sample(s, 3);
    expect(E.decideWater(s, 3)).toEqual({ ok: true, action: 'water', pot: 3 });
    expect(E.applyWater(s, 3)).toEqual({ all: false });
    expect(E.ready(s, 3)).toBe(true);
    expectRefused(6, E.decideWater(s, 3), null);
    expect(fill(t.md.right.water, { pot: 3 + 1 })).toBe('Đã cung cấp nước cho Chậu 4.');
  });

  it('magnifier: app.lensOff elsewhere, app.lensEmpty on a pot without its sample; it only looks', () => {
    const s = E.initialState();
    expectRefused(6, E.decideLens(s, null), 'lensOff');
    expectRefused(6, E.decideLens(s, 0), 'lensEmpty');
    pot(s, 0);
    expectRefused(6, E.decideLens(s, 0), 'lensEmpty');
    sample(s, 0);
    const before = snapshot(s);
    expect(E.decideLens(s, 0)).toEqual({ ok: true, action: 'lens', pot: 0 });
    expect(s).toEqual(before);
    expect(t.md.lens).toHaveLength(4);
    water(s, 0);
    E.start(s);
    expect(E.decideLens(s, 0).ok).toBe(true);
  });

  it('BẮT ĐẦU opens with one ready pot, more pots may be added until it is pressed; then the table is locked (app.locked)', () => {
    const s = E.initialState();
    expect(E.start(s)).toBe(false);
    pot(s, 0);
    sample(s, 0);
    expect(E.canStart(s)).toBe(false);
    water(s, 0);
    expect(E.canStart(s)).toBe(true);
    pot(s, 2);
    sample(s, 2);
    water(s, 2);
    pot(s, 3);
    expect(E.start(s)).toBe(true);
    expect(E.start(s)).toBe(false);
    expect(E.canStart(s)).toBe(false);
    expect(s.active).toEqual([true, false, true, false]);
    expect(E.cards(s)).toEqual([0, 2]);

    const before = snapshot(s);
    for (let i = 0; i < 4; i++) {
      expectRefused(6, E.decidePot(s, i, i), 'locked');
      expectRefused(6, E.decideSample(s, i, i), 'locked');
      expectRefused(6, E.decideWater(s, i), 'locked');
    }
    expectRefused(6, E.decideWater(s, null), 'locked');
    expect(s).toEqual(before);
    // unlike Experiments 1 and 3, 'locked' has a text here
    expect(lookupKey(6, t, 'locked')).toBe(t.app.locked);
  });

  it('the fast forward: NGÀY 0, 2, 4, 7, 14 (md.days), never backwards; NGÀY 14 opens the classification', () => {
    expect(dayNumbers(t.md.days)).toEqual(E.DAYS);
    const s = readyPots(0);
    expect(E.arrive(s, 2)).toBeNull();
    E.start(s);
    expect(E.arrive(s, 3)).toBeNull();
    expect(E.arrive(s, 4)).toEqual({ plantlets: false });
    expect(E.arrive(s, 2)).toBeNull();
    expect(E.dayStates(s)).toEqual(['done', 'done', 'active', 'todo', 'todo']);
    expect(E.plantletsFormed(s)).toBe(false);
    expect(E.classifying(s)).toBe(false);
    expectRefused(6, E.decideClass(s, 0, 0), null);
    expect(E.arrive(s, 14)).toEqual({ plantlets: true });
    expect(E.arrive(s, 14)).toBeNull();
    expect(E.plantletsFormed(s)).toBe(true);
    expect(E.classifying(s)).toBe(true);
  });

  it('classification: md.msg.classWrong for a wrong plant, each card once; TIẾP TỤC TUA NHANH only after all are right', () => {
    const s = atDay14(0, 1, 2, 3);
    for (let i = 0; i < 4; i++) {
      for (const target of [0, 1, 2, 3, null].filter((x) => x !== i)) expectRefused(6, E.decideClass(s, i, target), 'classWrong');
    }
    expect(E.canGrow(s)).toBe(false);
    expect(E.grow(s)).toBe(false);
    expect(E.finish(s)).toBe(false);
    for (let i = 3; i >= 0; i--) {
      act(E.decideClass(s, i, i), (d) => E.applyClass(s, d.card));
      expectRefused(6, E.decideClass(s, i, i), null);
    }
    expect(s.classDone).toBe(true);
    expect(E.classifying(s)).toBe(false);
    expect(E.canGrow(s)).toBe(true);
    expectText(6, 'keepGoing');
    expect(t.md.right.classAll).toBeTruthy();
  });
});

/* =============================================================================================================
   EXPERIMENT 7: the life cycle of a butterfly (strictly in order)
   ============================================================================================================= */
describe('Experiment 7 – play-through (exp7)', () => {
  const E: any = e7;
  const t: any = t7;
  const L = 'locked';
  const promptNow = (s: any, key: string | null) => {
    expect(E.promptKey(s)).toBe(key);
    expectText(7, key);
  };
  const butterfly = (s: any, sex: string, zone: string | null) =>
    act(E.decideButterfly(s, sex, zone), (d) => E.applyButterfly(s, d.action));
  const paired = () => {
    const s = E.initialState();
    butterfly(s, 'male', 'area');
    butterfly(s, 'female', 'area');
    return s;
  };
  const continued = () => {
    const s = paired();
    act(E.decideMating(s, true), () => E.applyMating(s));
    E.applyFertilization(s);
    E.applyContinue(s);
    return s;
  };
  const laid = () => {
    const s = continued();
    butterfly(s, 'female', 'leaf');
    return s;
  };
  const hatched = () => {
    const s = laid();
    E.startHatching(s);
    E.arriveDay(s, 3);
    E.arriveDay(s, 7);
    return s;
  };
  const pupa = () => {
    const s = hatched();
    act(E.decideLeaf(s, true), () => E.applyFeed(s));
    for (let i = 0; i < 3; i++) E.applyMolt(s);
    E.applyGrown(s);
    E.applyPupation(s);
    return s;
  };
  const adult = () => {
    const s = pupa();
    E.openCutaway(s);
    E.observeCutaway(s);
    E.startMetamorphosis(s);
    E.applyAdult(s);
    return s;
  };

  it('plays from the empty garden to the sorted life cycle', () => {
    const s = E.initialState();
    expect(E.stepStates(s)).toEqual(['active', L, L, L, L, L, L, L]);
    expect(E.stepStates(s)).toHaveLength(t.md.steps.length);
    expect(E.dayStates(s)).toEqual(Array(6).fill('todo'));
    promptNow(s, 'placeTask');

    // 1. both butterflies into the garden
    expect(E.decideButterfly(s, 'male', 'area')).toEqual({ ok: true, action: 'placeMale' });
    expect(E.applyButterfly(s, 'placeMale')).toEqual({ ready: false });
    expect(E.stepStates(s)[0]).toBe('active');
    promptNow(s, 'placeTask');
    expect(E.decideButterfly(s, 'female', 'area')).toEqual({ ok: true, action: 'placeFemale' });
    expect(E.applyButterfly(s, 'placeFemale')).toEqual({ ready: true });
    expect(E.stepStates(s)).toEqual(['done', 'active', L, L, L, L, L, L]);
    promptNow(s, 'mateTask');

    // 2. the male is let go close to the female: GIAO PHỐI
    expect(E.decideMating(s, true)).toEqual({ ok: true, action: 'mate' });
    E.applyMating(s);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'active', L, L, L, L, L]);
    promptNow(s, null);

    // 3. the fertilization card has played (no decision to ask), then ▶ TIẾP TỤC
    expect(E.canContinue(s)).toBe(false);
    expect(E.applyFertilization(s)).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'open', L, L, L, L]);
    promptNow(s, null);
    expect(E.applyContinue(s)).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'active', L, L, L, L]);
    promptNow(s, 'layTask');

    // 4. the female onto the big leaf: eggs, NGÀY 0
    expect(E.decideButterfly(s, 'female', 'leaf')).toEqual({ ok: true, action: 'layEggs' });
    E.applyButterfly(s, 'layEggs');
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'active', L, L, L]);
    expect(E.dayStates(s)).toEqual(['active', 'todo', 'todo', 'todo', 'todo', 'todo']);
    promptNow(s, 'hatchTask');

    // 5–6. ▶ CHUYỂN SANG GIAI ĐOẠN NỞ: NGÀY 3 the eggs darken, NGÀY 7 the caterpillar
    expect(E.startHatching(s)).toBe(true);
    promptNow(s, null);
    expect(E.arriveDay(s, 3)).toEqual({ day: 3 });
    expect(s.eggsDark).toBe(true);
    expect(E.dayStates(s)).toEqual(['done', 'active', 'todo', 'todo', 'todo', 'todo']);
    expect(E.arriveDay(s, 7)).toEqual({ day: 7 });
    expect(s.larvaAppeared).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'active', L, L]);
    promptNow(s, 'feedTask');

    // 7–9. the first meal; three moults, big enough, pupa at NGÀY 14 (the UI's timers call these)
    expect(E.decideLeaf(s, true)).toEqual({ ok: true, action: 'feed' });
    expect(E.applyFeed(s)).toEqual({ first: true });
    promptNow(s, null);
    for (let i = 1; i <= 3; i++) {
      expect(E.applyMolt(s)).toBe(true);
      expect(s.molts).toBe(i);
    }
    expect(E.applyGrown(s)).toBe(true);
    expect(E.applyPupation(s)).toBe(true);
    expect(s.day).toBe(14);
    expect(E.dayStates(s)).toEqual(['done', 'done', 'done', 'active', 'todo', 'todo']);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'done', 'active', L]);
    promptNow(s, 'cutTask');

    // 10. [ MẶT CẮT 3D ]; once the cut has been shown the emergence opens
    expect(E.openCutaway(s)).toBe(true);
    promptNow(s, null);
    expect(E.canMetamorph(s)).toBe(false);
    expect(E.observeCutaway(s)).toBe(true);
    expect(E.canMetamorph(s)).toBe(true);

    // 11. ▶ TUA NHANH THỜI GIAN VŨ HÓA: the adult at NGÀY 28; NHỘNG and BƯỚM TRƯỞNG THÀNH are done together
    expect(E.startMetamorphosis(s)).toBe(true);
    expect(E.stepStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'done', 'active', L]);
    expect(E.applyAdult(s)).toBe(true);
    expect(s.day).toBe(28);
    expect(E.dayStates(s)).toEqual(['done', 'done', 'done', 'done', 'done', 'active']);
    expect(E.stepStates(s)).toEqual(Array(8).fill('done'));
    promptNow(s, 'sortTask');

    // 12–13. TRỨNG, SÂU NON, NHỘNG, BƯỚM TRƯỞNG THÀNH into VỊ TRÍ 1–4 (the cards come shuffled)
    expect(E.sorting(s)).toBe(true);
    for (const card of [2, 0, 3, 1]) {
      expect(E.decideSort(s, card, card)).toEqual({ ok: true, action: 'sort', card });
      expect(E.applySort(s, card)).toEqual({ done: card === 1 });
    }
    expect(s).toMatchObject({ sortedAll: true, complete: true });
    expect(E.sorting(s)).toBe(false);
    expect(E.stepStates(s)).toEqual(Array(8).fill('done'));
    promptNow(s, null);
  });

  it('butterflies: maleOff / femaleOff outside the garden; a placed butterfly is ignored', () => {
    const s = E.initialState();
    expectRefused(7, E.decideButterfly(s, 'male', null), 'maleOff');
    expectRefused(7, E.decideButterfly(s, 'female', null), 'femaleOff');
    expect(E.decideButterfly(s, 'male', 'leaf')).toEqual({ ok: true, action: 'placeMale' });
    expect(E.decideButterfly(s, 'female', 'leaf')).toEqual({ ok: true, action: 'placeFemale' });
    butterfly(s, 'female', 'area');
    expect(E.bothPlaced(s)).toBe(false);
    expectRefused(7, E.decideMating(s, true), null);
    // the female waits on the branch: she is dragged again only after ▶ TIẾP TỤC
    expectRefused(7, E.decideButterfly(s, 'female', 'leaf'), null);
    butterfly(s, 'male', 'area');
    expectRefused(7, E.decideButterfly(s, 'male', 'area'), null);
    expect(E.bothPlaced(s)).toBe(true);
  });

  it('mating and fertilization: maleFar too far; the fertilization only after the mating; ▶ TIẾP TỤC once', () => {
    const s = paired();
    expect(E.applyFertilization(s)).toBe(false);
    expect(s.fertilized).toBe(false);
    expectRefused(7, E.decideMating(s, false), 'maleFar');
    expect(s.mated).toBe(false);
    act(E.decideMating(s, true), () => E.applyMating(s));
    expectRefused(7, E.decideMating(s, true), null);
    expect(E.canContinue(s)).toBe(false);
    expect(E.applyContinue(s)).toBe(false);
    expectRefused(7, E.decideButterfly(s, 'female', 'leaf'), null);
    E.applyFertilization(s);
    expect(E.applyContinue(s)).toBe(true);
    expect(E.applyContinue(s)).toBe(false);
    expect(E.canContinue(s)).toBe(false);
  });

  it('egg laying: femaleLeaf off the leaf; the hatch button opens at once (looking at the eggs is optional)', () => {
    const s = continued();
    expectRefused(7, E.decideButterfly(s, 'female', 'area'), 'femaleLeaf');
    expectRefused(7, E.decideButterfly(s, 'female', null), 'femaleLeaf');
    expect(E.canHatch(s)).toBe(false);
    expect(E.startHatching(s)).toBe(false);
    butterfly(s, 'female', 'leaf');
    expectRefused(7, E.decideButterfly(s, 'female', 'leaf'), null);
    expect(s.eggObserved).toBe(false);
    expect(E.canHatch(s)).toBe(true);
    expect(E.startHatching(s)).toBe(true);
    expect(E.startHatching(s)).toBe(false);
  });

  it('the magnifier only looks: app.lensNothing, md.msg.lensEggsOff / lensPupaOff, and the "observed" marks', () => {
    const s = E.initialState();
    for (const target of ['eggs', 'larva', 'pupa', null]) expectRefused(7, E.decideLens(s, target), 'lensNothing');

    const l = laid();
    expectRefused(7, E.decideLens(l, null), 'lensEggsOff');
    expectRefused(7, E.decideLens(l, 'larva'), 'lensNothing');
    expectRefused(7, E.decideLens(l, 'pupa'), 'lensNothing');
    const eggs = E.decideLens(l, 'eggs');
    expect(eggs).toEqual({ ok: true, action: 'lensEggs', target: 'eggs' });
    E.applyLens(l, eggs.action);
    expect(l.eggObserved).toBe(true);

    const h = hatched();
    expect(E.decideLens(h, 'eggs')).toEqual({ ok: true, action: 'lens', target: 'eggs' });
    expect(E.decideLens(h, 'larva')).toEqual({ ok: true, action: 'lens', target: 'larva' });
    expectRefused(7, E.decideLens(h, null), 'lensNothing');
    expectRefused(7, E.decideLens(h, 'pupa'), 'lensNothing');

    const p = pupa();
    expectRefused(7, E.decideLens(p, 'larva'), 'lensNothing');
    expectRefused(7, E.decideLens(p, null), 'lensPupaOff');
    const look = E.decideLens(p, 'pupa');
    expect(look).toEqual({ ok: true, action: 'lensPupa', target: 'pupa' });
    E.applyLens(p, look.action);
    expect(p.pupaObserved).toBe(true);
    expect(E.decideLens(p, 'pupa')).toEqual({ ok: true, action: 'lens', target: 'pupa' });
    expectRefused(7, E.decideLens(p, null), 'lensNothing');
    const before = snapshot(p);
    E.applyLens(p, 'lens');
    expect(p).toEqual(before);
  });

  it('hatching: NGÀY 3 the eggs darken, NGÀY 7 the caterpillar; only days of md.days, never backwards', () => {
    expect(dayNumbers(t.md.days)).toEqual(E.DAYS);
    // arriveDay itself does not check the hatch button: before it the days move but nothing hatches
    const early = laid();
    expect(E.arriveDay(early, 3)).toEqual({ day: 3 });
    expect(early.eggsDark).toBe(false);

    const s = laid();
    E.startHatching(s);
    expect(E.arriveDay(s, 5)).toBeNull();
    expect(E.arriveDay(s, 3)).toEqual({ day: 3 });
    expect(s.eggsDark).toBe(true);
    expect(s.larvaAppeared).toBe(false);
    expect(E.arriveDay(s, 0)).toBeNull();
    expect(s.day).toBe(3);
    expect(E.arriveDay(s, 7)).toEqual({ day: 7 });
    expect(s.larvaAppeared).toBe(true);
  });

  it('the caterpillar: leafFar; it grows only after the first meal; three moults, big enough, then the pupa', () => {
    expectRefused(7, E.decideLeaf(laid(), true), null);
    const s = hatched();
    expect(E.canGrow(s)).toBe(false);
    expect(E.applyMolt(s)).toBe(false);
    expectRefused(7, E.decideLeaf(s, false), 'leafFar');
    act(E.decideLeaf(s, true), () => expect(E.applyFeed(s)).toEqual({ first: true }));
    expect(E.applyFeed(s)).toEqual({ first: false });
    expect(E.canGrow(s)).toBe(true);
    expect(E.applyGrown(s)).toBe(false);
    expect(E.applyPupation(s)).toBe(false);
    for (let i = 0; i < 3; i++) expect(E.applyMolt(s)).toBe(true);
    expect(E.applyMolt(s)).toBe(false);
    expect(s.molts).toBe(t.md.moultLine.length);
    expect(E.canPupate(s)).toBe(false);
    expect(E.applyGrown(s)).toBe(true);
    expect(E.canGrow(s)).toBe(false);
    expect(E.canPupate(s)).toBe(true);
    expect(E.applyPupation(s)).toBe(true);
    expect(E.applyPupation(s)).toBe(false);
    expect(s.day).toBe(14);
    expectRefused(7, E.decideLeaf(s, true), null);
  });

  it('the ruler: rulerFar; it reads 3, 8, 16, 28, then 42 mm (LENGTH_MM); only from hatching until the pupa', () => {
    expectRefused(7, E.decideRuler(laid(), true), null);
    const s = hatched();
    expectRefused(7, E.decideRuler(s, false), 'rulerFar');
    expect(E.decideRuler(s, true)).toEqual({ ok: true, action: 'measure', mm: 3 });
    act(E.decideLeaf(s, true), () => E.applyFeed(s));
    const readings = [E.decideRuler(s, true).mm];
    for (let i = 0; i < 3; i++) {
      E.applyMolt(s);
      readings.push(E.decideRuler(s, true).mm);
    }
    E.applyGrown(s);
    readings.push(E.decideRuler(s, true).mm);
    expect(readings).toEqual([3, 8, 16, 28, 42]);
    expect(E.LENGTH_MM).toEqual(readings);
    E.applyPupation(s);
    expectRefused(7, E.decideRuler(s, true), null);
  });

  it('the pupa: the 3D cut opens once; partOff; the parts are optional; the emergence needs the cut to have been shown', () => {
    const h = hatched();
    expect(E.canCutaway(h)).toBe(false);
    expect(E.openCutaway(h)).toBe(false);

    const s = pupa();
    expectRefused(7, E.decidePart(s, 'wing'), null);
    expect(E.observeCutaway(s)).toBe(false);
    expect(E.canMetamorph(s)).toBe(false);
    expect(E.startMetamorphosis(s)).toBe(false);
    act(E.decideLens(s, 'pupa'), (d) => E.applyLens(s, d.action));
    // NOTE (spec mismatch): PART 2 says the time bar reaches NGÀY 18 with the magnifier on the pupa; the logic
    // leaves the day at 14 (applyLens only marks the pupa as seen) and the UI has to call arriveDay(state, 18).
    expect(s.day).toBe(14);
    expect(E.arriveDay(s, 18)).toEqual({ day: 18 });
    expect(E.dayStates(s)).toEqual(['done', 'done', 'done', 'done', 'active', 'todo']);

    expect(E.openCutaway(s)).toBe(true);
    expect(E.openCutaway(s)).toBe(false);
    expectRefused(7, E.decidePart(s, null), 'partOff');
    expectRefused(7, E.decidePart(s, 'antenna'), 'partOff');
    expect(E.decidePart(s, 'wing')).toEqual({ ok: true, action: 'part', part: 'wing', again: false });
    expect(E.applyPart(s, 'wing')).toEqual({ done: false });
    expect(E.decidePart(s, 'wing')).toEqual({ ok: true, action: 'part', part: 'wing', again: true });
    for (const part of E.PARTS) expect(t.md.parts[part]).toBeTruthy();
    expect(E.canMetamorph(s)).toBe(false);
    expect(E.observeCutaway(s)).toBe(true);
    expect(E.canMetamorph(s)).toBe(true);
    expect(E.applyAdult(s)).toBe(false);
    expect(E.startMetamorphosis(s)).toBe(true);
    expect(E.startMetamorphosis(s)).toBe(false);
    expectRefused(7, E.decidePart(s, 'eye'), null);
    expect(E.applyAdult(s)).toBe(true);
    expect(E.applyAdult(s)).toBe(false);
    expect(s.day).toBe(28);
  });

  it('sorting: md.msg.sortWrong for a wrong slot, each card once; the progress bar is already complete at the adult', () => {
    expectRefused(7, E.decideSort(pupa(), 0, 0), null);
    const s = adult();
    expect(E.stepStates(s)).toEqual(Array(8).fill('done'));
    expect(t.md.sort.cards).toHaveLength(E.STAGES.length);
    for (let i = 0; i < 4; i++) {
      for (const slot of [0, 1, 2, 3, null].filter((x) => x !== i)) expectRefused(7, E.decideSort(s, i, slot), 'sortWrong');
    }
    expectText(7, 'hintChain');
    for (let i = 0; i < 4; i++) {
      act(E.decideSort(s, i, i), (d) => E.applySort(s, d.card));
      expectRefused(7, E.decideSort(s, i, i), null);
    }
    expect(s.complete).toBe(true);
    expectRefused(7, E.decideSort(s, 0, 1), null);
  });
});

/* =============================================================================================================
   EXPERIMENT 8: reproduction and life cycle of the pig (phases strictly in order; "cat"/"kitten" in the code = pig/piglet)
   ============================================================================================================= */
describe('Experiment 8 – play-through (exp8)', () => {
  const E: any = e8;
  const t: any = t8;
  const PH: any = E.PH;
  const L = 'locked';
  /** the progress bar with the first k steps done: done…, active, locked… */
  const bar9 = (k: number) => [...Array(k).fill('done'), ...(k < 9 ? ['active'] : []), ...Array(Math.max(0, 8 - k)).fill(L)];
  const promptNow = (s: any, key: string | null) => {
    expect(E.promptKey(s)).toBe(key);
    expectText(8, key);
  };
  /** the end of a phase: md.msg.phaseDone and "▶ TIẾP TỤC" (advance) */
  const next = (s: any) => {
    expect(E.phaseDone(s)).toBe(true);
    expectText(8, 'phaseDone');
    expect(E.advance(s)).toBe(true);
  };
  const cat = (s: any, sex: string) => act(E.decideCat(s, sex, 'table'), (d) => E.applyCat(s, d.action));
  const identify = (s: any, who: string) => act(E.decideIdentify(s, who), (d) => E.applyIdentify(s, d.target));
  const cell = (s: any, c: string, area: string) => act(E.decideCell(s, c, area), (d) => E.applyCell(s, d.action));
  const marks = (s: any, tl: string) => {
    for (let i = 0; i < E.TL[tl]; i++) act(E.decideMark(s, tl, i), (d) => E.applyMark(s, d.tl, d.i));
  };
  /** the magnifier is let go over `target`; returns the credit applyLens gives */
  const lens = (s: any, target: string) => {
    const d = E.decideLens(s, target);
    expect(d).toEqual({ ok: true, action: 'lens', target });
    return E.applyLens(s, target);
  };
  const FINISH: Record<number, (s: any) => void> = {
    [PH.place]: (s) => (cat(s, 'male'), cat(s, 'female')),
    [PH.identify]: (s) => (identify(s, 'male'), identify(s, 'female')),
    [PH.cells]: (s) => {
      E.observeCell(s, 'sperm');
      E.observeCell(s, 'egg');
      cell(s, 'sperm', 'male');
      cell(s, 'egg', 'female');
    },
    [PH.fertilize]: (s) => act(E.decideFertilize(s, true), () => E.applyFertilize(s)),
    [PH.zygote]: (s) => (lens(s, 'zygote'), E.applyZygoteClick(s)),
    [PH.embryo]: (s) => (marks(s, 'embryo'), lens(s, 'embryo')),
    [PH.fetus]: (s) => {
      marks(s, 'fetus');
      for (const p of E.PARTS) act(E.decidePart(s, p), (d) => E.applyPart(s, d.part));
      lens(s, 'fetus');
    },
    [PH.kitten]: (s) => (act(E.decideKitten(s, true), () => E.applyKitten(s)), lens(s, 'kitten')),
    [PH.growth]: (s) => {
      marks(s, 'growth');
      for (let i = 0; i < 3; i++) E.applyCompare(s, i);
    },
    [PH.adult]: (s) => marks(s, 'adult')
  };
  /** a state that has just entered phase `ph`, every earlier phase played to its end */
  const atPhase = (ph: number) => {
    const s = E.initialState();
    while (s.phase < ph) {
      FINISH[s.phase](s);
      expect(E.advance(s)).toBe(true);
    }
    return s;
  };

  it('plays all phases from the empty table to the sorted life cycle', () => {
    const s = E.initialState();
    expect(s.phase).toBe(PH.place);
    expect(E.stepStates(s)).toEqual(bar9(0));
    expect(E.stepStates(s)).toHaveLength(t.md.steps.length);
    promptNow(s, 'placeMaleTask');

    // place: the sow first, then the boar (either order), then ▶ BẮT ĐẦU (advance)
    expect(E.decideCat(s, 'female', 'table')).toEqual({ ok: true, action: 'placeFemale' });
    expect(E.applyCat(s, 'placeFemale')).toEqual({ ready: false });
    promptNow(s, 'placeMaleTask');
    expect(E.canStart(s)).toBe(false);
    expect(E.decideCat(s, 'male', 'table')).toEqual({ ok: true, action: 'placeMale' });
    expect(E.applyCat(s, 'placeMale')).toEqual({ ready: true });
    expect(E.canStart(s)).toBe(true);
    promptNow(s, 'startTask');
    // HEO ĐỰC + HEO CÁI is done only when both pigs have been identified
    expect(E.stepStates(s)).toEqual(bar9(0));
    next(s);

    // 1: identify
    expect(s.phase).toBe(PH.identify);
    promptNow(s, 'identifyTask');
    expect(E.decideIdentify(s, 'male')).toEqual({ ok: true, action: 'identify', target: 'male', again: false });
    expect(E.applyIdentify(s, 'male')).toEqual({ done: false });
    expect(E.canAdvance(s)).toBe(false);
    expect(E.applyIdentify(s, E.decideIdentify(s, 'female').target)).toEqual({ done: true });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(1));
    next(s);

    // 2: sperm and egg: look at both, put each with the right pig
    promptNow(s, 'cellsTask');
    expect(E.observeCell(s, 'sperm')).toEqual({ ok: true, again: false });
    expect(E.observeCell(s, 'egg')).toEqual({ ok: true, again: false });
    expect(E.decideCell(s, 'sperm', 'male')).toEqual({ ok: true, action: 'sperm' });
    expect(E.applyCell(s, 'sperm')).toEqual({ done: false });
    expect(E.decideCell(s, 'egg', 'female')).toEqual({ ok: true, action: 'egg' });
    expect(E.applyCell(s, 'egg')).toEqual({ done: true });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(2));
    next(s);

    // 3: fertilization
    promptNow(s, 'fertilizeTask');
    expect(E.decideFertilize(s, true)).toEqual({ ok: true, action: 'fertilize' });
    E.applyFertilize(s);
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(3));
    next(s);

    // 4: zygote: the magnifier on it, then a click on it
    promptNow(s, 'zygoteLensTask');
    expect(lens(s, 'zygote')).toEqual({ credit: 'zygote' });
    expect(E.stepStates(s)).toEqual(bar9(4));
    promptNow(s, 'zygoteClickTask');
    expect(E.canAdvance(s)).toBe(false);
    expect(E.applyZygoteClick(s)).toBe(true);
    promptNow(s, null);
    next(s);

    // 5: embryo: Ngày 0, 10, 20, 30 (the UI plays the first mark itself), then the magnifier
    expect(E.markStates(s, 'embryo')).toEqual(['open', L, L, L]);
    promptNow(s, 'markTask');
    for (let i = 0; i < 4; i++) {
      expect(E.decideMark(s, 'embryo', i)).toEqual({ ok: true, action: 'mark', tl: 'embryo', i, again: false });
      expect(E.applyMark(s, 'embryo', i)).toEqual({ done: i === 3 });
    }
    promptNow(s, 'embryoLensTask');
    expect(lens(s, 'embryo')).toEqual({ credit: 'embryo' });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(5));
    next(s);

    // 6: fetus: Ngày 30, 70, Gần ngày sinh; head, body, legs, tail; the magnifier
    promptNow(s, 'markTask');
    marks(s, 'fetus');
    promptNow(s, 'fetusPartsTask');
    E.PARTS.forEach((part: string, i: number) => {
      expect(E.decidePart(s, part)).toEqual({ ok: true, part, again: false });
      expect(E.applyPart(s, part)).toEqual({ done: i === 3 });
    });
    promptNow(s, 'fetusLensTask');
    expect(lens(s, 'fetus')).toEqual({ credit: 'fetus' });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(6));
    next(s);

    // 7: the newborn piglet: click it, then the magnifier
    promptNow(s, 'kittenTask');
    expect(E.decideKitten(s, true)).toEqual({ ok: true, action: 'kitten' });
    E.applyKitten(s);
    promptNow(s, 'kittenLensTask');
    expect(lens(s, 'kitten')).toEqual({ credit: 'kitten' });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(7));
    next(s);

    // 8: the piglet grows (4 marks), then the three piglets are compared
    promptNow(s, 'markTask');
    marks(s, 'growth');
    promptNow(s, 'compareTask');
    expect(E.canCompare(s)).toBe(true);
    for (let i = 0; i < 3; i++) expect(E.applyCompare(s, i)).toEqual({ done: i === 2 });
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(8));
    next(s);

    // 9: adult (3 marks): the progress bar is complete before the sorting
    promptNow(s, 'markTask');
    marks(s, 'adult');
    promptNow(s, null);
    expect(E.stepStates(s)).toEqual(bar9(9));
    next(s);

    // sorting the 8 shuffled cards into slots 1–8
    expect(s.phase).toBe(PH.sort);
    promptNow(s, 'sortTask');
    expect(E.canAdvance(s)).toBe(false);
    const order = [5, 2, 7, 0, 3, 6, 1, 4];
    order.forEach((card, k) => {
      expect(E.decideSort(s, card, card)).toEqual({ ok: true, action: 'sort', card });
      expect(E.applySort(s, card)).toEqual({ done: k === order.length - 1 });
    });
    expect(s).toMatchObject({ complete: true, phase: PH.done });
    expect(E.sorting(s)).toBe(false);
    expect(E.advance(s)).toBe(false);
    expect(E.stepStates(s)).toEqual(bar9(9));
    promptNow(s, null);
  });

  it('the pigs: maleOff / femaleOff off the table; a placed pig is ignored; BẮT ĐẦU needs both (app.startLocked)', () => {
    const s = E.initialState();
    expectRefused(8, E.decideCat(s, 'male', null), 'maleOff');
    expectRefused(8, E.decideCat(s, 'female', null), 'femaleOff');
    cat(s, 'male');
    promptNow(s, 'placeFemaleTask');
    expectRefused(8, E.decideCat(s, 'male', 'table'), null);
    expect(E.canStart(s)).toBe(false);
    expect(E.advance(s)).toBe(false);
    expectText(8, 'startLocked');
    cat(s, 'female');
    expectRefused(8, E.decideCat(s, 'female', 'table'), null);
    expect(E.advance(s)).toBe(true);
    expect(E.canStart(s)).toBe(false);
    expectRefused(8, E.decideCat(s, 'male', null), null);
  });

  it('phases go strictly in order: ▶ TIẾP TỤC only when the phase is done; moves of other phases are ignored', () => {
    const s = atPhase(PH.identify);
    expect(E.canAdvance(s)).toBe(false);
    expect(E.advance(s)).toBe(false);
    expect(E.observeCell(s, 'sperm')).toEqual({ ok: false });
    expectRefused(8, E.decideCell(s, 'sperm', 'male'), null);
    expectRefused(8, E.decideFertilize(s, true), null);
    expect(E.clickEgg(s)).toEqual({ msg: null });
    expect(E.applyZygoteClick(s)).toBe(false);
    expectRefused(8, E.decideMark(s, 'embryo', 0), null);
    expectRefused(8, E.decidePart(s, 'head'), null);
    expectRefused(8, E.decideKitten(s, true), null);
    expect(E.canCompare(s)).toBe(false);
    expectRefused(8, E.decideSort(s, 0, 0), null);
    expect(snapshot(s)).toEqual(snapshot(atPhase(PH.identify)));
  });

  it('identify: identifyWrong for a click elsewhere; either pig first; clicking again is fine', () => {
    const s = atPhase(PH.identify);
    expectRefused(8, E.decideIdentify(s, null), 'identifyWrong');
    expectRefused(8, E.decideIdentify(s, 'table'), 'identifyWrong');
    // NOTE (spec mismatch): PART 2 says "click the boar, then the sow"; the logic accepts the sow first as well.
    act(E.decideIdentify(s, 'female'), (d) => expect(E.applyIdentify(s, d.target)).toEqual({ done: false }));
    expect(E.decideIdentify(s, 'female')).toEqual({ ok: true, action: 'identify', target: 'female', again: true });
    act(E.decideIdentify(s, 'male'), (d) => expect(E.applyIdentify(s, d.target)).toEqual({ done: true }));
    expect(E.phaseDone(s)).toBe(true);
    expectRefused(8, E.decideIdentify(E.initialState(), 'male'), null);
  });

  it('sperm and egg: spermWrong / eggWrong in the wrong area; all four (look at both, place both) are needed', () => {
    const s = atPhase(PH.cells);
    expectRefused(8, E.decideCell(s, 'sperm', 'female'), 'spermWrong');
    expectRefused(8, E.decideCell(s, 'sperm', null), 'spermWrong');
    expectRefused(8, E.decideCell(s, 'egg', 'male'), 'eggWrong');
    expectRefused(8, E.decideCell(s, 'egg', null), 'eggWrong');
    cell(s, 'sperm', 'male');
    expect(E.applyCell(s, E.decideCell(s, 'egg', 'female').action)).toEqual({ done: false });
    expectRefused(8, E.decideCell(s, 'sperm', 'male'), null);
    expectRefused(8, E.decideCell(s, 'egg', 'female'), null);
    expect(E.phaseDone(s)).toBe(false);
    expect(E.observeCell(s, 'sperm')).toEqual({ ok: true, again: false });
    expect(E.observeCell(s, 'sperm')).toEqual({ ok: true, again: true });
    expect(E.phaseDone(s)).toBe(false);
    E.observeCell(s, 'egg');
    expect(E.cellsDone(s)).toBe(true);
    expect(E.phaseDone(s)).toBe(true);
  });

  it('fertilization: md.msg.eggClick when the egg is clicked; spermFar too far; only once', () => {
    const s = atPhase(PH.fertilize);
    expect(E.clickEgg(s)).toEqual({ msg: 'eggClick' });
    expectText(8, 'eggClick');
    expectRefused(8, E.decideFertilize(s, false), 'spermFar');
    expect(s.fertilized).toBe(false);
    act(E.decideFertilize(s, true), () => E.applyFertilize(s));
    expectRefused(8, E.decideFertilize(s, true), null);
    expect(E.clickEgg(s)).toEqual({ msg: null });
  });

  it('zygote: lensZygoteOff with nothing under the glass, lensOff afterwards; the click only after the magnifier', () => {
    const s = atPhase(PH.zygote);
    expectRefused(8, E.decideLens(s, null), 'lensZygoteOff');
    expect(E.applyZygoteClick(s)).toBe(false);
    expect(lens(s, 'egg')).toEqual({ credit: null });
    expect(lens(s, 'zygote')).toEqual({ credit: 'zygote' });
    expect(lens(s, 'zygote')).toEqual({ credit: null });
    expectRefused(8, E.decideLens(s, null), 'lensOff');
    expect(E.applyZygoteClick(s)).toBe(true);
    expect(E.phaseDone(s)).toBe(true);
  });

  it('the magnifier works on any object but counts only for the main object of the phase', () => {
    const s = E.initialState();
    expectRefused(8, E.decideLens(s, null), 'lensOff');
    for (const target of ['male', 'female', 'sperm', 'egg', 'zygote', 'embryo', 'fetus', 'kitten']) {
      expect(lens(s, target)).toEqual({ credit: null });
    }
    expect(s).toEqual(E.initialState());
    const fetus = atPhase(PH.fetus);
    marks(fetus, 'fetus');
    expect(lens(fetus, 'embryo')).toEqual({ credit: null });
    expect(lens(fetus, 'kitten')).toEqual({ credit: null });
    expect(lens(fetus, 'fetus')).toEqual({ credit: 'fetus' });
  });

  it('timelines: a mark opens when the one before it has been seen, markLocked beyond it (maxOpenMark)', () => {
    for (const tl of ['embryo', 'fetus', 'growth', 'adult']) expect(t.md.marks[tl]).toHaveLength(E.TL[tl]);
    const s = atPhase(PH.embryo);
    expectRefused(8, E.decideMark(s, 'fetus', 0), null);
    expectRefused(8, E.decideMark(s, 'embryo', -1), null);
    expectRefused(8, E.decideMark(s, 'embryo', 4), null);
    expect(E.markStates(s, 'embryo')).toEqual(['open', L, L, L]);
    expect(E.maxOpenMark(s, 'embryo')).toBe(0);
    expectRefused(8, E.decideMark(s, 'embryo', 1), 'markLocked');
    // the first mark plays by itself: the UI applies it when the phase opens
    act(E.decideMark(s, 'embryo', 0), (d) => E.applyMark(s, d.tl, d.i));
    expect(E.markStates(s, 'embryo')).toEqual(['done', 'open', L, L]);
    expect(E.maxOpenMark(s, 'embryo')).toBe(1);
    expectRefused(8, E.decideMark(s, 'embryo', 2), 'markLocked');
    expectRefused(8, E.decideMark(s, 'embryo', 3), 'markLocked');
    expect(E.decideMark(s, 'embryo', 0)).toEqual({ ok: true, action: 'mark', tl: 'embryo', i: 0, again: true });
    act(E.decideMark(s, 'embryo', 1), (d) => E.applyMark(s, d.tl, d.i));
    expect(E.maxOpenMark(s, 'embryo')).toBe(2);
    expect(E.marksDone(s, 'embryo')).toBe(false);
  });

  it('too early with the magnifier: lensEmbryoEarly before Ngày 30, lensFetusEarly before Gần ngày sinh; no credit yet', () => {
    const em = atPhase(PH.embryo);
    for (let i = 0; i < 3; i++) act(E.decideMark(em, 'embryo', i), (d) => E.applyMark(em, d.tl, d.i));
    expect(E.lensEarly(em, 'embryo')).toBe('lensEmbryoEarly');
    expectText(8, 'lensEmbryoEarly');
    expect(lens(em, 'embryo')).toEqual({ credit: null });
    act(E.decideMark(em, 'embryo', 3), (d) => E.applyMark(em, d.tl, d.i));
    expect(E.lensEarly(em, 'embryo')).toBeNull();
    expect(lens(em, 'embryo')).toEqual({ credit: 'embryo' });

    const fe = atPhase(PH.fetus);
    expect(E.lensEarly(fe, 'fetus')).toBe('lensFetusEarly');
    expectText(8, 'lensFetusEarly');
    expect(lens(fe, 'fetus')).toEqual({ credit: null });
    marks(fe, 'fetus');
    expect(E.lensEarly(fe, 'fetus')).toBeNull();
    expect(E.lensEarly(fe, 'embryo')).toBeNull();
  });

  it('fetus parts: head, body, legs and tail are needed, the ears may be clicked; nothing outside phase 6', () => {
    expectRefused(8, E.decidePart(atPhase(PH.embryo), 'head'), null);
    const s = atPhase(PH.fetus);
    expectRefused(8, E.decidePart(s, 'nose'), null);
    expect(E.decidePart(s, 'ears')).toEqual({ ok: true, part: 'ears', again: false });
    expect(E.applyPart(s, 'ears')).toEqual({ done: false });
    expect(E.decidePart(s, 'ears').again).toBe(false);
    for (const part of E.PARTS) act(E.decidePart(s, part), (d) => E.applyPart(s, d.part));
    expect(E.partsDone(s)).toBe(true);
    expect(E.decidePart(s, 'head')).toEqual({ ok: true, part: 'head', again: true });
    expect(E.phaseDone(s)).toBe(false);
    promptNow(s, 'markTask');
  });

  it('the newborn piglet: kittenOff for a click elsewhere; app.kittenFirst for the magnifier before the click', () => {
    const s = atPhase(PH.kitten);
    expectRefused(8, E.decideKitten(s, false), 'kittenOff');
    expect(E.lensEarly(s, 'kitten')).toBe('kittenFirst');
    expectText(8, 'kittenFirst');
    expect(lens(s, 'kitten')).toEqual({ credit: null });
    act(E.decideKitten(s, true), () => E.applyKitten(s));
    expectRefused(8, E.decideKitten(s, true), null);
    expect(E.lensEarly(s, 'kitten')).toBeNull();
    expect(lens(s, 'kitten')).toEqual({ credit: 'kitten' });
    expect(E.phaseDone(s)).toBe(true);
  });

  it('the piglet grows: the three piglets are compared after all four marks, and all three are needed', () => {
    const s = atPhase(PH.growth);
    expect(E.canCompare(s)).toBe(false);
    marks(s, 'growth');
    expect(E.canCompare(s)).toBe(true);
    E.applyCompare(s, 0);
    E.applyCompare(s, 2);
    expect(E.phaseDone(s)).toBe(false);
    promptNow(s, 'compareTask');
    expect(E.applyCompare(s, 1)).toEqual({ done: true });
    expect(E.phaseDone(s)).toBe(true);
    // applyCompare itself checks nothing: the UI must ask canCompare first
    const early = atPhase(PH.growth);
    expect(E.applyCompare(early, 0)).toEqual({ done: false });
    expect(early.compared[0]).toBe(true);
  });

  it('sorting: md.msg.sortWrong for a wrong slot, each card once; complete after the eight', () => {
    const s = atPhase(PH.sort);
    expect(t.md.sort.cards).toHaveLength(E.CARDS);
    for (let i = 0; i < E.CARDS; i++) {
      expectRefused(8, E.decideSort(s, i, (i + 1) % E.CARDS), 'sortWrong');
      expectRefused(8, E.decideSort(s, i, null), 'sortWrong');
    }
    for (let i = 0; i < E.CARDS; i++) {
      act(E.decideSort(s, i, i), (d) => E.applySort(s, d.card));
      expectRefused(8, E.decideSort(s, i, i), null);
    }
    expect(s).toMatchObject({ complete: true, phase: PH.done });
    promptNow(s, null);
  });
});
