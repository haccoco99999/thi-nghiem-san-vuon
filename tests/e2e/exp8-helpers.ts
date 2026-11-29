// Helpers of experiment 8's browser tests: the page on Playwright's virtual clock, moves to the lab's named moments,
// drags with the mouse and a finger from a tray card or a thing of the picture (the sperm, the egg, one of the ten sperm)
// over the scene, keyboard pick and place, and screenshots for the eyes (JPEG, logs/exp8-shots: Playwright empties
// test-results at every run).
import { expect, type Locator, type Page } from '@playwright/test';
import { finger, centre } from './touch';

export const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
/** a thing of the picture that can be picked up (the sperm and the egg of the cells phase, the first of the ten sperm) */
export const pick = (page: Page, id: string) => page.locator(`[data-pick="${id}"]`);
export const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
/** the newest toast with this text (on a phone only the newest toast shows: an older one with the same words is
 *  hidden behind it) */
export const toast = (page: Page, text: string) => page.locator('.toast').filter({ hasText: text }).last();
export type Box = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number };
/** where a drag ends: a zone (its middle, or a point of its rectangle), or a point of the page */
export type Target = string | { zone: string; at: (b: Box) => Point } | ((page: Page) => Promise<Point>);

/** the experiment on the virtual clock (running at its normal pace; runTo moves it on), at a fixed quality */
export async function open(page: Page) {
  await page.addInitScript(() => { (window as any).__testHooks = true; });
  await page.clock.install();
  await page.goto('/thi-nghiem/8?tier=phone');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
  await expect(card(page, 'male')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}
export const state = (page: Page) => page.evaluate(() => (window as any).__labHooks.state()) as Promise<any>;
export const moments = (page: Page) => page.evaluate(() => (window as any).__labHooks.moments()) as Promise<Record<string, number>>;

/** the clock moved on to a named moment of the lab (once the lab has planned it), 200 ms at a time so the stage
 *  draws on the way (bounded by real time: a busy machine answers each step slowly) */
export async function runTo(page: Page, name: string, extra = 0) {
  for (const end = Date.now() + 120_000; Date.now() < end; ) {
    const m = await moments(page);
    if (m[name] !== undefined && m[name] + extra <= 0.02) return;
    const left = m[name] === undefined ? 0.2 : m[name] + extra;
    await page.clock.runFor(Math.max(20, Math.min(200, Math.round(left * 1000))));
  }
  throw new Error(`the moment ${name} never came`);
}
/** the page's clock stopped (it then moves only when runTo or still move it), for checks of things that last only a
 *  moment while the run goes on by itself; page.clock.resume() lets it go again. During a drag only with the camera
 *  at rest: the places follow the camera on the frames drawn, and a stopped clock draws none */
export async function hold(page: Page) {
  for (const margin of [300, 1000, 2000]) {
    const t = await page.evaluate(() => Date.now());
    try {
      await page.clock.pauseAt(t + margin);
      return;
    } catch {
      // the page's clock went past that time meanwhile: a little further on
    }
  }
  throw new Error('the page clock could not be stopped');
}
/** the picture finished and the loop asleep. Right after a move the flag of the picture before can still be up (it
 *  goes down only when the next frame is drawn, and a frame waits while the GPU is behind): the stage draws first,
 *  then the flag must be up at two checks in a row. Bounded by real time, not by a count of checks: on a busy
 *  machine the passes of a refined still take the software GPU tens of seconds */
export async function still(page: Page) {
  await page.clock.runFor(300);
  let calm = 0;
  for (const end = Date.now() + 120_000; Date.now() < end; ) {
    if ((await page.locator('[data-stage-still="1"]').count()) > 0) {
      if (++calm >= 2) return;
    } else calm = 0;
    await page.waitForTimeout(60);
    await page.clock.runFor(150);
  }
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-still', '1', { timeout: 5_000 });
}

/** the clock moved on to a moment and until a picture drawn for that moment or after it (for a screenshot of the
 *  moment: on a busy machine the software GPU lags behind the virtual clock, and the stage skips frames while it does) */
export async function drawnAt(page: Page, name: string, extra = 0) {
  await runTo(page, name, extra);
  await expect.poll(async () => {
    const m = await moments(page);
    if (m.drawn >= m[name] + extra) return true;
    await page.clock.runFor(16);
    return false;
  }, { message: `a picture drawn at the moment ${name}`, intervals: [50], timeout: 30_000 }).toBe(true);
}
/** a screenshot for the eyes (logs/exp8-shots): not a check, so one that cannot be taken only leaves a note */
export async function shot(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  try {
    await page.screenshot({ path: `logs/exp8-shots/${width}x${height}-${name}.jpg`, type: 'jpeg', quality: 70, timeout: 60_000 });
  } catch (e) {
    console.warn(`shot ${name}: ${(e as Error).message.split('\n')[0]}`);
  }
}

/** a point of the 3D view where a drop lands on the place `id` alone (null: over the view but on no place), found by
 *  moving the dragged thing over a grid of the view and asking the lab what it is over */
export const spot = (id: string | null, from: 'top' | 'bottom' = 'bottom'): Target => async (page) => {
  const b = (await page.locator('.mid').boundingBox())!;
  const rows = 12, cols = 9;
  for (let r = 0; r < rows; r++) {
    const f = (r + 0.5) / rows, y = b.y + b.height * (from === 'top' ? f : 1 - f);
    for (let c = 0; c < cols; c++) {
      const x = b.x + b.width * ((c + 0.5) / cols);
      await page.mouse.move(x, y);
      const ok = await page.evaluate(([x, y, id]) => {
        const over = !!document.elementFromPoint(x as number, y as number)?.closest('[data-over-stage]');
        return over && (window as any).__labHooks.state().hover === id;
      }, [x, y, id] as const);
      if (ok) return { x, y };
    }
  }
  throw new Error(`no point of the view for ${id}`);
};

async function targetPoint(page: Page, to: Target): Promise<Point> {
  if (typeof to === 'function') return to(page);
  const id = typeof to === 'string' ? to : to.zone;
  await expect(zone(page, id)).toBeVisible();
  const b = (await zone(page, id).boundingBox())!;
  return typeof to === 'string' ? centre(b) : to.at(b);
}
/** the centre of a thing once nothing lies over it: the toasts of two quick wrong drops stack up over the dish for
 *  their few seconds (as a child sees them), so the clock runs on until they are gone (bounded by real time) */
async function uncovered(page: Page, from: Locator): Promise<Point> {
  for (const end = Date.now() + 60_000; Date.now() < end; ) {
    const b = (await from.boundingBox())!;
    // its centre, or else another point of it a child can see (on a small screen the time bar may lie over the
    // lower half of the magnifier's round close-up)
    for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.3], [0.5, 0.15], [0.3, 0.3], [0.7, 0.3]]) {
      const c = { x: b.x + b.width * fx, y: b.y + b.height * fy };
      if (await from.evaluate((el, [x, y]) => { const t = document.elementFromPoint(x, y); return !!t && el.contains(t); }, [c.x, c.y])) return c;
    }
    await page.clock.runFor(500);
  }
  throw new Error('the thing stays covered');
}
/** a drag with the mouse from a card or a thing of the picture to a place (or a point: a drop off every place); the toast that
 *  answers it is checked as soon as it is let go, as it lives only a few seconds */
export async function drag(page: Page, from: Locator, to: Target, answer?: string | null) {
  await from.scrollIntoViewIfNeeded();
  const c = await uncovered(page, from);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + 30, c.y - 10, { steps: 3 });
  await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
  const p = await targetPoint(page, to);
  await page.mouse.move(p.x, p.y, { steps: 8 });
  await page.mouse.up();
  if (answer) await expect(toast(page, answer)).toBeVisible();
  await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
}
/** the same with a finger (CDP touch events, as a phone sends them) */
export async function touchDrag(page: Page, from: Locator, to: Target, answer?: string | null) {
  await from.scrollIntoViewIfNeeded();
  const c = await uncovered(page, from);
  const f = await finger(page, c);
  // across the tray strip first (a move along it would pan the strip), then to the place
  await f.move({ x: c.x, y: c.y - 60 }, 6);
  await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
  const p = await targetPoint(page, to);
  await f.move(p, 10);
  await f.up();
  if (answer) await expect(toast(page, answer)).toBeVisible();
  await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
}
/** a tap with a finger */
export async function tap(page: Page, el: Locator) {
  const f = await finger(page, await uncovered(page, el));
  await f.up();
}
/** a click with the mouse once nothing lies over the thing */
export async function clickFree(page: Page, el: Locator) {
  await el.scrollIntoViewIfNeeded();
  const c = await uncovered(page, el);
  await page.mouse.click(c.x, c.y);
}

/** keyboard only: Tab (or Shift+Tab) until the target has the focus */
export async function tabTo(page: Page, target: Locator, back = false) {
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}
/** keyboard only: pick a card or a thing of the picture (Enter), Tab to a place, Enter there; the answer's toast */
export async function keyPlace(page: Page, item: Locator, where: string, answer?: string | null) {
  await tabTo(page, item);
  await page.keyboard.press('Enter');
  await expect(item).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, zone(page, where));
  await page.keyboard.press('Enter');
  if (answer) await expect(toast(page, answer)).toBeVisible();
}
