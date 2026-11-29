// Leftovers (task 2.5, "reset twice and compare the leftover count with a fresh start"): Experiment 1 reset twice
// (once in the middle of its fourteen days, once after them) holds what a fresh start holds: 3D objects, GPU
// geometries, textures and programs, timers, animation frames, listeners, page nodes, WebGL contexts, sounds and the
// lab's own state. A third reset changes nothing at all, not even the nodes kept off the page (the first resets may
// leave Svelte's one-time caches: every part of the page keeps its parsed template after its first showing). Leaving
// gives everything back: home, the experiment and home again count the same as the first time home.
import { test, expect, type Page } from '@playwright/test';
import { countLive, count, brief, steady, still } from './leftover';
import { SHARED } from '../../src/lib/content/shared';
import TEXT from '../../src/lib/content/exp1';

const md = TEXT.md;
const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
const stage = (page: Page) => page.locator('[data-stage-status]');

test.use({ viewport: { width: 1280, height: 720 } });

test.beforeEach(async ({ page }) => {
  await countLive(page);
});

async function ready(page: Page) {
  await expect(stage(page)).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await expect(card(page, 'potA')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}
async function place(page: Page, item: string, where: string) {
  await card(page, item).focus();
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
  await zone(page, where).focus();
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'false');
}
async function reset(page: Page) {
  await page.getByRole('button', { name: SHARED.reset.button }).click();
  const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
  await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
  await expect(confirm).toBeHidden();
  await expect(card(page, 'potA').locator('.tick')).toHaveCount(0);
}
/** experiment 1 from its card on the home page (`search`: a query its links get on the way, e.g. a forced quality).
 *  Playwright's page.waitForFunction and locator.evaluate put 13 listeners of its own on the window for good, so the
 *  page's listeners are counted without them: page.evaluate and expect.poll instead */
async function open(page: Page, search = '') {
  if (search) await page.evaluate((q) => {
    for (const a of document.querySelectorAll('a')) if (/\/thi-nghiem\/1\/?$/.test(new URL(a.href).pathname)) a.search = q;
  }, search);
  await page.getByRole('link', { name: `Bắt đầu: ${SHARED.cards[0].title}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/thi-nghiem/1/?' + search.replace('?', '\\?') + '$'));
}
/** the home page, once its choice about the live garden is made (no garden on a software renderer) */
async function home(page: Page) {
  await page.getByRole('link', { name: SHARED.topBar.home }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('[data-garden]')).toHaveCount(1, { timeout: 15_000 });
}

test('two resets hold what a fresh start holds; leaving gives everything back', async ({ page }) => {
  test.setTimeout(240_000);
  const cdp = await page.context().newCDPSession(page);
  // the home page as it first opens: no part of a page is kept off it
  await page.goto('/');
  await expect(page.locator('[data-garden]')).toHaveCount(1, { timeout: 15_000 });
  const home0 = await count(page, cdp, false);
  // to the experiment the student's way (one page all along), at one quality all along: a slow software renderer
  // would otherwise lower it in the middle (a new stage, with render targets of another size), which is no leftover
  await open(page, '?tier=slow');
  await ready(page);
  // the first click wakes the sound, as a student's would
  await page.getByRole('button', { name: SHARED.topBar.help }).click();
  await page.keyboard.press('Escape');
  await still(page);
  await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
  const fresh = await count(page, cdp);

  // a run interrupted in the middle of its days (with a wrong drop and its toast on the way)
  const interrupted = async () => {
    await place(page, 'potA', 'bench');
    await place(page, 'potB', 'bench');
    await place(page, 'water', 'potA');
    await expect(page.locator('.toast').filter({ hasText: TEXT.app.toolOnControl })).toBeVisible();
    await place(page, 'water', 'potB');
    await place(page, 'gravel', 'potB');
    await place(page, 'blackBin', 'potB');
    await page.getByRole('button', { name: md.startButton }).click();
    await expect(page.locator('.caption')).toHaveText(md.days[0], { timeout: 10_000 });
    await page.waitForTimeout(2000);
    await reset(page);
  };
  await interrupted();
  // a run to its end, then the second reset
  await place(page, 'potA', 'bench');
  await place(page, 'potB', 'bench');
  await place(page, 'clearBin', 'potB');
  await page.getByRole('button', { name: md.startButton }).click();
  await expect(page.locator('.caption')).toHaveText(md.after, { timeout: 30_000 });
  await reset(page);
  await still(page);
  await page.waitForTimeout(1500);                   // the reset's own sound is over
  const after = await count(page, cdp);
  console.log('fresh', brief(fresh), '\nafter', brief(after));
  // no shader first used once the stage was ready, at the slowest tier too (no parallel compile there; task 2.9)
  expect(fresh.lab.lateFirstUses).toBe(0);
  expect(after.state).toEqual(fresh.state);
  expect(after.lab).toEqual(fresh.lab);
  expect(after.live).toEqual(fresh.live);
  expect(after.listeners).toBe(fresh.listeners);
  expect(after.delegated).toBe(fresh.delegated);
  expect(after.documents).toBe(fresh.documents);
  expect(after.nodes.attached).toBe(fresh.nodes.attached);
  expect(steady(after).audio).toEqual(steady(fresh).audio);
  expect(after.audio).toMatchObject({ contexts: 1, kits: 1, state: 'running', sources: 0 });

  // a third reset: exactly the same again, the nodes kept off the page too
  await interrupted();
  await still(page);
  await page.waitForTimeout(1500);
  const third = await count(page, cdp);
  console.log('third', brief(third));
  expect(steady(third)).toEqual(steady(after));

  // leaving, and the way there and back again
  await home(page);
  const home1 = await count(page, cdp, false);
  await open(page);
  await ready(page);
  await still(page);
  await home(page);
  const home2 = await count(page, cdp, false);
  console.log('home0', brief(home0), '\nhome1', brief(home1), '\nhome2', brief(home2));
  // no part of the experiment's page is kept, only what the home page kept when it first opened, and the two table
  // plaques ("BÀN THÍ NGHIỆM", "BÀN QUAN SÁT"), drawn once for the whole visit like the garden's geometry (every stage
  // shares them: lab-table.ts)
  expect(home1.nodes.parts).toBe(home0.nodes.parts);
  expect(home1.nodes.canvases).toBe(home0.nodes.canvases + 2);
  expect(home1.listeners).toBe(home0.listeners);
  expect(home1.live).toEqual(home0.live);
  expect(home1.live).toEqual({ timeouts: 0, intervals: 0, frames: 0, gl: 0 });
  expect(home2).toEqual(home1);
  expect(home1.audio).toMatchObject({ contexts: 1, kits: 1, state: 'suspended', bed: 0, sources: 0, pump: false, armed: false, sleeping: false });
});
