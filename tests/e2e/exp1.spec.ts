// Experiment 1 played to its end (task 2.8), on Playwright's virtual clock: with the mouse at 1280x720, with touch on a
// phone held upright (390x844) and with the keyboard only on a phone held sideways (844x390), each with wrong drops on
// the way; then at 200 % zoom (640x360) and 320 px wide. At the end: the comparison table (pot B's conditions, both
// heights, both results, as the logic decides them), the card "Quan sát chậu B", the conclusion, and axe. On the way
// each playthrough saves its steps to test-results/shots (the screenshots looked at before a task is reported done).
// Also: a finger that drags and swipes, the text spacing of WCAG 1.4.12 at every size, and (at each first still) a
// GPU that has nearly caught up with the 3D view.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import TEXT from '../../src/lib/content/exp1';
import * as L from '../../src/lib/logic/exp1.js';
import { expectNoSeriousAxe } from './axe';
import { finger, centre } from './touch';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';

const md = TEXT.md, app = TEXT.app;
type Cond = { water: boolean; minerals: boolean; air: boolean; light: boolean; temperature: number };
type Outcome = { key: string; causes: string[]; level: string; band: string; visual: { height: number } };
type Moment = 'day1' | 'day3' | 'day7' | 'day14' | 'after' | 'open' | 'results';
const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
const toast = (page: Page, text: string) => page.locator('.toast').filter({ hasText: text });

test.describe.configure({ timeout: 300_000 });

/** when each page was opened (for the first still: see still) */
const opened = new WeakMap<Page, number>();
/** the experiment on the virtual clock (running at its normal pace until the run), at a fixed quality: a slow software
 *  renderer would otherwise lower it in the middle, and the lower qualities fade the picture out and in */
async function open(page: Page) {
  opened.set(page, Date.now());
  await page.addInitScript(() => { (window as any).__testHooks = true; });
  await page.clock.install();
  await page.goto('/thi-nghiem/1?tier=phone');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
  await expect(card(page, 'potA')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}

/** a screenshot for the eyes (test-results/shots): not a check, so one that cannot be taken only leaves a note */
async function shot(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  try {
    await page.screenshot({ path: `test-results/shots/exp1-${width}x${height}-${name}.png`, timeout: 60_000 });
  } catch (e) {
    test.info().annotations.push({ type: 'shot', description: `${name}: ${(e as Error).message.split('\n')[0]}` });
  }
}

/** after BẮT ĐẦU THÍ NGHIỆM: the page's clock stops, and from then on it moves only when runTo moves it */
async function hold(page: Page) {
  const { mom, now } = await page.evaluate(() => ({ mom: (window as any).__labHooks.moments(), now: Date.now() }));
  for (const margin of [300, 1500, 4000]) {
    const t = await page.evaluate(() => Date.now());
    try {
      await page.clock.pauseAt(t + margin);
      return (name: Moment) => now + mom[name] * 1000;
    } catch {
      // the page's clock went past that time meanwhile: a little further on
    }
  }
  throw new Error('the page clock could not be stopped');
}
/** the page's clock moved on to a moment of the run, 200 ms at a time so the stage draws on the way (the camera's moves
 *  start on its frames); at the results, on until the picture is still */
async function runTo(page: Page, at: (name: Moment) => number, name: Moment) {
  const target = at(name);
  for (;;) {
    const now = await page.evaluate(() => Date.now());
    if (now >= target - 150) break;
    await page.clock.fastForward(Math.min(200, target - 150 - now));
  }
  await page.clock.runFor(150);
  if (name !== 'results') return;
  const done = async () => (await page.locator('#e1-compare').count()) > 0 && (await page.locator('[data-stage-still="1"]').count()) > 0;
  for (let i = 0; i < 40 && !(await done()); i++) await page.clock.runFor(250);
}
/** the fourteen days, the pots opening, the results, with a screenshot of the steps on the way; then the clock goes
 *  on at its normal pace again */
async function runToResults(page: Page) {
  const at = await hold(page);
  for (const m of ['day3', 'day14', 'open'] as const) {
    await runTo(page, at, m);
    await shot(page, `3-${m}`);
  }
  await runTo(page, at, 'results');
  await expect(page.locator('#e1-compare')).toBeAttached();
  await shot(page, '4-results');
  await page.clock.resume();
}

/** the results in the side panel, as the logic decides them for pot B's conditions */
async function expectResults(page: Page, B: Cond) {
  const o = L.evaluate(B) as Outcome;
  const resultB = o.key === 'healthy' ? md.compare.healthy
    : o.key === 'combo' ? (o.level === 'dead' ? app.comboDead : app.comboWeak)
    : o.key in md.obs ? md.obs[o.key as keyof typeof md.obs].result : md.temp[o.key as keyof typeof md.temp].result;
  const has = (f: keyof typeof md.compare.rows) => [md.compare.rows[f], md.compare.yes, B[f as 'water'] ? md.compare.yes : md.compare.lack];
  const rows = await page.locator('.results tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent!.trim())));
  expect(rows).toEqual([
    has('water'), has('minerals'), has('air'), has('light'),
    [md.compare.rows.temperature, md.compare.tempA, `${B.temperature} °C${o.band === 'ideal' ? ` – ${md.compare.tempA}` : ''}`],
    // pot A always grows from 10 to 25 cm; pot B to its outcome's height
    [app.heightNow, '25 cm', `${o.visual.height} cm`],
    [md.compare.rows.result, md.compare.healthy, resultB],
  ]);
  await expect(page.locator('.results thead th')).toHaveText([...md.compare.head]);
  const card = page.locator('section.observe');
  await expect(card.getByRole('heading', { level: 3 })).toHaveText(app.observeTitle);
  if (o.key === 'healthy') {
    await expect(card.locator('li')).toHaveText([...md.healthy.stemLeaf, ...md.healthy.roots]);
  } else if (o.key === 'combo') {
    // every cause listed, then the result of them together
    const name = (c: string) => (c in md.obs ? md.obs[c as keyof typeof md.obs].title : `${md.rowB.temperature}: ${md.temp[c as keyof typeof md.temp].range}`);
    await expect(card.locator('li')).toHaveText(o.causes.map(name));
    await expect(card).toContainText(`${app.resultLabel}: ${resultB}`);
  } else if (o.key in md.obs) {
    const obs = md.obs[o.key as keyof typeof md.obs] as Record<string, string | readonly string[]>;
    await expect(card.getByRole('heading', { level: 4 })).toHaveText(obs.title as string);
    const lines = Object.entries(obs).filter(([k]) => k in md.areas).flatMap(([, v]) => [...v]);
    await expect(card.locator('dd li')).toHaveText(lines);
    await expect(card).toContainText(`${app.resultLabel}: ${resultB}`);
  } else {
    const t = md.temp[o.key as keyof typeof md.temp];
    await expect(card.getByRole('heading', { level: 4 })).toHaveText(`${md.rowB.temperature}: ${t.range}`);
    await expect(card).toContainText(`${app.resultLabel}: ${t.result}`);
    await expect(card).toContainText(t.look);
  }
  await expect(page.locator('.conclusion')).toHaveText(app.conclusion);
  // and the 3D view says it too, for a screen reader
  await expect(page.locator('#scene-heading + p')).toContainText(`${app.heightNow}: ${md.placard.A} 25 cm, ${md.placard.B} ${o.visual.height} cm.`);
}

/** keyboard only: Tab (or Shift+Tab) until the target has the focus */
async function tabTo(page: Page, target: Locator, back = false) {
  for (let i = 0; i < 60; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}
/** keyboard only: pick a card, Tab to a place (Enter on a card puts the focus on the first place), Enter there */
async function keyPlace(page: Page, item: string, where: string) {
  await tabTo(page, card(page, item));
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, zone(page, where));
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toBeFocused();
}
/** how long the GPU takes to finish what the page has sent it so far (a fence on the 3D view's own context, timed
 *  from here: the virtual clock holds the page's timers and times its frames) */
async function gpuLag(page: Page) {
  const t = Date.now();
  await page.evaluate(() => new Promise<void>((resolve) => {
    const gl = [...document.querySelectorAll('[data-stage-status] canvas')].map((c) => (c as HTMLCanvasElement).getContext('webgl2')).find(Boolean)!;
    const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
    // polled between tasks with messages (the virtual clock holds the timers)
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      if (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) return ch.port2.postMessage(0);
      gl.deleteSync(s);
      ch.port1.close();
      resolve();
    };
    ch.port2.postMessage(0);
  }));
  return Date.now() - t;
}
/** the picture finished and the loop asleep. The first time after open, the GPU must also have nearly caught up (less
 *  work still queued than half the time it took to get there): the virtual clock times the 3D view's frames with a
 *  timer, which never waits for the GPU, so only the stage's bound on frames in flight keeps the page from sending
 *  frames far faster than a software GPU draws them. Without it the first still came with 1.6 to 4 times the time it
 *  took still queued (37 s of work at 1280x720; 0.02 to 0.09 with it, also under load), and the browser's own updates
 *  waited behind it: resize events, the end of the dragged copy's glide (26 s after a drop, task 2.9) */
async function still(page: Page) {
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-still', '1', { timeout: 60_000 });
  const t0 = opened.get(page);
  if (t0 === undefined) return;
  opened.delete(page);
  const took = Date.now() - t0, queued = await gpuLag(page);
  expect(queued, `the GPU work still queued at the first still (ms), against the ${took} ms it took`).toBeLessThan(took / 2);
}
/** a drag with the mouse, from a card to a place it can go (or to a point of the 3D view: a drop off every place);
 *  the toast that answers it is checked as soon as the card is let go, as it lives only a few seconds */
async function drag(
  page: Page, item: string, to: string | ((bench: { x: number; y: number; width: number; height: number }) => { x: number; y: number }), answer?: string,
) {
  const from = (await card(page, item).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 30, from.y + from.height / 2, { steps: 3 });
  await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
  let x: number, y: number;
  if (typeof to === 'string') {
    const z = (await zone(page, to).boundingBox())!;
    [x, y] = [z.x + z.width / 2, z.y + z.height / 2];
  } else ({ x, y } = to((await zone(page, 'bench').boundingBox())!));
  await page.mouse.move(x, y, { steps: 8 });
  await page.mouse.up();
  if (answer) await expect(toast(page, answer)).toBeVisible();
  // the copy's glide back is a web animation, which ends only on drawn frames: a software renderer shared by several
  // test browsers can hold them for seconds
  await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('dragged to the end, with wrong drops: lacking minerals at 32 °C', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, '1-start');
    // a tool before the pots, a pot dropped beside the table (under it, in the 3D view)
    await drag(page, 'water', 'bench', md.msg.placePotsFirst);
    await drag(page, 'potA', (b) => ({ x: b.x + b.width / 2, y: (b.y + b.height + 720) / 2 }), app.potOffTable);
    await expect(card(page, 'potA').locator('.tick')).toHaveCount(0);
    await drag(page, 'potA', 'bench', app.placedA);
    await drag(page, 'potB', 'bench', app.placedBoth);
    // a tool on the control pot, then the tools on pot B
    await drag(page, 'water', 'potA', app.toolOnControl);
    await drag(page, 'water', 'potB');
    await drag(page, 'gravel', 'potB');
    await expect(card(page, 'gravel').locator('.tick')).toBeVisible({ timeout: 30_000 });
    // 28 °C, four clicks on +
    const up = page.getByRole('button', { name: SHARED.temperature.up });
    for (let i = 0; i < 4; i++) await up.click();
    await expect(page.locator('output.temp')).toHaveText('32 °C');
    await still(page);
    await shot(page, '2-setup');
    await page.getByRole('button', { name: md.startButton }).click();
    // the last message of the setting up is gone from the side panel
    await expect(page.locator('.panel .last')).toHaveCount(0);
    await runToResults(page);
    await expectResults(page, { water: true, minerals: false, air: true, light: true, temperature: 32 });
    // the start button the focus was on has gone: the focus is on the results
    await expect(page.locator('#e1-compare')).toBeFocused();
    // the last step is the current one (in the row of steps, or the one line that stands for it)
    const progress = page.locator('.progress');
    await expect(progress.locator('.step[aria-current="step"]').or(progress.locator('.line'))).toContainText(md.steps[3]);
    await expectNoSeriousAxe(page);
    // every program the play drew had had its first use while the stage was loading: a first use can wait on the
    // driver (100 ms at a pot put down, on a real GPU: task 2.9)
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
  });
});

test.describe('touch, phone held upright (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('tapped to the end, with a wrong drop: a black bin at 28 °C (two causes)', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, '1-start');
    await card(page, 'potA').tap();
    await zone(page, 'bench').tap();
    await card(page, 'potB').tap();
    await zone(page, 'bench').tap();
    await expect(card(page, 'potB').locator('.tick')).toBeVisible();
    // a pot's information, at a tap
    await page.locator('[data-hotspot="potB"]').tap();
    const info = page.getByRole('dialog', { name: md.placard.B });
    await expect(info.getByRole('table')).toContainText(md.info.rows[0][1]);
    await info.getByRole('button', { name: SHARED.buttons.close }).tap();
    await expect(info).toBeHidden();
    // the black bin on the control pot first
    await card(page, 'blackBin').tap();
    await zone(page, 'potA').tap();
    await expect(toast(page, app.toolOnControl)).toBeVisible();
    await card(page, 'water').tap();
    await zone(page, 'potB').tap();
    await card(page, 'blackBin').tap();
    await zone(page, 'potB').tap();
    await expect(card(page, 'blackBin').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await still(page);
    await shot(page, '2-setup');
    // the start button is in the bottom sheet; the sheet closes as the days go by, so they can be watched
    await page.getByRole('button', { name: SHARED.sheet.open }).tap();
    await page.getByRole('button', { name: md.startButton }).tap();
    await expect(page.getByRole('button', { name: SHARED.sheet.open })).toHaveAttribute('aria-expanded', 'false');
    await runToResults(page);
    await expect(page.locator('.panel .task')).toHaveText(app.help[4]);
    await page.getByRole('button', { name: SHARED.sheet.open }).tap();
    await expect(page.locator('#e1-compare')).toBeVisible();
    await expectResults(page, { water: true, minerals: true, air: true, light: false, temperature: 28 });
    await shot(page, '5-results-sheet');
    await expectNoSeriousAxe(page);
  });
});

// a finger that drags (CDP touch events, with the browser's own panning): a card dragged onto the table, a card let go
// over the tray (it glides back, nothing happens), and a swipe along the tray, which scrolls it and moves no card
for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test.describe(`finger drags, ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, hasTouch: true });

    test('a card dragged onto the table, one let go over the tray, a swipe that scrolls the tray', async ({ page }) => {
      await open(page);
      await still(page);
      const strip = await page.locator('.tray.strip').count() > 0;
      // away from the tray, across the way it scrolls: up from the strip, to the right of the column
      const away = (p: { x: number; y: number }, d: number) => (strip ? { x: p.x, y: p.y - d } : { x: p.x + d, y: p.y });

      const a = centre((await card(page, 'potA').boundingBox())!);
      const f = await finger(page, a);
      await f.move(away(a, 40), 6);
      await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
      await f.move(centre((await zone(page, 'bench').boundingBox())!), 16);
      await f.up();
      await expect(toast(page, app.placedA)).toBeVisible();
      await expect(card(page, 'potA').locator('.tick')).toBeVisible();
      await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });

      // let go over the tray: it glides back to its place, and pot B is still to be placed
      const b = centre((await card(page, 'potB').boundingBox())!);
      const g = await finger(page, b);
      await g.move(away(b, 60), 8);
      await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
      await g.move(b, 8);
      await g.up();
      await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
      await expect(card(page, 'potB').locator('.tick')).toHaveCount(0);
      await expect(card(page, 'potB')).not.toHaveAttribute('aria-pressed', 'true');

      // a swipe along the tray: it scrolls, and no card is dragged or picked
      const scroller = page.locator('.tray .scroller');
      const at = () => scroller.evaluate((el) => [el.scrollLeft, el.scrollTop, el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
      const [x0, y0, wx, wy] = await at();
      expect(strip ? wx : wy).toBeGreaterThan(40);                  // the tools do not all fit: there is a way to scroll
      await page.evaluate(() => {
        const w = window as any;
        w.__dragged = false;
        new MutationObserver(() => { if (document.querySelector('.drag-ghost')) w.__dragged = true; }).observe(document.body, { childList: true, subtree: true });
      });
      const box = (await scroller.boundingBox())!;
      const s0 = strip ? { x: box.x + box.width * 0.8, y: box.y + box.height / 2 } : { x: box.x + box.width / 2, y: box.y + box.height * 0.8 };
      const s = await finger(page, s0);
      await s.move(strip ? { x: s0.x - 150, y: s0.y } : { x: s0.x, y: s0.y - 150 }, 12);
      await s.up();
      await expect.poll(async () => { const [x, y] = await at(); return strip ? x - x0 : y - y0; }).toBeGreaterThan(20);
      expect(await page.evaluate(() => (window as any).__dragged)).toBe(false);
      await expect(page.locator('[data-card][aria-pressed="true"]')).toHaveCount(0);
      await expect(page.locator('[data-zone]')).toHaveCount(0);
    });
  });
}

test.describe('keyboard only, phone held sideways (844x390)', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('played with Tab, Enter and Escape, with wrong drops: too cold (10 °C)', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, '1-start');
    // a tool before the pots
    await keyPlace(page, 'water', 'bench');
    await expect(toast(page, md.msg.placePotsFirst)).toBeVisible();
    await keyPlace(page, 'potA', 'bench');
    await keyPlace(page, 'potB', 'bench');
    await expect(toast(page, app.placedBoth)).toBeVisible();
    // Escape puts a picked card back
    await tabTo(page, card(page, 'clearBin'));
    await page.keyboard.press('Enter');
    await expect(zone(page, 'bench')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(card(page, 'clearBin')).toBeFocused();
    await expect(card(page, 'clearBin')).toHaveAttribute('aria-pressed', 'false');
    // a pot's information: its button over the 3D view, Escape gives the focus back
    const potA = page.locator('[data-hotspot="potA"]');
    await tabTo(page, potA);
    await page.keyboard.press('Enter');
    const info = page.getByRole('dialog', { name: md.placard.A });
    await expect(info.getByRole('table')).toContainText(md.info.rows[1][1]);
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();
    await expect(potA).toBeFocused();
    // the gravel on the control pot, then water on pot B
    await keyPlace(page, 'gravel', 'potA');
    await expect(toast(page, app.toolOnControl)).toBeVisible();
    await keyPlace(page, 'water', 'potB');
    // eighteen presses on −: 10 °C
    await tabTo(page, page.getByRole('button', { name: SHARED.temperature.down }));
    for (let i = 0; i < 18; i++) await page.keyboard.press('Enter');
    await expect(page.locator('output.temp')).toHaveText('10 °C');
    await expect(card(page, 'water').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await still(page);
    await shot(page, '2-setup');
    await tabTo(page, page.getByRole('button', { name: md.startButton }));
    await page.keyboard.press('Enter');
    await runToResults(page);
    await expect(page.locator('#e1-compare')).toBeFocused();
    await expectResults(page, { water: true, minerals: true, air: true, light: true, temperature: 10 });
    await expectNoSeriousAxe(page);
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: the page gets 640x360 CSS pixels and lays itself out in one column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one scrolling column, nothing wider than the screen or covered, down to 320 px: all five factors at 32 °C', async ({ page }) => {
    /** nothing sticks out sideways, is cut off, or covers something else (once the names have found their places) */
    const tidy = async (at: string) => {
      await expect.poll(() => sideways(page), at).toBeLessThanOrEqual(0);
      await expect.poll(() => outside(page), at).toEqual([]);
      await expect.poll(() => clipped(page), at).toEqual([]);
      await expect.poll(() => overlaps(page), at).toEqual([]);
    };
    await open(page);
    await expect(page.locator('.lab')).toHaveClass(/\bflow\b/);
    await tidy('open');
    const place = async (item: string, where: string) => {
      await card(page, item).focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, where)).toBeVisible();
      await tidy(`${item} picked`);
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
      await expect(card(page, item)).toBeFocused();
    };
    await place('potA', 'bench');
    await place('potB', 'bench');
    await place('water', 'potB');
    const up = page.getByRole('button', { name: SHARED.temperature.up });
    await up.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
    await expect(page.locator('output.temp')).toHaveText('32 °C');
    const start = page.getByRole('button', { name: md.startButton });
    await start.focus();
    await page.keyboard.press('Enter');
    await runToResults(page);
    await expectResults(page, { water: true, minerals: true, air: true, light: true, temperature: 32 });
    await expect(page.locator('#e1-compare')).toBeFocused();
    await tidy('results');
    await page.locator('.conclusion').scrollIntoViewIfNeeded();
    await expect(page.locator('.conclusion')).toBeInViewport();
    await expectNoSeriousAxe(page);
    // 320 CSS pixels wide (1280 at 400 %)
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy('results, 320 px');
    await shot(page, 'results-320');
  });
});

// WCAG 1.4.12: with wider lines, paragraphs, letters and words nothing is lost at any size, before and after a card
// is picked (when the places light up with their names over the 3D view)
test.describe('text spacing', () => {
  test('line 1.5, paragraphs 2 em, letters 0.12 em, words 0.16 em: nothing cut off, covered or off the screen', async ({ page }) => {
    await open(page);
    await textSpacing(page);
    for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 640, height: 360 }, { width: 320, height: 640 }]) {
      const at = `${vp.width}x${vp.height}`;
      await page.setViewportSize(vp);
      await expect.poll(() => sideways(page), at).toBeLessThanOrEqual(0);
      await expect.poll(() => outside(page), at).toEqual([]);
      await expect.poll(() => clipped(page), at).toEqual([]);
      await expect.poll(() => overlaps(page), at).toEqual([]);
      await card(page, 'potA').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'bench')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, pot A picked`).toEqual([]);
      await shot(page, 'text-spacing-picked');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-zone]')).toHaveCount(0);
    }
  });
});
