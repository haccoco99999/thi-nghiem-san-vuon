// Helpers of Experiment 2's browser tests (tests/e2e/exp2*.spec.ts): the page opened on Playwright's virtual clock,
// the clock moved on until everything started has finished, drags of tray cards and of molecules, pick and place
// with the keyboard, screenshots for the eyes (JPEG, logs/exp2-shots).
import { mkdirSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import TEXT from '../../src/lib/content/exp2';

export const md = TEXT.md, app = TEXT.app;
export const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
export const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
export const hot = (page: Page, id: string) => page.locator(`[data-hotspot="${id}"]`);
export const mol = (page: Page, id: string) => page.locator(`[data-pick="${id}"]`);
export const toast = (page: Page, text: string) => page.locator('.toast').filter({ hasText: text });
export const panel = (page: Page) => page.locator('.side-cell');

export async function open(page: Page, query = '?tier=phone') {
  // (and whether the focus has been on anything yet: from then on it may never fall to the page, see tabTo)
  await page.addInitScript(() => {
    (window as any).__testHooks = true;
    // (the page itself getting the focus does not count: its focusin comes on the body)
    addEventListener('focusin', (e) => { if (e.target !== document.body) (window as any).__focusSeen = true; });
  });
  await page.clock.install();
  await page.goto('/thi-nghiem/2' + query);
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
  await expect(card(page, 'pot')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}
export const state = (page: Page) => page.evaluate(() => (window as any).__labHooks.state());
/** the clock moved on until a moment of the lab (by default: everything started so far has finished, the camera too) */
export async function settle(page: Page, name = 'settled') {
  for (let i = 0; i < 400; i++) {
    const m = await page.evaluate((n) => (window as any).__labHooks.moments()[n], name);
    if (m === undefined || m <= 0) break;
    await page.clock.runFor(Math.min(200, Math.ceil(m * 1000) + 20));
  }
}
export async function still(page: Page) {
  await settle(page);
  for (let i = 0; i < 40 && (await page.locator('[data-stage-still="1"]').count()) === 0; i++) await page.clock.runFor(250);
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-still', '1', { timeout: 60_000 });
}
/** the clock moved on until a moment of the lab and a picture drawn for that moment or after it (a screenshot of the
 *  moment: on a busy machine the software GPU lags behind the virtual clock) */
export async function drawnAt(page: Page, name: string) {
  await settle(page, name);
  await expect.poll(async () => {
    const m = await page.evaluate(() => (window as any).__labHooks.moments());
    if (m.drawn >= m[name]) return true;
    await page.clock.runFor(16);
    return false;
  }, { message: `a picture drawn at the moment ${name}`, intervals: [50], timeout: 30_000 }).toBe(true);
}
/** everything started has finished, where the scene never stands still (molecules floating by the leaf, gases in the
 *  box, the flows of the synthesis): the clock moved on until a picture is drawn for a time after that moment (on a
 *  busy machine the software GPU lags behind the virtual clock, and the stage skips frames while it does) */
export async function calm(page: Page) {
  await settle(page);
  // (bounded: a picture that never comes only leaves a stale screenshot; the play is checked by the logic's state)
  for (let i = 0; i < 80; i++) {
    const m = await page.evaluate(() => (window as any).__labHooks.moments());
    if (m.drawn >= m.settled + 0.1) return;
    await page.clock.runFor(50);
    await page.waitForTimeout(40);
  }
}
/** a screenshot for the eyes, not a check: logs/exp2-shots (a scratch folder of this experiment; test-results/ is
 *  emptied by every other Playwright run) */
export async function shot(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  try {
    mkdirSync('logs/exp2-shots', { recursive: true });
    await page.screenshot({ path: `logs/exp2-shots/${width}x${height}-${name}.jpg`, type: 'jpeg', quality: 70, timeout: 60_000 });
  } catch (e) {
    // a screenshot that cannot be taken is only a missing picture
    console.log(`shot ${name}: ${(e as Error).message.split('\n')[0]}`);
  }
}
type Point = { x: number; y: number };
/** points of a zone's box (fractions of its width and height) tried in turn, the middle first */
const GRID: [number, number][] = [
  [0.5, 0.5], [0.5, 0.2], [0.5, 0.8], [0.2, 0.5], [0.8, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8],
  [0.35, 0.35], [0.65, 0.35], [0.35, 0.65], [0.65, 0.65], [0.1, 0.9], [0.9, 0.9], [0.1, 0.1], [0.9, 0.1],
];
/** during a drag: the pointer moved (`move`) over points of a zone's box until the zone shows lit, the point where a
 *  drop lands on that zone itself. A zone's box is the screen box of a place of the scene: a smaller place may lie in
 *  it (the leaf in the air around it, the plant on the table), and the tray, the panel or a toast may cover a part */
export async function spot(page: Page, id: string, move: (p: Point) => Promise<unknown>) {
  const b = (await zone(page, id).boundingBox())!;
  for (const [u, v] of GRID) {
    const p = { x: b.x + b.width * u, y: b.y + b.height * v };
    await move(p);
    if (await zone(page, id).evaluate((e) => e.classList.contains('hover'))) return p;
  }
  throw new Error(`no point of the zone ${id} takes a drop`);
}
/** a tap on a zone's button where it is on top (the middle of a big zone may lie under a smaller one) */
export async function tapZone(page: Page, id: string) {
  const b = (await zone(page, id).boundingBox())!;
  const p = await page.evaluate(({ b, grid, id }) => {
    for (const [u, v] of grid) {
      const x = b.x + b.width * u, y = b.y + b.height * v;
      if (document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-zone]')?.dataset.zone === id) return { x, y };
    }
    return null;
  }, { b, grid: GRID, id });
  if (!p) throw new Error(`no point of the zone ${id} is on top`);
  await page.touchscreen.tap(p.x, p.y);
}
/** a drag with the mouse from a card or a molecule's button to a zone; the toast that answers it is checked at once
 *  (it lives only a few seconds) */
export async function drag(page: Page, from: Locator, to: string, answer?: string) {
  const a = (await from.boundingBox())!;
  const x = a.x + a.width / 2, y = a.y + a.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y + 4, { steps: 3 });
  await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
  await spot(page, to, (p) => page.mouse.move(p.x, p.y, { steps: 6 }));
  await page.mouse.up();
  if (answer) await expect(toast(page, answer).first()).toBeVisible();
  await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
}
/** keyboard only: Tab (or Shift+Tab) until the target has the focus. Once the focus has been on something it may never
 *  have fallen to the page (or onto something hidden) since: Tab would only hide that */
export async function tabTo(page: Page, target: Locator, back = false) {
  const fell = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return (window as any).__focusSeen === true && (!a || a === document.body || !a.getClientRects().length);
  });
  if (fell) throw new Error(`the focus fell to the page before Tab to ${target}`);
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}
/** keyboard only: pick a card or a molecule (Enter), Tab to a place, Enter there; the answer is checked at once */
export async function keyPlace(page: Page, item: Locator, where: string, answer?: string) {
  await tabTo(page, item);
  await page.keyboard.press('Enter');
  await expect(item).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, zone(page, where));
  await page.keyboard.press('Enter');
  if (answer) await expect(toast(page, answer).first()).toBeVisible();
}
/** a button of the side panel by its text (the upright phone's sheet is opened first) */
export async function sheet(page: Page) {
  const open = page.getByRole('button', { name: SHARED.sheet.open });
  if (await open.isVisible().catch(() => false)) await open.click();
}
export const topicBtn = (page: Page, t: 'air' | 'water') => panel(page).locator('button.topic', { hasText: md.topics[t] });
export const subBtn = (page: Page, n: 'resp' | 'photo' | 'water' | 'minerals') => panel(page).locator('button.sub', { hasText: md.subs[n] });
