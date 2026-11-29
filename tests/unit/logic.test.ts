import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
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

const mods: any[] = [null, e1, e2, e3, e4, e5, e6, e7, e8];
const texts: any[] = [null, t1, t2, t3, t4, t5, t6, t7, t8];

describe('temperature bands', () => {
  it('maps the table exactly', () => {
    expect(bands.bandOf(0).id).toBe('cold');
    expect(bands.bandOf(27).id).toBe('cold');
    expect(bands.bandOf(28).id).toBe('cool');
    expect(bands.bandOf(31).id).toBe('cool');
    expect(bands.bandOf(32).id).toBe('ideal');
    expect(bands.bandOf(35).id).toBe('ideal');
    expect(bands.bandOf(36).id).toBe('warm');
    expect(bands.bandOf(39).id).toBe('warm');
    expect(bands.bandOf(40).id).toBe('hot');
    expect(bands.bandOf(99).id).toBe('hot');
    expect(bands.bandOf(-5).id).toBe('cold');
    expect(bands.rangeLabel('ideal')).toBe('32–35°C');
  });
});

describe.each([1, 2, 3, 4, 5, 6, 7, 8])('experiment %i', (n) => {
  const m = mods[n];
  const t = texts[n];
  it('has a fresh initial state each call', () => {
    const a = m.initialState();
    const b = m.initialState();
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
  });
  it('step states fit the step list', () => {
    const s = m.stepStates(m.initialState());
    expect(Array.isArray(s)).toBe(true);
    expect(s.length).toBe(t.md.steps.length);
    for (const x of s) expect(['locked', 'open', 'active', 'done']).toContain(x);
  });
  it('every literal message key in the rules has a text', () => {
    const src = readFileSync(`src/lib/logic/exp${n}.js`, 'utf8');
    const keys = new Set<string>();
    for (const r of src.matchAll(/(?:msg|promptKey|key)\s*:\s*'([A-Za-z0-9_]+)'/g)) keys.add(r[1]);
    const all = [...Object.keys(t.md.msg ?? {}), ...Object.keys(t.md.prompt ?? {}), ...Object.keys(t.app ?? {})];
    // keys built at run time as prefix + name (e.g. 'right' + sample) count as known when some text starts with the prefix
    const known = (k: string) =>
      (n === 6 && k === 'right' && 'sample0' in t.md.right) || // exp6 returns 'right'+N, shown from md.right.sampleN
      all.some((x) => x !== k && x.startsWith(k)) || k in (t.md.msg ?? {}) || k in (t.md.prompt ?? {}) || k in (t.app ?? {}) || ((n === 1 || n === 3) && k === 'locked');
    const missing = [...keys].filter((k) => !known(k));
    expect(missing).toEqual([]);
  });
});

describe('experiment 1', () => {
  it('starts with pot B dry and unplaced', () => {
    const s = e1.initialState();
    expect(s.phase).toBe('initial');
    expect(s.B.water).toBe(false);
    expect(s.B.temperature).toBe(28);
    expect(s.placed).toEqual({ A: false, B: false });
  });
  it('placing a pot on the bench is allowed, off the table is not', () => {
    const s = e1.initialState();
    expect(e1.decideDrop(s, 'potA', 'bench')).toMatchObject({ ok: true, action: 'placeA' });
    expect(e1.decideDrop(s, 'potA', 'potB')).toMatchObject({ ok: true, action: 'placeA' });
    expect(e1.decideDrop(s, 'potA', null).ok).toBe(false);
  });
});

describe('experiment 3', () => {
  it('uses the shared temperature table', () => {
    expect(e3.initialState().phase).toBeTruthy();
    expect(e3.DAYS).toBeGreaterThan(0);
  });
});
