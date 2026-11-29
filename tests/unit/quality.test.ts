import { describe, expect, it } from 'vitest';
import { QUALITY, MIN_BUDGET, pickTier, liveGardenAllowed, renderSize, needsRecreate, lower, Pace, passesPerFrame, type Quality } from '../../src/lib/core/quality';
import { isSoftware } from '../../src/lib/core/gpu';

const gpu = { software: false, coarse: false, cores: 8, memory: 8 };

describe('device tiers', () => {
  it('sends software renderers and very small devices to the slow tier', () => {
    expect(pickTier({ ...gpu, software: true })).toBe('slow');
    expect(pickTier({ ...gpu, cores: 2 })).toBe('slow');
    expect(pickTier({ ...gpu, memory: 1 })).toBe('slow');
  });
  it('gives touch-first devices the phone tier and the rest the computer tier', () => {
    expect(pickTier({ ...gpu, coarse: true })).toBe('phone');
    expect(pickTier(gpu)).toBe('computer');
    expect(pickTier({ software: false, coarse: false })).toBe('computer');      // browsers that hide cores and memory
  });
  it('allows the home page live garden only on a real GPU with headroom and no data saving', () => {
    expect(liveGardenAllowed(gpu)).toBe(true);
    expect(liveGardenAllowed({ ...gpu, software: true })).toBe(false);
    expect(liveGardenAllowed({ ...gpu, saveData: true })).toBe(false);
    expect(liveGardenAllowed({ ...gpu, cores: 2 })).toBe(false);
  });
  it('recognises software rasterisers by their renderer name', () => {
    for (const r of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0)'])
      expect(isSoftware(r)).toBe(true);
    for (const r of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Apple GPU', 'Mali-G78', 'Adreno (TM) 640'])
      expect(isSoftware(r)).toBe(false);
  });
});

describe('renderSize', () => {
  it('caps the pixels at the budget and keeps the aspect ratio', () => {
    const s = renderSize(1920, 1080, 2, QUALITY.computer);
    expect(s.w * s.h).toBeLessThanOrEqual(QUALITY.computer.budget * 1.01);
    expect(s.w / s.h).toBeCloseTo(16 / 9, 2);
  });
  it('never goes past the tier\'s pixel ratio, and never scales a small stage up', () => {
    expect(renderSize(400, 300, 3, QUALITY.slow)).toEqual({ w: 400, h: 300 });
    expect(renderSize(400, 300, 2, QUALITY.computer)).toEqual({ w: 800, h: 600 });
  });
});

describe('needsRecreate', () => {
  it('rebuilds when the orientation flips or a side is far off, not for small changes', () => {
    expect(needsRecreate({ w: 1280, h: 720 }, { w: 720, h: 1280 })).toBe(true);
    expect(needsRecreate({ w: 1280, h: 720 }, { w: 1300, h: 700 })).toBe(false);
    expect(needsRecreate({ w: 1280, h: 720 }, { w: 1280, h: 400 })).toBe(true);
  });
});

describe('lower', () => {
  it('steps down to the slow tier and then stops at the smallest budget', () => {
    let q: Quality | null = QUALITY.computer;
    const tiers: string[] = [];
    for (let i = 0; i < 20 && q; i++) { tiers.push(q.tier); q = lower(q); }
    expect(q).toBeNull();
    expect(tiers[0]).toBe('computer');
    expect(tiers.at(-1)).toBe('slow');
    expect(tiers.length).toBeLessThan(10);
    expect(lower({ ...QUALITY.slow, budget: MIN_BUDGET })).toBeNull();
  });
  it('halves the pixels and keeps some refinement while above the slow tier', () => {
    const q = lower(QUALITY.computer)!;
    expect(q.budget).toBe(QUALITY.computer.budget / 2);
    expect(q.refine).toBeGreaterThanOrEqual(8);
    expect(q.fades).toBe(false);
  });
});

describe('Pace', () => {
  it('asks for lower quality only after a run of slow frames', () => {
    const p = new Pace(50, 24);
    for (let i = 0; i < 23; i++) expect(p.add(70)).toBe(false);
    expect(p.add(70)).toBe(true);
    expect(p.add(70)).toBe(false);          // counting starts again
  });
  it('forgives a few slow frames among fast ones and ignores hiccups', () => {
    const p = new Pace(50, 24);
    for (let i = 0; i < 200; i++) expect(p.add(i % 3 === 0 ? 70 : 16)).toBe(false);
    for (let i = 0; i < 100; i++) expect(p.add(900)).toBe(false);
  });
});

describe('passesPerFrame', () => {
  it('adds passes while frames are quick and drops them when slow, within 1..max', () => {
    expect(passesPerFrame(1, 10)).toBe(2);
    expect(passesPerFrame(4, 10)).toBe(4);
    expect(passesPerFrame(3, 40)).toBe(2);
    expect(passesPerFrame(1, 40)).toBe(1);
    expect(passesPerFrame(2, 20)).toBe(2);
  });
});
