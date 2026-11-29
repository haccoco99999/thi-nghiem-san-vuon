// Experiment 4: the pure parts of the lab screen (src/lib/experiments/exp4): how zones map to the logic's words,
// that the drop zones hold the places they stand for, that the progress bar follows the logic through a whole play
// in either order, and that every message key the screen can meet resolves to a text of APPENDIX B.
import { describe, it, expect } from 'vitest';
import * as L from '../../src/lib/logic/exp4.js';
import TEXT from '../../src/lib/content/exp4';
import { resolveMsg } from '../../src/lib/core/messages';
import { ENV, MOLS, NEAR, TABLE, bowlBox, gasTo, isMol, magLabel, toSteps, toolZone, trayBox } from '../../src/lib/experiments/exp4/lab.svelte';
import { BOWL_AT, DROP_AT, EAT, DRINK, FOOD_AT, HOME, LUNG, MOL_AT, NOSE, PUDDLE_AT, SIDE, ratBox } from '../../src/lib/experiments/exp4/scene';
import type { Box } from '../../src/lib/world/pick';

const md = TEXT.md;
type S = ReturnType<typeof L.initialState>;
const inside = ([lo, hi]: Box, p: number[]) => p.every((v, i) => v >= lo[i] && v <= hi[i]);
const resolves = (key: string | null | undefined) => key == null || resolveMsg(4, TEXT, key) != null;

describe('exp4: zones → the logic', () => {
  it('names the molecules and where they go', () => {
    expect(isMol('o2') && isMol('co2air') && isMol('co2')).toBe(true);
    expect(isMol('food') || isMol('mouse')).toBe(false);
    expect([gasTo('body'), gasTo('env'), gasTo(null), gasTo('table')]).toEqual(['body', 'env', 'off', 'off']);
    expect(MOLS.co2).toEqual({ gas: 'co2', from: 'lungs' });
  });
  it('treats the tray and the bowl as next to the rat', () => {
    expect([toolZone('tray'), toolZone('bowl'), toolZone('near'), toolZone('table'), toolZone('mouse'), toolZone(null), toolZone('env')])
      .toEqual(['near', 'near', 'near', 'table', 'mouse', null, null]);
  });
  it('labels the close-up: the lungs wherever it looks while the rat is see-through', () => {
    expect(magLabel('mouse', true)).toBe(md.labels.lungs);
    expect(magLabel('near', true)).toBe(md.labels.lungs);
    expect(magLabel('table', true)).toBe(md.labels.lungs);
    expect(magLabel('mouse', false)).toBeNull();
    expect(magLabel('near', false)).toBeNull();
    expect(magLabel('tray', false)).toBe(md.labels.food);
    expect(magLabel('bowl', true)).toBe(md.labels.water);
  });
});

describe('exp4: the drop zones hold their places', () => {
  it('the side-on rat holds its nose and lungs, the air does not', () => {
    const body = ratBox(SIDE);
    expect(inside(body, NOSE)).toBe(true);
    expect(inside(body, LUNG)).toBe(true);
    expect(inside(body, MOL_AT.co2)).toBe(true);
    expect(inside(body, MOL_AT.o2)).toBe(false);
    expect(inside(body, MOL_AT.co2air)).toBe(false);
    for (const p of [MOL_AT.o2, MOL_AT.co2air]) expect(inside(ENV, p)).toBe(true);
  });
  it('the tray and the bowl stand next to the rat, on the table; the waste stays on the table', () => {
    for (const p of [FOOD_AT, BOWL_AT]) expect(inside(NEAR, p) && inside(TABLE, p)).toBe(true);
    expect(inside(trayBox, FOOD_AT) && inside(bowlBox, BOWL_AT)).toBe(true);
    for (const p of [DROP_AT, PUDDLE_AT]) expect(inside(TABLE, p)).toBe(true);
    // the rat at the tray or the bowl does not stand in them
    for (const [pose, b] of [[EAT, trayBox], [DRINK, bowlBox]] as const) expect(inside(b, [pose.x, b[0][1] + 0.01, pose.z])).toBe(false);
    expect(inside(NEAR, [HOME.x, NEAR[0][1] + 0.01, HOME.z])).toBe(true);
  });
});

/** the lab's order of calls for a topic (lab.svelte.ts), checking each answer */
function playAir(s: S) {
  L.selectTopic(s, 'air');
  expect(L.decideGas(s, 'co2', 'env', 'body').msg).toBe('o2Task');
  expect(L.decideGas(s, 'o2', 'env', 'body').ok).toBe(true);
  L.applyGas(s);
  expect(L.decideGas(s, 'co2', 'lungs', 'body').msg).toBe('co2Wrong');
  expect(L.decideGas(s, 'o2', 'env', 'body').msg).toBe('co2Task');
  expect(L.decideGas(s, 'co2', 'lungs', 'env').ok).toBe(true);
  return L.applyGas(s);
}
function playWfw(s: S) {
  L.selectTopic(s, 'wfw');
  expect(L.decideTool(s, 'water', 'near').msg).toBe('foodTask');
  expect(L.decideTool(s, 'food', 'table').msg).toBe('foodOff');
  L.applyTool(s, L.decideTool(s, 'food', 'near').action);
  expect(L.decideTool(s, 'water', 'table').msg).toBe('waterOff');
  L.applyTool(s, L.decideTool(s, 'water', 'near').action);
  expect(L.markDigested(s)).toBe(true);
  L.applyExcrete(s, 'waste');
  return L.applyExcrete(s, 'urine');
}

describe('exp4: the progress bar follows the logic', () => {
  it('air first: CHUỘT, then LẤY VÀO opens with O₂, SỬ DỤNG after the time passes, THẢI RA at the end', () => {
    const s = L.initialState();
    expect(toSteps(s)).toEqual(['active', 'locked', 'locked', 'locked']);
    L.applyTool(s, L.decideTool(s, 'mouse', 'table').action);
    expect(toSteps(s)).toEqual(['done', 'open', 'locked', 'open']);
    expect(playAir(s).airDone).toBe(true);
    expect(toSteps(s)).toEqual(['done', 'active', 'locked', 'active']);
    expect(playWfw(s).finished).toBe(true);
    expect(toSteps(s)).toEqual(['done', 'done', 'done', 'done']);
    expect(s.finished).toBe(true);
  });
  it('food and water first: SỬ DỤNG waits for the O₂ (HANDOFF, item 4)', () => {
    const s = L.initialState();
    L.applyTool(s, 'place');
    expect(playWfw(s).finished).toBe(false);
    expect(toSteps(s)).toEqual(['done', 'active', 'locked', 'active']);
    expect(L.nextTopic(s)).toBe('air');
    expect(playAir(s).finished).toBe(true);
    expect(toSteps(s)).toEqual(['done', 'done', 'done', 'done']);
  });
});

describe('exp4: every message key the screen meets has its text', () => {
  const gases = [['o2', 'env'], ['co2', 'env'], ['co2', 'lungs']] as const;
  const tos = ['body', 'env', 'off'] as const;
  const tools = ['mouse', 'food', 'water', 'magnifier'] as const;
  const zones = ['table', 'near', 'mouse', null] as const;
  /** every answer the logic can give in state s */
  function keysOf(s: S) {
    const keys: (string | null | undefined)[] = [...(L.promptKeys(s) as string[])];
    for (const [g, f] of gases) for (const t of tos) keys.push(L.decideGas(s, g, f, t).msg);
    for (const tool of tools) for (const z of zones) keys.push(L.decideTool(s, tool, z).msg);
    for (const k of ['waste', 'urine']) for (const a of ['in', 'out']) keys.push(L.decideExcrete(s, k, a).msg);
    return keys;
  }
  it('in every state of both orders of play', () => {
    const seen = new Set<string>();
    for (const order of [['air', 'wfw'], ['wfw', 'air']]) {
      const s = L.initialState();
      const check = () => keysOf(s).forEach((k) => { if (k) seen.add(k); expect(resolves(k), String(k)).toBe(true); });
      check();
      L.applyTool(s, 'place');
      check();
      for (const topic of order) {
        L.selectTopic(s, topic);
        check();
        if (topic === 'air') { L.applyGas(s); check(); L.applyGas(s); check(); }
        else {
          for (const a of ['food', 'water']) { L.applyTool(s, a); check(); }
          L.markDigested(s); check();
          L.applyExcrete(s, 'waste'); check();
          L.applyExcrete(s, 'urine'); check();
        }
      }
    }
    // the run-time keys (the logic builds wasteWrong / urineWrong from the kind)
    for (const k of ['mouseOff', 'mouseFirst', 'magOff', 'chooseWfw', 'foodOff', 'waterOff', 'foodTask', 'waterTask', 'o2Task', 'co2Ask', 'co2Task', 'co2Wrong', 'wasteWrong', 'urineWrong'])
      expect(seen.has(k) || resolves(k), k).toBe(true);
    expect([...seen].sort()).toEqual(expect.arrayContaining(['chooseWfw', 'co2Task', 'co2Wrong', 'foodOff', 'foodTask', 'magOff', 'mouseFirst', 'mouseOff', 'o2Task', 'waterOff', 'wasteWrong', 'urineWrong']));
  });
  it('the logic key o2Wrong (unreachable here: the only O₂ comes from the air) still has a text', () => {
    expect(resolves('o2Wrong')).toBe(true);
  });
});
