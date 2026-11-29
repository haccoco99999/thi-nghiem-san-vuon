// Helpers of experiment 6's browser tests: the page on Playwright's virtual clock, moves to the lab's named moments,
// drags with the mouse and a finger from a tray card over the scene, keyboard pick and place, and screenshots for the
// eyes (JPEG, logs/exp6-shots: Playwright empties test-results at every run).
import { expect, type Locator, type Page } from '@playwright/test';
import { finger, centre } from './touch';

export const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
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
  await page.goto('/thi-nghiem/6?tier=phone');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
  await expect(card(page, 'pot0')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}
export const state = (page: Page) => page.evaluate(() => (window as any).__labHooks.state()) as Promise<any>;
export const moments = (page: Page) => page.evaluate(() => (window as any).__labHooks.moments()) as Promise<Record<string, number>>;

/** the clock moved on to a named moment of the lab (once the lab has planned it), 200 ms at a time so the stage
 *  draws on the way; the wait is bounded by real time (a loaded machine draws slowly), not by a count of steps */
export async function runTo(page: Page, name: string, extra = 0) {
  for (const end = Date.now() + 120_000; Date.now() < end; ) {
    const m = await moments(page);
    if (m[name] !== undefined && m[name] + extra <= 0.02) return;
    const left = m[name] === undefined ? 0.2 : m[name] + extra;
    await page.clock.runFor(Math.max(20, Math.min(200, Math.round(left * 1000))));
  }
  const s = await state(page);
  throw new Error(`the moment ${name} never came (paused: ${s.paused}, long: ${s.long}, moments: ${JSON.stringify(await moments(page))})`);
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
 *  then the flag must be up at two checks in a row */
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

/** a screenshot for the eyes (logs/exp6-shots): not a check, so one that cannot be taken only leaves a note */
export async function shot(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  try {
    await page.screenshot({ path: `logs/exp6-shots/${width}x${height}-${name}.jpg`, type: 'jpeg', quality: 70, timeout: 60_000 });
  } catch (e) {
    console.warn(`shot ${name}: ${(e as Error).message.split('\n')[0]}`);
  }
}

async function targetPoint(page: Page, to: Target): Promise<Point> {
  if (typeof to === 'function') return to(page);
  const id = typeof to === 'string' ? to : to.zone;
  await expect(zone(page, id)).toBeVisible();
  const b = (await zone(page, id).boundingBox())!;
  return typeof to === 'string' ? centre(b) : to.at(b);
}
/** a drag with the mouse from a card to a place (or a point: a drop off every place); the toast that answers it is
 *  checked as soon as it is let go, as it lives only a few seconds */
export async function drag(page: Page, from: Locator, to: Target, answer?: string | null) {
  // (the tray holds ten cards: the last ones can be below its fold, or past the side of the phone's strip)
  await from.scrollIntoViewIfNeeded();
  const b = (await from.boundingBox())!;
  const c = centre(b);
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
  const b = (await from.boundingBox())!;
  const c = centre(b);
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
  await el.scrollIntoViewIfNeeded();
  // (a bottom sheet that has just opened may still slide, and a toast may lie over the button for a moment: the
  //  finger goes down only once the box has kept still for 150 ms of real time with the button itself at its middle)
  let box = await el.boundingBox();
  for (const end = Date.now() + 30_000; ; ) {
    await page.waitForTimeout(150);
    const next = await el.boundingBox();
    const still = !!box && !!next && Math.abs(box.x - next.x) + Math.abs(box.y - next.y) + Math.abs(box.width - next.width) + Math.abs(box.height - next.height) < 1;
    box = next;
    if (still && box && (await el.evaluate((e, p) => { const hit = document.elementFromPoint(p.x, p.y); return !!hit && e.contains(hit); }, centre(box)))) break;
    if (Date.now() > end) throw new Error(`${el} never kept still where a finger could reach it`);
  }
  const f = await finger(page, centre(box!));
  await f.up();
}

/** keyboard only: Tab (or Shift+Tab) until the target has the focus */
export async function tabTo(page: Page, target: Locator, back = false) {
  // a hand-off that dropped the focus on the body would pass unseen: Tab starts again from the page's top
  if (await page.evaluate(() => !document.activeElement || document.activeElement === document.body)) throw new Error(`the focus is on the body, before Tab to ${target}`);
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}
/** keyboard only: pick a card (Enter), Tab to a place, Enter there; the answer's toast; the focus is back on the card
 *  (it stays in the tray whatever the answer) */
export async function keyPlace(page: Page, item: Locator, where: string, answer?: string | null) {
  await tabTo(page, item);
  await page.keyboard.press('Enter');
  await expect(item).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, zone(page, where));
  await page.keyboard.press('Enter');
  if (answer) await expect(toast(page, answer)).toBeVisible();
  await expect(item).toBeFocused();
}
