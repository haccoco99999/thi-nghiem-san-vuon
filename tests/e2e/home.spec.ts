import { test, expect, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import exp3 from '../../src/lib/content/exp3';
import exp6 from '../../src/lib/content/exp6';

const H = SHARED.home;
type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) =>
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1;

async function boxes(page: Page, sel: string) {
  return page.locator(sel).evaluateAll((els) =>
    els.filter((e) => e.getClientRects().length).map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, n: (e as HTMLElement).dataset.n ?? '' };
    }),
  );
}

const TITLES: Record<number, string> = { 3: exp3.app.titlePrefix + exp3.md.title, 6: exp6.app.titlePrefix + exp6.md.title };

test('home page shows its title in Vietnamese', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(SHARED.siteTitle);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('PHÒNG THÍ NGHIỆM SÂN VƯỜN');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the prerendered page has every text, the 8 links and the poster', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(SHARED.siteTitle);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(H.title);
    await expect(page.getByText(H.subtitle)).toBeVisible();
    await expect(page.getByText(H.note)).toBeVisible();
    for (const [name, ns] of [[H.groups.plants, SHARED.groups.plants], [H.groups.animals, SHARED.groups.animals]] as const) {
      const group = page.getByRole('region', { name });
      await expect(group.getByRole('heading', { level: 2 })).toHaveText(name);
      await expect(group.getByRole('listitem')).toHaveCount(4);
      for (const n of ns) {
        const c = SHARED.cards.find((x) => x.n === n)!;
        await expect(group.getByRole('heading', { level: 3, name: c.title })).toBeVisible();
        await expect(group.getByText(c.subtitle)).toBeVisible();
        await expect(group.getByRole('link', { name: `Bắt đầu: ${c.title}`, exact: true })).toHaveAttribute('href', new RegExp(`/thi-nghiem/${n}$`));
      }
    }
    await expect(page.getByRole('link', { name: /^Bắt đầu/ })).toHaveCount(8);
    const img = page.locator('.frame img');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  });
});

// The <source media> of the poster comes from LAND_MEDIA; the page's @media rules must say the same, or the frame would
// hold the wrong picture near a boundary. Viewports on both sides of each boundary of the three layouts:
const VIEWPORTS: [w: number, h: number, poster: 'landscape' | 'portrait', layout: 'upright' | 'two-pane' | 'wide'][] = [
  [390, 844, 'portrait', 'upright'], [543, 600, 'portrait', 'upright'], [545, 600, 'landscape', 'two-pane'],
  [800, 1001, 'portrait', 'upright'], [800, 1000, 'landscape', 'two-pane'], [844, 390, 'landscape', 'two-pane'],
  [959, 600, 'landscape', 'two-pane'], [961, 600, 'landscape', 'wide'], [1280, 478, 'landscape', 'two-pane'],
  [1280, 720, 'landscape', 'wide'], [1920, 1080, 'landscape', 'wide'], [768, 1024, 'portrait', 'upright'],
];

for (const [w, h, poster, layout] of VIEWPORTS) {
  test(`layout at ${w}x${h}: ${layout}, ${poster} poster, flags clear of the text, no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/');
    const img = page.locator('.frame img');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    expect(await img.evaluate((i: HTMLImageElement) => i.currentSrc)).toContain(`garden-${poster}-`);
    const frame = (await page.locator('.frame').boundingBox())!;
    expect(frame.width / frame.height).toBeCloseTo(poster === 'landscape' ? 16 / 9 : 1 / 2, 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);

    const intro = (await page.locator('.intro').boundingBox())!;
    const [plants, animals] = await boxes(page, '.group');
    if (layout === 'wide') {
      expect(plants.x + plants.width).toBeLessThanOrEqual(intro.x);
      expect(animals.x).toBeGreaterThanOrEqual(intro.x + intro.width);
    } else if (layout === 'two-pane') {
      expect(frame.x + frame.width / 2).toBeLessThan(intro.x);
      expect(plants.x).toBeGreaterThanOrEqual(intro.x - 1);
    } else {
      expect(plants.y).toBeGreaterThan(intro.y + intro.height);
    }
    // every flag (with its table) is in view, and no title, card or group name covers it
    const spots = await boxes(page, `.spots.${poster} .spot`);
    expect(spots).toHaveLength(8);
    const text = [intro, ...(await boxes(page, '.card, .group-name'))];
    for (const s of spots) {
      expect(s.x, `flag ${s.n}`).toBeGreaterThanOrEqual(0);
      expect(s.x + s.width, `flag ${s.n}`).toBeLessThanOrEqual(w);
      expect(s.y, `flag ${s.n}`).toBeGreaterThanOrEqual(0);
      expect(s.y + s.height, `flag ${s.n}`).toBeLessThanOrEqual(h);
      for (const t of text) expect(overlap(s, t), `flag ${s.n} under ${JSON.stringify(t)}`).toBe(false);
    }
  });
}

test('at 1280x720 all 8 cards are in view; a flag and a card open their experiment, and Back comes home', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  for (const c of await boxes(page, '.card')) expect(c.y + c.height, `card ${c.n}`).toBeLessThanOrEqual(720);
  // a built experiment's top bar shows its own title (TEXT.expN: app.titlePrefix + md.title); one not built yet shows its card's title
  const title = (n: number) => {
    const both = [SHARED.cards.find((c) => c.n === n)!.title, TITLES[n]].map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`^(${both.join('|')})$`);
  };
  await page.locator('.spots.landscape .spot[data-n="3"]').click();
  await expect(page).toHaveURL(/\/thi-nghiem\/3$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title(3));
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(H.title);
  // anywhere on a card opens it, not only its button (the button's ::after covers the card, so click by position)
  const sub = (await page.locator('.card[data-n="6"] .sub').boundingBox())!;
  await page.mouse.click(sub.x + 8, sub.y + sub.height / 2);
  await expect(page).toHaveURL(/\/thi-nghiem\/6$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title(6));
});
