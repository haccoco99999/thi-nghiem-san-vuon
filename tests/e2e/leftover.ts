// The leftover count (CHECKS: "reset twice and compare the leftover count with a fresh start"), shared by the
// experiments' tests: what a page holds now (3D objects, GPU geometries, textures and programs, timers, animation
// frames, listeners, page nodes, WebGL contexts, sounds and the lab's own state). leftover.spec.ts shows the use:
// countLive(page) before the page loads, then count() at a fresh start and after two resets, and compare.
import { expect, type Page, type CDPSession } from '@playwright/test';

const stage = (page: Page) => page.locator('[data-stage-status]');

/** before the page's own scripts: count the timers, animation frames and WebGL contexts still alive (and turn the
 *  test hooks on) */
export async function countLive(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.__testHooks = true;
    const timeouts = new Set<number>(), intervals = new Set<number>(), frames = new Set<number>();
    const gl: WeakRef<WebGLRenderingContext | WebGL2RenderingContext>[] = [];
    const { setTimeout: st, clearTimeout: ct, setInterval: si, clearInterval: ci } = window;
    const { requestAnimationFrame: ra, cancelAnimationFrame: ca } = window;
    w.setTimeout = (fn: any, ms?: number, ...a: unknown[]) => {
      const id: number = st((...b: unknown[]) => {
        timeouts.delete(id);
        if (typeof fn === 'function') fn(...b);
      }, ms, ...a);
      timeouts.add(id);
      return id;
    };
    w.setInterval = (fn: any, ms?: number, ...a: unknown[]) => {
      const id: number = si(fn, ms, ...a);
      if (!/@vite\/client/.test(new Error().stack ?? '')) intervals.add(id);   // not the dev server's own ping
      return id;
    };
    // one pool of ids: either clear stops either kind
    w.clearTimeout = (id: number) => { timeouts.delete(id); intervals.delete(id); ct(id); };
    w.clearInterval = (id: number) => { timeouts.delete(id); intervals.delete(id); ci(id); };
    w.requestAnimationFrame = (fn: FrameRequestCallback) => {
      const id = ra((t) => {
        frames.delete(id);
        fn(t);
      });
      frames.add(id);
      return id;
    };
    w.cancelAnimationFrame = (id: number) => { frames.delete(id); ca(id); };
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...a: unknown[]) {
      const c = (getContext as any).call(this, type, ...a);
      if (c && /^webgl/.test(type) && !gl.some((r) => r.deref() === c)) gl.push(new WeakRef(c));
      return c;
    } as any;
    w.__live = () => ({
      timeouts: timeouts.size, intervals: intervals.size, frames: frames.size,
      gl: gl.filter((r) => { const c = r.deref(); return c && !c.isContextLost(); }).length,
    });
  });
}

/** everything still alive, after two full garbage collections */
export async function count(page: Page, cdp: CDPSession, lab = true) {
  await page.waitForTimeout(300);                    // Playwright's own polling is over
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('HeapProfiler.collectGarbage');
  const dom = await cdp.send('Memory.getDOMCounters');
  // Svelte's delegated event handlers: one for each kind of event the pages have used so far, on the document and on
  // the app's root (which holds nothing else), for the whole visit. Told apart from the page's own listeners by where
  // their function is (one function for all), so the count holds in a minified build too
  const on = async (expression: string) => {
    const { result } = await cdp.send('Runtime.evaluate', { expression, objectGroup: 'leftover' });
    return (await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId! })).listeners;
  };
  const at = (l: { scriptId: string; lineNumber: number; columnNumber: number }) => `${l.scriptId}:${l.lineNumber}:${l.columnNumber}`;
  const rootOn = await on('document.body.firstElementChild');
  const svelteFn = new Set(rootOn.map(at));
  const delegated = rootOn.length + (await on('document')).filter((l) => svelteFn.has(at(l))).length;
  // the page's nodes in the document, and those out of it that a script still holds (whole subtrees: of those, how
  // many are elements other than canvases, i.e. parts of a page, and how many canvases, i.e. drawn textures). Not
  // counted: attribute nodes (made by whoever reads .attributes, Playwright too) and the templates Svelte has parsed
  // (a <template> each, kept for the whole visit)
  const { result: proto } = await cdp.send('Runtime.evaluate', { expression: 'Node.prototype', objectGroup: 'leftover' });
  const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: proto.objectId!, objectGroup: 'leftover' });
  const { result } = await cdp.send('Runtime.callFunctionOn', {
    objectId: objects.objectId!,
    returnByValue: true,
    functionDeclaration: `function () {
      const size = (root) => { let n = 1; const w = document.createTreeWalker(root, NodeFilter.SHOW_ALL); while (w.nextNode()) n++; return n; };
      const roots = new Set();
      for (const n of this) {
        try { if (n.isConnected || n.nodeType === 2 || n.ownerDocument !== document) continue; } catch { continue; }
        let r = n;
        while (r.parentNode) r = r.parentNode;
        if (r.nodeName !== 'TEMPLATE') roots.add(r);
      }
      let kept = 0, parts = 0, canvases = 0;
      for (const r of roots) {
        kept += size(r);
        if (r.nodeName === 'CANVAS') canvases++;
        else if (r.nodeType === 1) parts++;
      }
      return { attached: size(document), kept, parts, canvases };
    }`,
  });
  await cdp.send('Runtime.releaseObjectGroup', { objectGroup: 'leftover' });
  const own = await page.evaluate((lab) => {
    const w = window as any;
    return { live: w.__live(), audio: w.__audioStats?.() ?? null, lab: lab ? w.__labHooks.counts().stage : null, state: lab ? w.__labHooks.state() : null };
  }, lab);
  return {
    listeners: dom.jsEventListeners - delegated, delegated, documents: dom.documents,
    nodes: result.value as { attached: number; kept: number; parts: number; canvases: number }, ...own,
  };
}
export type Count = Awaited<ReturnType<typeof count>>;
export const brief = (c: Count) => JSON.stringify({ ...c, state: undefined });
/** the bed is two sources, or four while its next piece fades in (the last 15 s of each minute): only "it plays" */
export const steady = (c: Count) => ({ ...c, audio: c.audio && { ...c.audio, bed: c.audio.bed > 0 } });

/** the picture finished, the loop asleep, nothing warming up or waiting to be thrown away */
export async function still(page: Page) {
  await expect(stage(page)).toHaveAttribute('data-stage-still', '1', { timeout: 60_000 });
  await expect.poll(() => page.evaluate(() => {
    const s = (window as any).__labHooks.counts().stage;
    return s && { warming: s.warming, retired: s.retired };
  }), { timeout: 30_000 }).toEqual({ warming: 0, retired: 0 });
}
