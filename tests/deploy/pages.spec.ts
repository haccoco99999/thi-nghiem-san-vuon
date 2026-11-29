// The same base-path build on a server that answers like GitHub Pages (tests/e2e/site.ts): there an address without
// .html finds the page file, and any other address gets 404.html, which starts the app at that address.
import { test, expect } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import { pagesServer } from '../e2e/site';
import { BASE } from './base';
import { card, stageReady, watch } from './net';

test.use({ viewport: { width: 1280, height: 720 } });

test('like GitHub Pages: the base without its slash, deep links, reloads and unknown addresses', async ({ page }) => {
  const site = await pagesServer(BASE);
  try {
    const heading = page.getByRole('heading', { level: 1 });
    expect((await page.goto(`${site.origin}${BASE}`))?.status()).toBe(200);
    await expect(page).toHaveURL(site.home);
    await expect(heading).toHaveText(SHARED.home.title);
    const net = watch(page, site.origin);

    for (const n of [1, 3]) {
      expect((await page.goto(`${site.home}thi-nghiem/${n}`))?.status()).toBe(200);
      await expect(page).toHaveTitle(SHARED.pageTitle(card(n).title));
      await stageReady(page);
      expect((await page.reload())?.status()).toBe(200);
      await stageReady(page);
    }
    // no file answers to a trailing slash: 404.html starts the app, which still knows the experiment
    expect((await page.goto(`${site.home}thi-nghiem/3/`))?.status()).toBe(404);
    await expect(page).toHaveTitle(SHARED.pageTitle(card(3).title));
    await stageReady(page);

    expect((await page.goto(`${site.home}khong-co-trang-nay`))?.status()).toBe(404);
    await expect(heading).toHaveText(SHARED.errors.notFound);
    expect((await page.goto(`${site.home}thi-nghiem/9`))?.status()).toBe(404);
    await expect(heading).toHaveText(SHARED.errors.noExperiment);
    await page.getByRole('link', { name: SHARED.errors.no3dButton }).click();
    await expect(page).toHaveURL(site.home);
    await expect(heading).toHaveText(SHARED.home.title);
    net.check();
  } finally {
    site.close();
  }
});
