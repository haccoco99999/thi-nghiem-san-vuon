import { describe, expect, it } from 'vitest';
import { Clock, Timeline, progress } from '../../src/lib/core/clock';

/** a stage clock the test moves by hand */
function stage(h = 0) {
  const s = { h, now: () => s.h };
  return s;
}

describe('Clock', () => {
  it('pauses and resumes without a jump, and still reads the time before the pause', () => {
    const c = new Clock(10);
    expect(c.at(12)).toBe(2);
    c.setRate(0, 13);
    expect(c.at(20)).toBe(3);
    c.setRate(1, 25);
    expect(c.at(25)).toBe(3);
    expect(c.at(27)).toBe(5);
    // the kit can ask for a moment before the pause (several samples of one frame)
    expect(c.at(12.5)).toBe(2.5);
    // never before the experiment started
    expect(c.at(5)).toBe(0);
  });

  it('keeps a bounded history', () => {
    const c = new Clock(0);
    for (let i = 1; i <= 40; i++) c.setRate(i % 2 ? 0 : 1, i);
    expect((c as any).segs.length).toBeLessThanOrEqual(12);
    // ran during [0, 1], [2, 3] … [38, 39], and again from 40: dropping old pieces loses no time
    expect(c.at(40)).toBe(20);
    expect(c.at(40.5)).toBe(20.5);
  });
});

describe('Timeline', () => {
  it('runs effects in time order, then in the order they were added, and only once', () => {
    const s = stage(0), tl = new Timeline(s.now), log: string[] = [];
    tl.when(2, () => log.push('b'));
    tl.when(1, () => log.push('a'));
    tl.when(2, () => log.push('c'));
    s.h = 1.5;
    expect(tl.tick()).toBe(true);
    expect(log).toEqual(['a']);
    s.h = 3;
    // an effect may add another one that is already due: it runs in the same tick
    tl.when(2.5, () => tl.when(2.6, () => log.push('e')));
    expect(tl.tick()).toBe(false);
    expect(log).toEqual(['a', 'b', 'c', 'e']);
    tl.tick();
    expect(log).toEqual(['a', 'b', 'c', 'e']);
  });

  it('places events on experiment time and stops them while paused', () => {
    const s = stage(100), tl = new Timeline(s.now);
    s.h = 101;
    const ev = tl.add('water', { soil: 'wet' }, 2, 0.5);
    expect(ev.t0).toBe(1.5);
    expect(tl.busy(tl.now)).toBe(true); // set to start a moment later: it counts already
    s.h = 102.5;
    expect(progress(ev, tl.now)).toBeCloseTo(0.5);
    tl.pause();
    s.h = 200;
    expect(progress(ev, tl.now)).toBeCloseTo(0.5);
    tl.resume();
    s.h = 201;
    expect(progress(ev, tl.now)).toBe(1);
    expect(tl.busy(tl.now)).toBe(false);
    expect(tl.end).toBe(3.5);
  });

  it('finds the last event of a type that has started by a time', () => {
    const s = stage(0), tl = new Timeline(s.now);
    const a = tl.add('tool', 1, 1);
    const b = tl.add('tool', 2, 1, 5);
    tl.add('pot', 3, 1);
    expect(tl.last('tool', 2)).toBe(a);
    expect(tl.last('tool', 6)).toBe(b);
    expect(tl.last('tool')).toBe(b);
    expect(tl.last('tool', -1)).toBeUndefined();
    expect(tl.all('tool')).toEqual([a, b]);
  });

  it('clear() drops events and effects and starts a fresh clock', () => {
    const s = stage(0), tl = new Timeline(s.now);
    let ran = false;
    tl.add('x', null, 4);
    tl.when(1, () => (ran = true));
    s.h = 0.5;
    tl.pause();
    s.h = 10;
    tl.clear();
    expect(tl.now).toBe(0);
    expect(tl.paused).toBe(false);
    expect(tl.events).toEqual([]);
    s.h = 12;
    expect(tl.tick()).toBe(false);
    expect(ran).toBe(false);
  });
});

describe('progress', () => {
  it('is 0 before, 1 after, and a step for an instant event', () => {
    const ev = { id: 1, type: 'x', t0: 2, dur: 4, data: null };
    expect(progress(ev, 1)).toBe(0);
    expect(progress(ev, 4)).toBe(0.5);
    expect(progress(ev, 9)).toBe(1);
    expect(progress({ ...ev, dur: 0 }, 1.99)).toBe(0);
    expect(progress({ ...ev, dur: 0 }, 2)).toBe(1);
    expect(progress(undefined, 5)).toBe(0);
  });
});
