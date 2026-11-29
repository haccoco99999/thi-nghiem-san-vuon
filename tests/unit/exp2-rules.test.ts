// Experiment 2's pure rules (src/lib/experiments/exp2/rules.ts, models.ts, scene.ts): every message key the logic
// builds at run time leads to a text, the places each thing can go include the one the logic wants, the molecules the
// student can drag always include the one the task asks for, the task sentence follows the play, and the scene reads
// the latest event even when an event was added with a delay.
import { describe, it, expect } from 'vitest';
import TEXT from '../../src/lib/content/exp2';
import * as L from '../../src/lib/logic/exp2.js';
import { lookupKey } from '../../src/lib/core/messages';
import {
  RUNTIME_KEYS, draggableGases, gasId, initialState, magKey, nextText, parseGas, rightKey, taskText, zoneIds, doneCount,
  type State,
} from '../../src/lib/experiments/exp2/rules';
import { CLOSE_AT, FRESH, gasPoint, leafCentre, CLOSE_LEAF } from '../../src/lib/experiments/exp2/models';
import { lastEv, lookAt, FIRST_LOOK } from '../../src/lib/experiments/exp2/scene';

const md = TEXT.md, app = TEXT.app;
const GASES = ['o2', 'co2'] as const, WHERE = ['env', 'leaf', 'off'] as const;
const TOOLS = ['pot', 'water', 'minerals', 'magnifier', 'box', 'nothing'] as const;
const ZONES = ['table', 'plant', 'leaf', 'stem', 'soil', null] as const;
const clone = (s: State) => JSON.parse(JSON.stringify(s)) as State;

/** every state the screen can reach, by every choice and move the screen offers (breadth first, bounded) */
function reachable(): State[] {
  const seen = new Map<string, State>(), queue = [initialState()];
  while (queue.length && seen.size < 5000) {
    const s = queue.shift()!, key = JSON.stringify(s);
    if (seen.has(key)) continue;
    seen.set(key, s);
    const next: State[] = [];
    for (const t of ['air', 'water']) { const c = clone(s); if (L.topicState(c, t) !== 'locked' && L.topicState(c, t) !== 'done' && L.selectTopic(c, t)) { L.liftBox(c); next.push(c); } }
    for (const p of ['resp', 'photo']) { const c = clone(s); if (L.selectProcess(c, p)) next.push(c); }
    for (const p of ['water', 'minerals']) { const c = clone(s); if (L.selectPart(c, p)) next.push(c); }
    for (const g of GASES) for (const f of ['env', 'leaf'] as const) for (const w of WHERE) {
      const c = clone(s), d = L.decideGas(c, g, f, w);
      if (d.ok) { L.applyGas(c); next.push(c); }
    }
    for (const tool of TOOLS) for (const z of ZONES) {
      const c = clone(s), d = L.decideTool(c, tool, z) as { ok: boolean; action?: string };
      if (d.ok && d.action && d.action !== 'magnify') { L.applyTool(c, d.action); next.push(c); }
    }
    { const c = clone(s); if (L.liftBox(c)) next.push(c); }
    queue.push(...next);
  }
  return [...seen.values()];
}
const STATES = reachable();

describe('Experiment 2 – the keys built at run time', () => {
  it('every key of the list leads to a text (md.msg, then md.prompt, then app)', () => {
    for (const k of RUNTIME_KEYS) expect(lookupKey(2, TEXT, k), k).toBeTypeOf('string');
  });
  it('every key the logic answers in any reachable state is in the list and leads to a text', () => {
    expect(STATES.length).toBeGreaterThan(50);
    const keys = new Set<string>();
    for (const s of STATES) {
      const p = L.promptKey(s);
      if (p) keys.add(p);
      for (const g of GASES) for (const f of ['env', 'leaf'] as const) for (const w of WHERE) {
        const d = L.decideGas(clone(s), g, f, w) as { msg?: string | null };
        if (d.msg) keys.add(d.msg);
      }
      for (const tool of TOOLS) for (const z of ZONES) {
        const d = L.decideTool(clone(s), tool, z) as { msg?: string | null };
        if (d.msg) keys.add(d.msg);
      }
    }
    for (const k of keys) {
      expect(RUNTIME_KEYS, k).toContain(k);
      expect(lookupKey(2, TEXT, k), k).toBeTypeOf('string');
    }
    // the wrong moves of both processes are among them
    for (const k of ['respWrongIn', 'respWrongOut', 'photoWrongIn', 'photoWrongOut', 'waterWrong', 'mineralsWrong', 'potOff']) expect(keys).toContain(k);
  });
  it('the texts of a right move and of the magnifier exist', () => {
    for (const p of ['resp', 'photo'] as const) for (const st of [0, 1]) {
      expect(md.right[rightKey(p, st)].arrow).toBeTypeOf('string');
      expect(md.right[rightKey(p, st)].text).toBeTypeOf('string');
    }
    expect(rightKey('resp', 0)).toBe('respIn');
    expect(rightKey('photo', 1)).toBe('photoOut');
    for (const t of ['leaf', 'stem', 'soil'] as const) expect(app[magKey(t)]).toBeTypeOf('string');
  });
});

describe('Experiment 2 – molecules and places', () => {
  it('a molecule id says its gas and where it is', () => {
    expect(parseGas(gasId('co2', 'leaf'))).toEqual({ gas: 'co2', from: 'leaf' });
    expect(parseGas('water')).toBeNull();
    expect(parseGas('o2-sky')).toBeNull();
  });
  it('the move the logic wants is always one the screen offers: its molecule can be dragged, its place is a zone', () => {
    let checked = 0;
    for (const s of STATES) {
      const m = L.currentMove(s) as { gas: string; from: string; to: string } | null;
      if (!s.process || !m) continue;
      const id = gasId(m.gas as 'o2', m.from as 'env');
      expect(draggableGases(s)).toContain(id);
      expect(zoneIds(id, s.placed)).toContain(m.to);
      checked++;
    }
    expect(checked).toBeGreaterThan(4);
  });
  it('each tool can reach a place where the logic takes it', () => {
    for (const s of STATES) for (const tool of TOOLS.slice(0, 5)) {
      const ok = ZONES.filter((z) => z && (L.decideTool(clone(s), tool, z) as { ok: boolean }).ok);
      if (ok.length) expect(zoneIds(tool, s.placed).some((z) => ok.includes(z as 'table')), `${tool}: ${ok.join(', ')}`).toBe(true);
    }
  });
  it('before the pot is on the table every card goes only to the table (the logic says potOff)', () => {
    for (const t of TOOLS.slice(0, 5)) expect(zoneIds(t, false)).toEqual(['table']);
    expect(zoneIds('box', true)).toEqual(['plant', 'table']);
    expect(zoneIds('water', true)).toEqual(['leaf', 'stem', 'soil', 'table']);
  });
  it('the molecules of the close-up sit in their places: in the leaf, or out in the air around it', () => {
    for (let f = 0; f < FRESH.length; f++) {
      const c = leafCentre(CLOSE_LEAF, FRESH[f]);
      for (const g of GASES) {
        const inLeaf = gasPoint(`${g}-leaf`, f), out = gasPoint(`${g}-env`, f);
        expect(Math.hypot(inLeaf[0] - c[0], inLeaf[2] - c[2])).toBeLessThan(0.05);
        const d = Math.hypot(out[0] - CLOSE_AT[0], out[2] - CLOSE_AT[2]);
        expect(d).toBeGreaterThan(0.1);
        expect(d).toBeLessThan(0.25);
      }
    }
  });
});

describe('Experiment 2 – the task sentence along the play', () => {
  it('follows a whole play, gases first', () => {
    const s = initialState(), seen: string[] = [taskText(s)];
    L.decideTool(s, 'pot', 'table');
    L.applyTool(s, 'place');
    seen.push(taskText(s));
    L.selectTopic(s, 'air');
    seen.push(taskText(s));
    for (const p of ['resp', 'photo']) {
      L.selectProcess(s, p);
      seen.push(taskText(s));
      for (let i = 0; i < 2; i++) {
        const m = L.currentMove(s);
        expect(L.decideGas(s, m.gas, m.from, m.to).ok).toBe(true);
        L.applyGas(s);
        seen.push(taskText(s));
      }
    }
    expect(nextText(s)).toBe(md.airDone.next);
    L.selectTopic(s, 'water');
    seen.push(taskText(s));
    L.selectPart(s, 'water');
    seen.push(taskText(s));
    L.applyTool(s, 'water');
    seen.push(taskText(s));
    L.selectPart(s, 'minerals');
    seen.push(taskText(s));
    L.applyTool(s, 'minerals');
    seen.push(taskText(s));
    expect(doneCount(s)).toBe(4);
    expect(seen).toEqual([
      md.msg.potOff, md.placed, app.chooseProcess,
      md.prompt.respPrompt1, md.prompt.respPrompt2, app.chooseProcess,
      md.prompt.photoPrompt1, md.prompt.photoPrompt2, md.airDone.next,
      md.wm.intro, md.wm.waterPrompt, app.waterDoneNext, md.wm.mineralsPrompt, md.finish.title,
    ]);
  });
  it('water and minerals first: the next topic is the gases', () => {
    const s = initialState();
    L.applyTool(s, 'place');
    L.selectTopic(s, 'water');
    L.selectPart(s, 'minerals');
    L.applyTool(s, 'minerals');
    expect(taskText(s)).toBe(app.mineralsDoneNext);
    L.selectPart(s, 'water');
    L.applyTool(s, 'water');
    expect(nextText(s)).toBe(app.nextAir);
    expect(taskText(s)).toBe(app.nextAir);
  });
  it('the progress steps and the plant’s look follow the parts done: paler before, fresh at the end', () => {
    const s = initialState(), steps = [L.stepStates(s)], looks = [FRESH[doneCount(s)]];
    const mark = () => { steps.push(L.stepStates(s)); looks.push(FRESH[doneCount(s)]); };
    L.applyTool(s, 'place');
    mark();
    L.selectTopic(s, 'water');
    L.selectPart(s, 'water');
    L.applyTool(s, 'water');
    mark();
    L.selectPart(s, 'minerals');
    L.applyTool(s, 'minerals');
    mark();
    L.selectTopic(s, 'air');
    for (const p of ['resp', 'photo']) {
      L.selectProcess(s, p);
      for (let i = 0; i < 2; i++) {
        const m = L.currentMove(s);
        L.decideGas(s, m.gas, m.from, m.to);
        L.applyGas(s);
      }
      mark();
    }
    expect(steps.map((x) => x[0])).toEqual(['active', 'done', 'done', 'done', 'done', 'done']);
    expect(steps[0].slice(1)).toEqual(['locked', 'locked', 'locked']);
    expect(steps[3][2]).toBe('done');
    expect(steps[5]).toEqual(['done', 'done', 'done', 'done']);
    expect(looks[0]).toBe(FRESH[0]);
    expect(looks.at(-1)).toBe(1);
    for (let i = 1; i < looks.length; i++) expect(looks[i]).toBeGreaterThanOrEqual(looks[i - 1]);
    expect(new Set(looks).size).toBe(FRESH.length);
  });
});

describe('Experiment 2 – the scene reads the timeline', () => {
  const ev = (type: string, t0: number, dur: number, data: unknown) => ({ type, t0, dur, data });
  it('the latest event that has started, even one added earlier with a delay', () => {
    const tl = { events: [ev('box', 5, 1, { on: true }), ev('box', 2, 1, { on: false })] } as any;
    expect(lastEv(tl, 'box', 4)?.t0).toBe(2);
    expect(lastEv(tl, 'box', 6)?.t0).toBe(5);
    expect(lastEv(tl, 'box', 1)).toBeUndefined();
  });
  it('the look at a time, the one before it and how far the change has come', () => {
    const a = { ...FIRST_LOOK, view: 'leaf' }, b = { ...FIRST_LOOK, view: 'root' };
    const tl = { events: [ev('look', 1, 1, a), ev('look', 3, 2, b)] } as any;
    expect(lookAt(tl, 0)).toEqual({ cur: FIRST_LOOK, prev: FIRST_LOOK, k: 1 });
    const m = lookAt(tl, 4);
    expect(m.cur.view).toBe('root');
    expect(m.prev.view).toBe('leaf');
    expect(m.k).toBeCloseTo(0.5);
  });
});
