// The sound (task 2.5): one AudioContext for the whole visit, the garden bed under the effects, the sound button that
// lets the context sleep and wakes it again (and, saved as off, never makes one), the way home that lets it sleep;
// and the automatic level check of the prompt: every sound of the catalog rendered offline with SOUND.renderOffline
// peaks below 1.0 and none is silent.
import { test, expect, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 720 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any;
    w.__testHooks = true;
    const AC = window.AudioContext;
    const made: AudioContext[] = (w.__acs = []);
    w.AudioContext = class extends AC {
      constructor(o?: AudioContextOptions) {
        super(o);
        made.push(this);
      }
    };
  });
});

async function open(page: Page) {
  await page.goto('/thi-nghiem/1');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await page.waitForFunction(() => !!(window as any).__labHooks);
}
const contexts = (page: Page) => page.evaluate(() => (window as any).__acs.map((c: AudioContext) => c.state));
const audio = (page: Page) => page.evaluate(() => (window as any).__labHooks.counts().audio);

test('one context for the visit: the bed plays, the sound button and the way home let it sleep', async ({ page }) => {
  await open(page);
  // the first click (here the help button) at the latest: one context, running, and the bed under it
  await page.getByRole('button', { name: 'Hướng dẫn' }).click();
  await page.keyboard.press('Escape');
  await expect.poll(() => contexts(page)).toEqual(['running']);
  await expect.poll(async () => (await audio(page)).bed).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Tắt âm thanh' }).click();
  await expect.poll(() => contexts(page)).toEqual(['suspended']);
  await page.getByRole('button', { name: 'Bật âm thanh' }).click();
  await expect.poll(() => contexts(page)).toEqual(['running']);

  // home: the context sleeps and nothing sounds; back in an experiment the same context wakes up
  await page.getByRole('link', { name: 'Về trang chủ' }).click();
  // (the page changes once the camera has pulled back over the garden: slow on a busy software renderer)
  await expect(page.locator('[data-garden]')).toHaveCount(1, { timeout: 30_000 });
  await expect.poll(() => contexts(page)).toEqual(['suspended']);
  expect(await page.evaluate(() => (window as any).__labHooks)).toBeUndefined();
  expect(await page.evaluate(() => (window as any).__audioStats())).toMatchObject({ bed: 0, sources: 0, pump: false, armed: false });
  await page.getByRole('link', { name: /^Bắt đầu/ }).first().click();
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await expect.poll(() => contexts(page)).toEqual(['running']);
  const a = await audio(page);
  expect(a.contexts).toBe(1);
  expect(a.kits).toBe(1);
});

test('saved as off, the sound makes no context at all, not even at a click', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Tắt âm thanh' }).click();
  await page.reload();
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await page.getByRole('button', { name: 'Hướng dẫn' }).click();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  expect(await contexts(page)).toEqual([]);
  // turned on again: now there is one
  await page.getByRole('button', { name: 'Bật âm thanh' }).click();
  await expect.poll(() => contexts(page)).toEqual(['running']);
});

test('no sound of the catalog clips and none is silent; the bed stays far below the effects', async ({ page }) => {
  await open(page);
  const levels: Record<string, { peak: number; loud: number }> = await page.evaluate(() => (window as any).__labHooks.renderSounds());
  const names = Object.keys(levels);
  // the shared sounds, the material sounds of Experiment 1, the bed and everything at once
  for (const n of ['pick', 'wrong', 'step', 'click', 'page', 'tick', 'lift', 'finish', 'reset', 'claypot', 'pour', 'gravel', 'bin', 'bed', 'mix'])
    expect(names).toContain(n);
  console.log(names.map((n) => `${n.padEnd(8)} peak ${levels[n].peak.toFixed(3)}  loudest 50 ms ${(20 * Math.log10(levels[n].loud)).toFixed(1)} dB`).join('\n'));
  for (const [n, { peak, loud }] of Object.entries(levels)) {
    expect.soft(peak, `${n} clips`).toBeLessThan(1);
    expect.soft(loud, `${n} is silent`).toBeGreaterThan(n === 'bed' ? 1e-4 : 1e-3);
  }
  // the bed clearly underneath: its peak below the peak of every sound (the soft ticks of the days too), its loudest
  // moment at least 12 dB below the typical (median) event
  const events = names.filter((n) => n !== 'bed' && n !== 'mix');
  for (const n of events) expect.soft(levels.bed.peak, `the bed louder than ${n}`).toBeLessThan(levels[n].peak);
  const loud = events.map((n) => levels[n].loud).sort((a, b) => a - b);
  const median = loud[Math.floor(loud.length / 2)];
  expect(20 * Math.log10(median / levels.bed.loud)).toBeGreaterThan(12);
});
