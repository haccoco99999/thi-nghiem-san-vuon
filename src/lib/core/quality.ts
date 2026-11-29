// Quality per device class (PERFORMANCE, RENDERING TECHNOLOGY): the pixel budget, MSAA, how many extra samples a
// still frame gets, the shadow map sizes, and whether camera moves are cranes or short fades. Pure functions, so they
// are unit-tested (tests/unit/quality.test.ts); the stage host (stage-host.ts) applies them.

export type Tier = 'slow' | 'phone' | 'computer';
export type Quality = {
  tier: Tier;
  /** the most pixels the stage may have: CSS size × device pixel ratio is scaled down to fit */
  budget: number;
  /** the highest device pixel ratio used */
  maxDpr: number;
  /** 4× MSAA on the kit's scene target (the kit turns it off when a stage is created with 8 samples or more) */
  msaa: boolean;
  /** extra samples a still frame gets, a few per animation frame (0: never) */
  refine: number;
  sunMap: number;
  skyMap: number;
  /** camera moves become short fades (a software renderer cannot draw a smooth crane) */
  fades: boolean;
};

export const QUALITY: Record<Tier, Quality> = {
  computer: { tier: 'computer', budget: 2.0e6, maxDpr: 2, msaa: true, refine: 32, sunMap: 2048, skyMap: 1024, fades: false },
  phone: { tier: 'phone', budget: 0.9e6, maxDpr: 2, msaa: true, refine: 16, sunMap: 1024, skyMap: 512, fades: false },
  slow: { tier: 'slow', budget: 0.3e6, maxDpr: 1, msaa: false, refine: 0, sunMap: 1024, skyMap: 512, fades: true },
};
/** below this the picture gets too coarse to read; quality is not lowered further */
export const MIN_BUDGET = 0.15e6;

export type Device = { software: boolean; coarse: boolean; cores?: number; memory?: number; saveData?: boolean };

/** this browser's device, from the GPU probe (gpu.ts) and what the browser tells */
export function deviceOf(gpu: { software: boolean }): Device {
  const nav: any = typeof navigator !== 'undefined' ? navigator : {};
  return {
    software: gpu.software,
    coarse: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches,
    cores: nav.hardwareConcurrency, memory: nav.deviceMemory, saveData: !!nav.connection?.saveData,
  };
}

/** Software renderers and very small devices are slow; touch-first devices (phones and tablets) get the phone budget. */
export function pickTier(d: Device): Tier {
  if (d.software || (d.cores ?? 4) <= 2 || (d.memory ?? 4) < 2) return 'slow';
  return d.coarse ? 'phone' : 'computer';
}

/** the live 3D garden on the home page: only on a real GPU with some headroom, and never when data is to be saved */
export const liveGardenAllowed = (d: Device) => !d.software && !d.saveData && (d.cores ?? 4) >= 4 && (d.memory ?? 4) >= 4;

export type Size = { w: number; h: number };

/** the stage's pixel size: CSS size × device pixel ratio, capped by the budget (same aspect ratio) */
export function renderSize(cssW: number, cssH: number, dpr: number, q: Pick<Quality, 'budget' | 'maxDpr'>): Size {
  const d = Math.max(0.5, Math.min(dpr || 1, q.maxDpr));
  const w = Math.max(1, cssW) * d, h = Math.max(1, cssH) * d;
  const k = Math.min(1, Math.sqrt(q.budget / (w * h)));
  return { w: Math.max(16, Math.round(w * k)), h: Math.max(16, Math.round(h * k)) };
}

/**
 * The kit fixes the size when a stage is created. Between creations the canvas is stretched by CSS (the camera's
 * aspect follows the CSS box, so nothing looks squashed); create it again when the orientation flips or a side is
 * off by more than `tol`.
 */
export function needsRecreate(cur: Size, want: Size, tol = 0.25): boolean {
  if (cur.w >= cur.h !== want.w >= want.h) return true;
  const lim = Math.log(1 + tol);
  return Math.abs(Math.log(want.w / cur.w)) > lim || Math.abs(Math.log(want.h / cur.h)) > lim;
}

/** one step down when frames stay slow: half the pixels and fewer extra samples, then the slow tier; null at the end */
export function lower(q: Quality): Quality | null {
  if (q.budget <= MIN_BUDGET) return null;
  const budget = Math.max(MIN_BUDGET, Math.round(q.budget / 2));
  if (q.tier === 'slow' || budget <= QUALITY.slow.budget) return { ...QUALITY.slow, budget };
  return { ...q, budget, refine: Math.max(8, q.refine >> 1), sunMap: Math.max(1024, q.sunMap >> 1), skyMap: Math.max(512, q.skyMap >> 1) };
}

/** Watches the time between moving frames and says when they have been too slow for long enough to lower quality. */
export class Pace {
  private slow = 0;
  constructor(private limit = 50, private need = 24) {}
  /** dt: milliseconds between two moving frames; true means "lower the quality now" */
  add(dt: number): boolean {
    if (!(dt > 0) || dt > 400) return false;               // a hiccup (tab switch, a compile), not the device's pace
    this.slow = dt > this.limit ? this.slow + 1 : Math.max(0, this.slow - 2);
    if (this.slow < this.need) return false;
    this.slow = 0;
    return true;
  }
  reset() { this.slow = 0; }
}

/** how many refinement passes to draw in the next frame, from the last frame's interval (ms) */
export function passesPerFrame(cur: number, dt: number, max = 4): number {
  if (dt > 24) return Math.max(1, cur - 1);
  if (dt < 18) return Math.min(max, cur + 1);
  return cur;
}
