// Offline and updates on the production build (docs/PROMPT.md: "Offline: open the site once, go offline, reload, open
// the experiment"). The service worker precaches the whole built site, so after the first visit the home page, every
// experiment page and the experiment itself work without the network. A newer version waits for the update card: the
// page that asks for it reloads once, any other open page never reloads by itself.
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { SHARED } from '../../src/lib/content/shared';
import { expectNoSeriousAxe } from './axe';
import { builtAddresses, pagesServer } from './site';

test.use({ serviceWorkers: 'allow', viewport: { width: 1280, height: 720 } });

test.beforeEach(async ({ request }) => {
  test.skip(!(await request.get('/sw.js')).ok(), 'the dev server has no service worker');
});

/** a service worker controls the page (the first one takes it at once: clientsClaim) */
async function controlled(page: Page) {
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);
}
const stageReady = (page: Page) =>
  expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
const start1 = (page: Page) => page.locator('a.start[href$="/thi-nghiem/1"]');

test('after the first visit the whole site works offline', async ({ page, context }) => {
  await page.goto('/');
  await controlled(page);
  const card = page.locator('[data-pwa="ready"]');
  await expect(card).toContainText(SHARED.pwa.offlineReady);
  await expect(page.getByRole('status')).toContainText(SHARED.pwa.offlineReady);
  await expectNoSeriousAxe(page);
  await card.getByRole('button', { name: SHARED.buttons.close }).click();
  await expect(card).toHaveCount(0);

  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) urls.push(new URL(r.url).pathname);
    return urls;
  });
  expect(builtAddresses().filter((u) => !cached.includes(u))).toEqual([]);

  await context.setOffline(true);
  expect(await page.evaluate(() => fetch(`/not-cached-${Date.now()}`).then(() => 'online', () => 'offline'))).toBe('offline');
  const failed: string[] = [];
  page.on('requestfailed', (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));
  await page.reload();
  await start1(page).click();
  await expect(page).toHaveURL(/\/thi-nghiem\/1$/);
  await stageReady(page);
  await page.reload();
  await stageReady(page);
  await page.goto('/thi-nghiem/1?tier=low');
  await stageReady(page);
  await expect(page.getByText(SHARED.errors.chunk)).toHaveCount(0);
  // every experiment, opened offline: its own chunk, its lab (the tray) and its stage
  for (const { n } of SHARED.cards) {
    await page.goto(`/thi-nghiem/${n}`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`THÍ NGHIỆM ${n}: `);
    await expect(page.getByRole('heading', { level: 2, name: SHARED.trayHeader })).toBeVisible({ timeout: 30_000 });
    await stageReady(page);
    await expect(page.getByText(SHARED.errors.chunk)).toHaveCount(0);
  }
  expect(failed).toEqual([]);
  await context.setOffline(false);
});

test('on an experiment page the card shows with the toasts, clear of the tools and the task', async ({ browser }) => {
  type Box = { x: number; y: number; width: number; height: number };
  const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const viewport of [{ width: 1280, height: 720 }, { width: 360, height: 740 }]) {
    const context = await browser.newContext({ serviceWorkers: 'allow', viewport });
    const page = await context.newPage();
    await page.goto('/thi-nghiem/1');
    await stageReady(page);
    const card = page.locator('.toast-cell [data-pwa="ready"]');
    await expect(card).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-pwa]')).toHaveCount(1);
    // where it comes to rest: it slides in from 16 px lower (fly), and at 360 px it rests 12 px above the tray strip,
    // so measured during its first frames (a slow machine) it is still over the strip
    await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBe(0);
    const box = (await card.boundingBox())!;
    for (const other of ['.tray-cell', '.side-cell', '.top']) {
      expect(overlap(box, (await page.locator(other).boundingBox())!), `${viewport.width}: card over ${other}`).toBe(false);
    }
    await expectNoSeriousAxe(page);
    await context.close();
  }
});

test('a newer version waits for CẬP NHẬT, and no page reloads by itself', async ({ browser }) => {
  const site = await pagesServer();
  const context = await browser.newContext({ serviceWorkers: 'allow', viewport: { width: 1280, height: 720 } });
  try {
    const a = await context.newPage();
    await a.goto(site.home);
    await controlled(a);
    await a.locator('[data-pwa="ready"]').getByRole('button', { name: SHARED.buttons.close }).click();
    const b = await context.newPage();
    await b.goto(site.home);
    await controlled(b);
    for (const p of [a, b]) await p.evaluate(() => ((window as unknown as { same: boolean }).same = true));
    const same = (p: Page) => p.evaluate(() => (window as unknown as { same?: boolean }).same ?? false);

    // deploy: any change to the service worker makes a newer version, which installs and waits
    fs.appendFileSync(path.join(site.root, 'sw.js'), '\n// a newer version\n');
    await a.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r?.update()));
    for (const p of [a, b]) {
      const card = p.locator('[data-pwa="update"]');
      await expect(card).toContainText(SHARED.pwa.update, { timeout: 30_000 });
      await expect(card.getByRole('button', { name: SHARED.pwa.updateNow })).toBeVisible();
    }
    await expect(a.getByRole('status')).toContainText(SHARED.pwa.update);
    await expectNoSeriousAxe(a);
    await a.waitForTimeout(1500);
    expect([await same(a), await same(b)]).toEqual([true, true]);

    // ĐỂ SAU: the card goes, the page stays
    await b.getByRole('button', { name: SHARED.pwa.later }).click();
    await expect(b.locator('[data-pwa]')).toHaveCount(0);

    // CẬP NHẬT: the waiting version takes over and this page reloads once into it
    await Promise.all([a.waitForEvent('load'), a.getByRole('button', { name: SHARED.pwa.updateNow }).click()]);
    expect(await same(a)).toBe(false);
    await controlled(a);
    expect(await a.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.active && !r.waiting))).toBe(true);
    await expect(a.locator('[data-pwa]')).toHaveCount(0);

    // the other page was taken over too but never reloaded; its next navigation is a full page load (never old code
    // fetching new files) and opens the experiment
    await b.waitForTimeout(1000);
    expect(await same(b)).toBe(true);
    await start1(b).click();
    await expect(b).toHaveURL(/\/thi-nghiem\/1$/);
    await stageReady(b);
    expect(await same(b)).toBe(false);
  } finally {
    await context.close();
    site.close();
  }
});
