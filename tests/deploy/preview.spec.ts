// The production build made for GitHub Pages (BASE_PATH, as .github/workflows/deploy.yml does for a project site),
// served by vite preview under that base path (playwright.deploy.config.ts). Every address the site asks for stays
// under the base, a deep link or a reload opens the experiment, moving between the pages keeps the base, an unknown
// address shows the error card with the way home, and the service worker covers the base path for offline use.
import { test, expect } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import { expectNoSeriousAxe } from '../e2e/axe';
import { builtAddresses } from '../e2e/site';
import { BASE } from './base';
import { card, stageReady, watch } from './net';

test.use({ viewport: { width: 1280, height: 720 } });

const heading = (page: import('@playwright/test').Page) => page.getByRole('heading', { level: 1 });

test('home: the start links, poster, icons and manifest are under the base path', async ({ page, baseURL }) => {
  const net = watch(page, new URL(baseURL!).origin);
  expect((await page.goto('./'))?.status()).toBe(200);
  await expect(page).toHaveTitle(SHARED.siteTitle);
  await expect(heading(page)).toHaveText(SHARED.home.title);
  await expect(page.getByRole('link', { name: /^Bắt đầu/ })).toHaveCount(8);
  for (const c of SHARED.cards) {
    await expect(page.getByRole('link', { name: `Bắt đầu: ${c.title}`, exact: true })).toHaveAttribute('href', `${BASE}/thi-nghiem/${c.n}`);
  }
  const img = page.locator('.frame img');
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);

  const head = await page.locator('head link[href]').evaluateAll((ls) => ls.map((l) => [l.getAttribute('rel'), (l as HTMLLinkElement).href]));
  expect(head.map(([rel]) => rel)).toEqual(expect.arrayContaining(['icon', 'apple-touch-icon', 'manifest']));
  for (const [rel, href] of head) {
    expect(new URL(href!).pathname, `${rel} ${href}`).toMatch(new RegExp(`^${BASE}/`));
    expect((await page.request.get(href!)).status(), `${rel} ${href}`).toBe(200);
  }
  const manifestUrl = head.find(([rel]) => rel === 'manifest')![1]!;
  const manifest = await (await page.request.get(manifestUrl)).json();
  expect([manifest.start_url, manifest.scope]).toEqual([`${BASE}/`, `${BASE}/`]);
  for (const icon of manifest.icons) {
    const u = new URL(icon.src, manifestUrl);
    expect(u.pathname).toMatch(new RegExp(`^${BASE}/`));
    expect((await page.request.get(u.href)).status(), icon.src).toBe(200);
  }
  await page.waitForLoadState('networkidle');
  net.check();
});

test('a deep link or a reload opens the experiment', async ({ page, baseURL }) => {
  const net = watch(page, new URL(baseURL!).origin);
  for (const n of [1, 3]) {
    expect((await page.goto(`thi-nghiem/${n}`))?.status()).toBe(200);
    await expect(page).toHaveTitle(SHARED.pageTitle(card(n).title));
    await stageReady(page);
    expect((await page.reload())?.status()).toBe(200);
    await stageReady(page);
  }
  net.check();
});

test('moving between the pages keeps the base path', async ({ page, baseURL }) => {
  const net = watch(page, new URL(baseURL!).origin);
  await page.goto('./');
  for (const n of [3, 1]) {
    await page.getByRole('link', { name: `Bắt đầu: ${card(n).title}`, exact: true }).click();
    await expect(page).toHaveURL(`${baseURL}thi-nghiem/${n}`);
    await stageReady(page);
    await expect(page.getByRole('link', { name: SHARED.topBar.home })).toHaveAttribute('href', `${BASE}/`);
    await page.getByRole('link', { name: SHARED.topBar.home }).click();
    await expect(page).toHaveURL(baseURL!);
    await expect(heading(page)).toHaveText(SHARED.home.title);
  }
  await page.goBack();
  await expect(page).toHaveURL(`${baseURL}thi-nghiem/1`);
  await stageReady(page);
  net.check();
});

test('an unknown address shows the error card with the way home', async ({ page, baseURL }) => {
  const net = watch(page, new URL(baseURL!).origin);
  expect((await page.goto('khong-co-trang-nay'))?.status()).toBe(404);
  await expect(heading(page)).toHaveText(SHARED.errors.notFound);
  await expect(page).toHaveTitle(SHARED.pageTitle(SHARED.errors.notFound.replace(/\.$/, '')));
  await expect(page.getByRole('main')).toBeVisible();
  await expectNoSeriousAxe(page);
  const home = page.getByRole('link', { name: SHARED.errors.no3dButton });
  await expect(home).toHaveAttribute('href', `${BASE}/`);
  await home.click();
  await expect(page).toHaveURL(baseURL!);
  await expect(heading(page)).toHaveText(SHARED.home.title);

  // an experiment number the site does not have: the page is the app's, the experiment is not
  await page.goto('thi-nghiem/9');
  await expect(heading(page)).toHaveText(SHARED.errors.noExperiment);
  await expect(page).toHaveTitle(SHARED.pageTitle(SHARED.errors.noExperiment.replace(/\.$/, '')));
  await expectNoSeriousAxe(page);
  net.check();
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the service worker covers the base path, and after the first visit the site works offline', async ({ page, context, baseURL }) => {
    await page.goto('./');
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);
    const sw = await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      return [r?.scope, r?.active?.scriptURL];
    });
    expect(sw).toEqual([baseURL, `${baseURL}sw.js`]);
    await expect(page.locator('[data-pwa="ready"]')).toContainText(SHARED.pwa.offlineReady);
    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) urls.push(new URL(r.url).pathname);
      return urls;
    });
    expect(builtAddresses(BASE).filter((u) => !cached.includes(u))).toEqual([]);
    expect(cached.filter((u) => !u.startsWith(`${BASE}/`))).toEqual([]);

    await context.setOffline(true);
    await page.reload();
    await expect(heading(page)).toHaveText(SHARED.home.title);
    await page.getByRole('link', { name: `Bắt đầu: ${card(1).title}`, exact: true }).click();
    await expect(page).toHaveURL(`${baseURL}thi-nghiem/1`);
    await stageReady(page);
    await page.reload();
    await stageReady(page);
    await page.goto('thi-nghiem/3');
    await stageReady(page);
    await expect(page.getByText(SHARED.errors.chunk)).toHaveCount(0);
    await context.setOffline(false);
  });
});
