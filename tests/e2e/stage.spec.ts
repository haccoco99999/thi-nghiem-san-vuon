// The stage host on this browser's renderer (headless Chromium: SwiftShader, a software renderer): it gets ready,
// draws the garden and goes to sleep; the no-3D, lost-context and retry paths; and the home page's live garden, which
// stays a poster on a software renderer and, when forced, fades in exactly over the poster.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import { expectNoSeriousAxe } from './axe';

const E = SHARED.errors;
const stageOf = (page: Page) => page.locator('[data-stage-status]');

/** a canvas shrunk to 64 wide: how much its brightness varies and how many colours it has (blank: ~0 and 1) */
function spread(canvas: Locator) {
  return canvas.evaluate((c: HTMLCanvasElement) => {
    const k = document.createElement('canvas');
    k.width = 64; k.height = Math.max(1, Math.round((64 * c.height) / c.width));
    const g = k.getContext('2d')!;
    g.drawImage(c, 0, 0, k.width, k.height);
    const d = g.getImageData(0, 0, k.width, k.height).data, colours = new Set<number>();
    let n = 0, sum = 0, sum2 = 0;
    for (let i = 0; i < d.length; i += 4) {
      const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      sum += y; sum2 += y * y; n++;
      colours.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
    }
    return { std: Math.sqrt(Math.max(0, sum2 / n - (sum / n) ** 2)), colours: colours.size };
  });
}
async function expectDrawn(canvas: Locator) {
  const s = await spread(canvas);
  expect(s.std, 'the canvas has a picture').toBeGreaterThan(8);
  expect(s.colours).toBeGreaterThan(20);
}

test('experiment page: the stage gets ready on this renderer, draws the garden and goes to sleep', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/thi-nghiem/1');
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await expect(page.getByText(SHARED.loading)).toBeHidden();
  const renderer = (await stage.getAttribute('data-stage-renderer')) ?? '';
  expect(renderer).not.toBe('none');
  expect(renderer.length).toBeGreaterThan(0);
  // a software renderer is a slow device: the small render size, no extra samples (docs/PROMPT.md)
  if (/swiftshader|llvmpipe|software/i.test(renderer)) await expect(stage).toHaveAttribute('data-stage-tier', 'slow');
  await expect(stage).toHaveAttribute('data-stage-still', '1', { timeout: 60_000 });
  const canvas = stage.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute('aria-hidden', 'true');
  await expectDrawn(canvas);
  expect(errors).toEqual([]);
  await expectNoSeriousAxe(page);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 800, height: 450 } });
  test('a forced phone tier refines the still (more samples) and then sleeps', async ({ page }) => {
    await page.goto('/thi-nghiem/1?tier=phone');
    const stage = stageOf(page);
    await expect(stage).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
    await expect(stage).toHaveAttribute('data-stage-tier', 'phone');
    await expect(stage).toHaveAttribute('data-stage-still', '1', { timeout: 90_000 });
    await expectDrawn(stage.locator('canvas'));
  });
});

test.describe('without WebGL 2', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return /webgl/i.test(type) ? null : (get as any).call(this, type, ...rest);
      } as typeof get;
    });
  });
  test('the no-3D card says what to do and leads home', async ({ page }) => {
    await page.goto('/thi-nghiem/1');
    await expect(stageOf(page)).toHaveAttribute('data-stage-status', 'no-webgl');
    const card = page.getByRole('alert').filter({ hasText: E.no3dTitle });
    await expect(card.getByRole('heading', { name: E.no3dTitle })).toBeVisible();
    await expect(card.getByText(E.no3dText)).toBeVisible();
    await expectNoSeriousAxe(page);
    await card.getByRole('link', { name: E.no3dButton }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(SHARED.home.title);
  });
});

test('a lost context shows its card; LÀM LẠI THÍ NGHIỆM brings the stage back', async ({ page }) => {
  await page.goto('/thi-nghiem/1');
  const stage = stageOf(page);
  await expect(stage).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await stage.locator('canvas').evaluate((c: HTMLCanvasElement) =>
    (c.getContext('webgl2') as WebGL2RenderingContext).getExtension('WEBGL_lose_context')!.loseContext());
  await expect(stage).toHaveAttribute('data-stage-status', 'lost');
  const card = page.getByRole('alert').filter({ hasText: E.contextLost });
  await expect(card).toBeVisible();
  await expectNoSeriousAxe(page);
  await card.getByRole('button', { name: SHARED.reset.button }).click();
  await expect(stage).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await expect(card).toBeHidden();
  await expect(stage).toHaveAttribute('data-stage-still', '1', { timeout: 60_000 });
  await expect(stage.locator('canvas')).toHaveCount(1);
  await expectDrawn(stage.locator('canvas'));
});

test('home page: a software renderer keeps the poster', async ({ page }) => {
  await page.goto('/');
  const live = page.locator('.live');
  await expect(live).toHaveAttribute('data-garden', 'off', { timeout: 20_000 });
  await expect(live.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.frame img')).toBeVisible();
});

test('home page: the live garden, when allowed, fades in exactly over the poster and answers the cards', async ({ page }) => {
  await page.addInitScript(() => { (window as any).__forceLiveGarden = true; });
  await page.goto('/');
  const live = page.locator('.live');
  await expect(live).toHaveAttribute('data-garden', 'on', { timeout: 20_000 });
  await expect(live).toHaveClass(/\bshown\b/, { timeout: 60_000 });
  await expect(live).toHaveAttribute('data-stage-still', '1');
  await expectDrawn(live.locator('canvas'));
  // both pictures shrunk to 192 wide differ by about 4 levels in 255; the poster moved by 2% of its width: 15 or more
  const diff = await page.evaluate(() => {
    const img = document.querySelector<HTMLImageElement>('.frame img')!, c = document.querySelector<HTMLCanvasElement>('.live canvas')!;
    const w = 192, h = Math.round((w * c.clientHeight) / c.clientWidth);
    const px = (src: CanvasImageSource) => {
      const k = document.createElement('canvas');
      k.width = w; k.height = h;
      const g = k.getContext('2d')!;
      g.drawImage(src, 0, 0, w, h);
      return g.getImageData(0, 0, w, h).data;
    };
    const a = px(img), b = px(c);
    let t = 0;
    for (let i = 0; i < a.length; i += 4) t += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    return t / (a.length / 4) / 3;
  });
  expect(diff, 'the live garden lies on the poster').toBeLessThan(8);
  // a card under the pointer makes its flag hop: the stage draws again, then sleeps
  await page.locator('.card[data-n="3"]').hover();
  await expect(live).not.toHaveAttribute('data-stage-still', '1');
  await expect(live).toHaveAttribute('data-stage-still', '1');
  await expectNoSeriousAxe(page);
});
