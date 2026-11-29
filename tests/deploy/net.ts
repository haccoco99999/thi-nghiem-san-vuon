import { expect, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import { BASE } from './base';

export const card = (n: number) => SHARED.cards.find((c) => c.n === n)!;
export const stageReady = (page: Page) =>
  expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });

/** what the page asks of its own server: any address outside the base path (on GitHub Pages that is another site), and
 *  any file that does not come (the pages themselves are checked by each test, some are meant to be missing) */
export function watch(page: Page, origin: string) {
  const outside: string[] = [];
  const failed: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.origin === origin && !u.pathname.startsWith(`${BASE}/`)) outside.push(u.pathname);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.request().isNavigationRequest()) failed.push(`${r.status()} ${r.url()}`);
  });
  // a reload or a new address drops what the old page still waited for
  page.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') failed.push(`${r.failure()?.errorText} ${r.url()}`);
  });
  return {
    check() {
      expect(outside, 'addresses outside the base path').toEqual([]);
      expect(failed, 'files that did not come').toEqual([]);
    },
  };
}
