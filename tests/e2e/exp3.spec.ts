// Experiment 3 ("5 yếu tố cần thiết cho sự sống của động vật") played to its end on Playwright's virtual clock: with
// the mouse at 1280x720 (real drags), with touch on a phone held upright (390x844, the controls in the sheet) and with
// the keyboard only on a phone held sideways (844x390), each with wrong drops and their messages on the way; then at
// 200 % zoom (640x360, one column) and 320 px wide. On the way: the progress bar as the logic's stepStates() says,
// both thermostats (cage 1 fixed, cage 2 locked until both chicks are in), the lid lifted off again, a chick's
// information, the start's confirmation (HỦY, then BẮT ĐẦU), the seven days with TẠM DỪNG, and the results' three tabs
// as the logic decides them, with axe at the start and on every tab. Also: two resets hold what a fresh start holds,
// and every sound of the catalog renders without clipping. Screenshots of the key moments go to test-results/exp3.
import { test, expect, type Page, type Locator } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import TEXT from '../../src/lib/content/exp3';
import * as L from '../../src/lib/logic/exp3.js';
import { expectNoSeriousAxe } from './axe';
import { finger, centre } from './touch';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settled } from './leftover';

const md = TEXT.md, app = TEXT.app;
type Cage2 = { food: boolean; water: boolean; oxygen: boolean; light: boolean; temperature: number };
type Outcome = ReturnType<typeof L.evaluate>;
type Moment = 'day1' | 'day2' | 'day3' | 'day4' | 'day5' | 'day6' | 'day7' | 'after' | 'results';
const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
const hot = (page: Page, id: string) => page.locator(`[data-hotspot="${id}"]`);
/** the newest toast with this text (the same message twice makes two) */
const toast = (page: Page, text: string) => page.locator('.toast').filter({ hasText: text }).last();
/** a cage's thermostat (a group named after the cage) and its buttons */
const dial = (page: Page, n: 1 | 2) => page.getByRole('group', { name: md.cageName[n], exact: true });
const stepBtn = (page: Page, n: 1 | 2, dir: 'up' | 'down') => dial(page, n).getByRole('button', { name: SHARED.temperature[dir] });
const startBtn = (page: Page) => page.getByRole('button', { name: md.startButton, exact: true });
const confirmDlg = (page: Page) => page.getByRole('dialog', { name: md.startButton });

test.describe.configure({ timeout: 300_000 });

/** when each page was opened (the first still waits for the GPU too: see still) */
const opened = new WeakMap<Page, number>();
/** the experiment on the virtual clock, at a fixed quality (a slow software renderer would lower it in the middle) */
async function open(page: Page) {
  opened.set(page, Date.now());
  await page.addInitScript(() => { (window as any).__testHooks = true; });
  await page.clock.install();
  await page.goto('/thi-nghiem/3?tier=phone');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
  await expect(card(page, 'cage1')).not.toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
}

/** a screenshot for the eyes (test-results/exp3): not a check, so one that cannot be taken only leaves a note */
async function shot(page: Page, name: string) {
  const { width, height } = page.viewportSize()!;
  try {
    await page.screenshot({ path: `test-results/exp3/exp3-${width}x${height}-${name}.jpg`, type: 'jpeg', quality: 70, timeout: 60_000 });
  } catch (e) {
    test.info().annotations.push({ type: 'shot', description: `${name}: ${(e as Error).message.split('\n')[0]}` });
  }
}

/** how long the GPU takes to finish what the page has sent it so far (see exp1.spec.ts) */
async function gpuLag(page: Page) {
  const t = Date.now();
  await page.evaluate(() => new Promise<void>((resolve) => {
    const gl = [...document.querySelectorAll('[data-stage-status] canvas')].map((c) => (c as HTMLCanvasElement).getContext('webgl2')).find(Boolean)!;
    const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
    gl.flush();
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
/** the picture finished and the loop asleep (the chicks rest a few seconds after the last change); the first time,
 *  the GPU must also have nearly caught up */
async function still(page: Page) {
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-still', '1', { timeout: 90_000 });
  const t0 = opened.get(page);
  if (t0 === undefined) return;
  opened.delete(page);
  const took = Date.now() - t0, queued = await gpuLag(page);
  expect(queued, `the GPU work still queued at the first still (ms), against the ${took} ms it took`).toBeLessThan(took / 2);
}

/** after BẮT ĐẦU: the page's clock stops, and from then on it moves only when runTo moves it */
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
/** the page's clock moved on to a moment of the run, 200 ms at a time so the stage draws on the way; at the results,
 *  on until the picture is still (the chicks rest a few seconds after the end) */
async function runTo(page: Page, at: (name: Moment) => number, name: Moment) {
  const target = at(name);
  for (;;) {
    const now = await page.evaluate(() => Date.now());
    if (now >= target - 150) break;
    await page.clock.fastForward(Math.min(200, target - 150 - now));
  }
  await page.clock.runFor(150);
  if (name !== 'results') return;
  const done = async () => (await page.locator('#e3-results').count()) > 0 && (await page.locator('[data-stage-still="1"]').count()) > 0;
  for (let i = 0; i < 80 && !(await done()); i++) await page.clock.runFor(250);
}
/** the seven days with a screenshot of some, then the results; the clock goes on at its normal pace again */
async function runToResults(page: Page, sick = 'day5') {
  await expect(page.locator('.caption')).toHaveText(md.days[0], { timeout: 30_000 });
  const at = await hold(page);
  for (const m of ['day1', 'day3', sick, 'day7'] as Moment[]) {
    await runTo(page, at, m);
    await expect(page.locator('#e3-run')).toHaveText(md.days[Number(m.slice(3)) - 1]);
    if (m === 'day1' || m === sick) await shot(page, `3-${m}`);
  }
  await runTo(page, at, 'after');
  await expect(page.locator('.caption')).toHaveText(md.after);
  await runTo(page, at, 'results');
  await expect(page.locator('#e3-results')).toBeAttached();
  await shot(page, '4-results');
  await page.clock.resume();
}

/** the progress bar: the step the logic's stepStates() calls active (the row of steps, or the one line for it) */
async function expectStep(page: Page, i: number) {
  const progress = page.locator('.progress');
  await expect(progress.locator('.step[aria-current="step"]').or(progress.locator('.line'))).toContainText(md.steps[i]);
}

/** the words of an outcome, as the texts give them (an independent copy of texts.ts, so the tests check it) */
const factorNames = (o: Outcome) => [...new Set(o.causes.map((c: string) => app.factorNames[c as keyof typeof app.factorNames]))];
const joined = (n: string[]) => (n.length < 2 ? n[0] ?? '' : `${n.slice(0, -1).join(', ')} ${app.and} ${n[n.length - 1]}`);
const resultOf = (o: Outcome) =>
  o.level === 'healthy' ? md.compare.healthy : o.level === 'dead' ? md.temp.cold.result
  : o.level === 'dying' ? app.levelText.dying : o.level === 'weak' ? app.levelText.weak : md.temp.cool.result;

/** the results' three tabs, as the logic decides them for cage 2's conditions; axe on each */
async function expectResults(page: Page, C: Cage2, axe = true) {
  const o = L.evaluate(C) as Outcome;
  const panel = (t: string) => page.locator(`#e3-panel-${t}`);
  const tabs = page.getByRole('tablist').getByRole('tab');
  await expect(tabs).toHaveText([app.compareTitle, app.analysisTitle, app.doneTitle]);
  // So sánh: both cages side by side
  await expect(page.getByRole('tab', { name: app.compareTitle })).toHaveAttribute('aria-selected', 'true');
  const has = (f: 'food' | 'water' | 'oxygen' | 'light') => [md.compare.rows[f], md.compare.yes, C[f] ? md.compare.yes : md.compare.lack];
  const rows = await panel('compare').locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent!.trim())));
  expect(rows).toEqual([
    has('food'), has('water'), has('oxygen'), has('light'),
    [md.compare.rows.temperature, md.compare.temp1, `${C.temperature}°C`],
    [app.weightLabel, md.cage1.weight, o.weight == null ? '—' : `65g → ${o.weight}g`],
    [md.compare.rows.result, md.compare.healthy, resultOf(o)],
  ]);
  await expect(panel('compare').locator('thead th')).toHaveText([...md.compare.head]);
  await expect(panel('compare').locator('.conclusion')).toHaveText(md.conclusion);
  if (axe) await expectNoSeriousAxe(page);

  // Phân tích: how cage 2 was set up, what its chick did
  await page.getByRole('tab', { name: app.analysisTitle }).click();
  await expect(panel('analysis')).toBeVisible();
  await expect(panel('compare')).toBeHidden();
  const an = await panel('analysis').locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent!.trim())));
  const F = ['food', 'water', 'oxygen', 'light'] as const;
  const T = md.temp[o.band as keyof typeof md.temp];
  expect(an).toEqual([
    ...F.map((f) => [md.factor[f], md.status[f][C[f] ? 0 : 1], md.analysis.effect[f][C[f] ? 'have' : 'lack']]),
    [md.factor.temperature, `${C.temperature}°C (${T.range})`, o.band === 'ideal' ? md.analysis.goodTemp : T.result],
  ]);
  const cards = panel('analysis').locator('.card h5');
  if (o.level === 'healthy') await expect(cards).toHaveCount(0);
  else await expect(cards).toHaveText(o.causes.map((c: string) => (c in md.obs ? md.obs[c as keyof typeof md.obs].title : `${app.tempLabel}: ${C.temperature}°C (${T.range})`)));
  if (o.causes.length > 1) {
    await expect(panel('analysis').locator('.combo')).toHaveText(o.level === 'dead' ? md.combo.dead : `${md.combo.lead} ${joined(factorNames(o))}. ${md.combo.tail}`);
  } else await expect(panel('analysis').locator('.combo')).toHaveCount(0);
  await expect(panel('analysis').locator('.verdict')).toHaveText(`${app.resultLabel}: ${resultOf(o)}`);
  if (axe) await expectNoSeriousAxe(page);

  // Hoàn thành: the five factors, the conclusion, the keywords
  await page.getByRole('tab', { name: app.doneTitle }).click();
  await expect(panel('done')).toBeVisible();
  await expect(panel('done').locator('.five li')).toHaveText([...md.done.items]);
  await expect(panel('done').locator('.keywords')).toHaveText(md.keywords);
  await expect(panel('done').locator('.conclusion')).toHaveText(md.done.conclusion);
  if (axe) await expectNoSeriousAxe(page);
  // the 3D view says it too, for a screen reader
  const lack = joined(factorNames(o));
  await expect(page.locator('#scene-heading + p')).toContainText(lack ? `${app.missingLabel}: ${lack}` : app.nothingMissing);
  return o;
}

/** keyboard only: Tab (or Shift+Tab) until the target has the focus */
async function tabTo(page: Page, target: Locator, back = false) {
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
    await page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
  }
  throw new Error(`Tab never reached ${target}`);
}
/** keyboard only: pick a card, Tab to a place (Enter on a card puts the focus on the first place), Enter there */
async function keyPlace(page: Page, item: string, where: string, answer?: string) {
  await tabTo(page, card(page, item));
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
  await tabTo(page, zone(page, where));
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toBeFocused();
  if (answer) await expect(toast(page, answer)).toBeVisible();
}
/** a drag with the mouse, from a card to a place it can go (or to a point of the 3D view); the toast that answers it
 *  is checked as soon as the card is let go */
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
  await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
}
/** a tap on a card, then on a place */
async function tapPlace(page: Page, item: string, where: string, answer?: string) {
  await card(page, item).tap();
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
  await zone(page, where).tap();
  if (answer) await expect(toast(page, answer)).toBeVisible();
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'false');
}
/** a chick's information table, from its button over the 3D view; closed with ĐÓNG */
async function chickInfo(page: Page, w: 'A' | 'B', how: 'click' | 'tap' = 'click') {
  await hot(page, 'chick' + w)[how]();
  const info = page.getByRole('dialog', { name: md.info.head[w === 'A' ? 1 : 2] });
  await expect(info.getByRole('table')).toContainText(md.info.rows[0][0]);
  await expect(info.locator('th, td').filter({ hasText: md.info.rows[5][1] }).first()).toBeVisible();
  await info.getByRole('button', { name: SHARED.buttons.close })[how]();
  await expect(info).toBeHidden();
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('dragged to the end with every wrong drop: no O₂ and no light at 33 °C (two causes)', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await expectStep(page, 0);
    await shot(page, '1-start');
    // a chick and a tool before the cages, a cage dropped beside the table
    await drag(page, 'chickA', 'bench', md.msg.placeCages);
    await drag(page, 'food', 'bench', md.msg.placeCages);
    await drag(page, 'cage1', (b) => ({ x: b.x + b.width / 2, y: Math.min(715, b.y + b.height + 40) }), md.msg.placeCages);
    await expect(card(page, 'cage1').locator('.tick')).toHaveCount(0);
    await drag(page, 'cage1', 'bench', app.cageOne);
    // the thermostat of cage 2 is locked, and says why (aria-disabled: Playwright would wait for it to be enabled)
    await expect(stepBtn(page, 2, 'up')).toHaveAttribute('aria-disabled', 'true');
    await stepBtn(page, 2, 'up').click({ force: true });
    await expect(toast(page, md.msg.placeCages)).toBeVisible();
    await expect(dial(page, 2).locator('output')).toHaveText('37 °C');
    await drag(page, 'cage2', 'bench', md.msg.placeChicks);
    // the wrong chick, a tool before the chicks
    await drag(page, 'chickB', 'cage1', md.msg.chickWrong);
    await drag(page, 'water', 'cage2', md.msg.placeChicks);
    await stepBtn(page, 2, 'down').click({ force: true });
    await expect(toast(page, md.msg.placeChicks)).toBeVisible();
    await drag(page, 'chickA', 'cage1', app.chickAOnly);
    await expectStep(page, 0);
    await drag(page, 'chickB', 'cage2', md.ok.chicksPlaced);
    await expectStep(page, 1);
    // tools on cage 1 and beside the cages
    await drag(page, 'food', 'cage1', md.msg.cage1Fixed);
    await drag(page, 'lid', 'cage1', md.msg.lidOnly2);
    await drag(page, 'lamp', 'bench', md.msg.lamp);
    // food and water into cage 2, the lid on, lifted off and on again
    await drag(page, 'food', 'cage2', app.foodOk);
    await drag(page, 'water', 'cage2', md.ok.water);
    await drag(page, 'lid', 'cage2', md.ok.lid);
    await expect(card(page, 'lid').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await hot(page, 'lid').click();
    await expect(toast(page, app.lidOpened)).toBeVisible();
    await expect(card(page, 'lid').locator('.tick')).toHaveCount(0);
    await expect(hot(page, 'lid')).toHaveCount(0);
    await drag(page, 'lid', 'cage2', md.ok.lid);
    // a chick's information, from the 3D view and from its card
    await chickInfo(page, 'A');
    await card(page, 'chickB').click();
    const infoB = page.getByRole('dialog', { name: md.info.head[2] });
    await expect(infoB).toBeVisible();
    await infoB.getByRole('button', { name: SHARED.buttons.close }).click();
    // cage 1's temperature does not change; cage 2's goes down to 33 °C
    await stepBtn(page, 1, 'up').click({ force: true });
    await expect(toast(page, md.msg.fixedTemp)).toBeVisible();
    await expect(dial(page, 1).locator('output')).toHaveText('37 °C');
    for (let i = 0; i < 4; i++) await stepBtn(page, 2, 'down').click();
    await expect(dial(page, 2).locator('output')).toHaveText('33 °C');
    await expect(card(page, 'lid').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await still(page);
    await shot(page, '2-setup');
    // the confirmation: HỦY changes nothing, BẮT ĐẦU starts
    await startBtn(page).click();
    await expect(confirmDlg(page)).toBeVisible();
    await expect(confirmDlg(page)).toContainText(md.confirm.text);
    await confirmDlg(page).getByRole('button', { name: md.confirm.cancel }).click();
    await expect(confirmDlg(page)).toBeHidden();
    await expectStep(page, 1);
    await startBtn(page).click();
    await confirmDlg(page).getByRole('button', { name: md.confirm.ok, exact: true }).click();
    await expect(confirmDlg(page)).toBeHidden();
    await expectStep(page, 2);
    // after the start nothing changes: the thermostat is gone, and a drop (the lamp into cage 2, during a pause) only
    // sounds wrong: no message, no tick, no lid to lift, the cage still without its lamp
    await expect(dial(page, 2)).toHaveCount(0);
    await expect(page.locator('section.run td.lack')).toHaveText(joined(['O₂', 'ánh sáng']));
    await page.getByRole('button', { name: SHARED.sequence.pause }).click();
    const before = await page.locator('.toast').allTextContents();
    await drag(page, 'lamp', 'cage2');
    expect((await page.locator('.toast').allTextContents()).filter((t) => !before.includes(t))).toEqual([]);
    await expect(toast(page, app.lampOk)).toHaveCount(0);
    await expect(card(page, 'lamp').locator('.tick')).toHaveCount(0);
    await expect(hot(page, 'lid')).toHaveCount(0);
    const after = await page.evaluate(() => (window as any).__labHooks.state());
    expect(after.logic.items.lamp).toBe(false);
    expect(after.logic.cage2.light).toBe(false);
    expect(after.used).not.toContain('lamp');
    await page.getByRole('button', { name: SHARED.sequence.resume }).click();
    await expect(page.locator('section.run td.lack')).toHaveText(joined(['O₂', 'ánh sáng']));
    await runToResults(page, 'day5');
    await expectStep(page, 3);
    const o = await expectResults(page, { food: true, water: true, oxygen: false, light: false, temperature: 33 });
    expect(o.level).toBe('dying');
    await shot(page, '5-done');
    // a chick's information ends with both weights and results, as the comparison table says them
    await hot(page, 'chickB').click();
    const infoEnd = page.getByRole('dialog', { name: md.info.head[2] });
    const rows = infoEnd.locator('tbody tr');
    await expect(rows).toHaveCount(md.info.rows.length + 2);
    await expect(rows.nth(-2).locator('th, td')).toHaveText([app.weightLabel, md.cage1.weight, `65g → ${o.weight}g`]);
    await expect(rows.last().locator('th, td')).toHaveText([md.compare.rows.result, md.compare.healthy, app.levelText.dying]);
    await infoEnd.getByRole('button', { name: SHARED.buttons.close }).click();
    await expect(infoEnd).toBeHidden();
  });

  test('cage 2\'s − and + held down: on and on after 400 ms, every 90 ms, stopping at 0 °C and 60 °C', async ({ page }) => {
    await open(page);
    for (const [item, where] of [['cage1', 'bench'], ['cage2', 'bench'], ['chickA', 'cage1'], ['chickB', 'cage2']]) await keyPlace(page, item, where);
    const out = dial(page, 2).locator('output');
    await expect(stepBtn(page, 2, 'up')).not.toHaveAttribute('aria-disabled', 'true');
    await expect(out).toHaveText('37 °C');
    await stepBtn(page, 2, 'down').scrollIntoViewIfNeeded();
    // the page's clock stands: it moves only by the held time (the click that ends a hold adds nothing)
    await hold(page);
    const held = async (dir: 'up' | 'down', ms: number) => {
      const b = (await stepBtn(page, 2, dir).boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      if (ms) await page.clock.runFor(ms);
      await page.mouse.up();
    };
    // 1 s: steps at 400, 490 … 940 ms
    await held('up', 1000);
    await expect(out).toHaveText('44 °C');
    await held('up', 4000);
    await expect(out).toHaveText('60 °C');
    await held('up', 0);
    await expect(out).toHaveText('60 °C');
    await held('down', 6500);
    await expect(out).toHaveText('0 °C');
    await held('down', 0);
    await expect(out).toHaveText('0 °C');
    expect((await page.evaluate(() => (window as any).__labHooks.state())).logic.cage2.temperature).toBe(0);
  });
});

test.describe('touch, phone held upright (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('tapped to the end, with wrong drops: everything at 34 °C (healthy)', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, '1-start');
    await tapPlace(page, 'cage2', 'bench', app.cageTwo);
    await tapPlace(page, 'cage1', 'bench', md.msg.placeChicks);
    await tapPlace(page, 'chickA', 'cage2', md.msg.chickWrong);
    await tapPlace(page, 'chickB', 'cage2', app.chickBOnly);
    await tapPlace(page, 'chickA', 'cage1', md.ok.chicksPlaced);
    await chickInfo(page, 'B', 'tap');
    await tapPlace(page, 'water', 'cage1', md.msg.cage1Fixed);
    await tapPlace(page, 'water', 'cage2', md.ok.water);
    await tapPlace(page, 'lamp', 'cage2', app.lampOk);
    await tapPlace(page, 'food', 'cage2', app.foodOk);
    // the controls are in the bottom sheet
    await page.getByRole('button', { name: SHARED.sheet.open }).tap();
    await stepBtn(page, 1, 'down').tap({ force: true });
    await expect(toast(page, md.msg.fixedTemp)).toBeVisible();
    for (let i = 0; i < 3; i++) await stepBtn(page, 2, 'down').tap();
    await expect(dial(page, 2).locator('output')).toHaveText('34 °C');
    await shot(page, '2-setup-sheet');
    await startBtn(page).tap();
    await confirmDlg(page).getByRole('button', { name: md.confirm.ok, exact: true }).tap();
    // the sheet closes as the days go by, so they can be watched
    await expect(page.getByRole('button', { name: SHARED.sheet.open })).toHaveAttribute('aria-expanded', 'false');
    await runToResults(page, 'day4');
    await page.getByRole('button', { name: SHARED.sheet.open }).tap();
    await expect(page.locator('#e3-results')).toBeVisible();
    const o = await expectResults(page, { food: true, water: true, oxygen: true, light: true, temperature: 34 });
    expect(o.level).toBe('healthy');
    await shot(page, '5-results-sheet');
  });
});

test.describe('keyboard only, phone held sideways (844x390)', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('played with Tab, Enter and Escape, with wrong drops: only water, the lid lifted off, 25 °C (cold)', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, '1-start');
    await keyPlace(page, 'lid', 'bench', md.msg.placeCages);
    await keyPlace(page, 'cage1', 'bench', app.cageOne);
    await keyPlace(page, 'cage2', 'bench', md.msg.placeChicks);
    // Escape puts a picked card back
    await tabTo(page, card(page, 'chickA'));
    await page.keyboard.press('Enter');
    await expect(zone(page, 'bench')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(card(page, 'chickA')).toBeFocused();
    await expect(card(page, 'chickA')).toHaveAttribute('aria-pressed', 'false');
    await keyPlace(page, 'chickA', 'cage2', md.msg.chickWrong);
    await keyPlace(page, 'chickA', 'cage1', app.chickAOnly);
    await keyPlace(page, 'chickB', 'cage2', md.ok.chicksPlaced);
    await keyPlace(page, 'lid', 'cage1', md.msg.lidOnly2);
    await keyPlace(page, 'water', 'bench', md.msg.water);
    await keyPlace(page, 'water', 'cage2', md.ok.water);
    await keyPlace(page, 'lid', 'cage2', md.ok.lid);
    // the lid's button over the 3D view lifts it off again; the button goes, the focus goes to the lid's card
    await tabTo(page, hot(page, 'lid'));
    await page.keyboard.press('Enter');
    await expect(toast(page, app.lidOpened)).toBeVisible();
    await expect(hot(page, 'lid')).toHaveCount(0);
    await expect(card(page, 'lid')).toBeFocused();
    // a chick's information: its button over the 3D view, Escape gives the focus back
    const chickA = hot(page, 'chickA');
    await tabTo(page, chickA);
    await page.keyboard.press('Enter');
    const info = page.getByRole('dialog', { name: md.info.head[1] });
    await expect(info.getByRole('table')).toContainText(md.info.rows[4][1]);
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();
    await expect(chickA).toBeFocused();
    // cage 1's thermostat says it is fixed; twelve presses on cage 2's −: 25 °C
    await tabTo(page, stepBtn(page, 1, 'up'));
    await page.keyboard.press('Enter');
    await expect(toast(page, md.msg.fixedTemp)).toBeVisible();
    await tabTo(page, stepBtn(page, 2, 'down'));
    for (let i = 0; i < 12; i++) await page.keyboard.press('Enter');
    await expect(dial(page, 2).locator('output')).toHaveText('25 °C');
    await page.keyboard.press('Space');
    await expect(dial(page, 2).locator('output')).toHaveText('24 °C');
    await page.keyboard.press('Shift+Tab');
    await expect(stepBtn(page, 2, 'up')).not.toBeFocused();
    await tabTo(page, stepBtn(page, 2, 'up'));
    await page.keyboard.press('Enter');
    await expect(dial(page, 2).locator('output')).toHaveText('25 °C');
    await expect(card(page, 'water').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await still(page);
    await shot(page, '2-setup');
    // the confirmation by keyboard: Escape closes it (the focus back on the start button), Enter on BẮT ĐẦU starts
    await tabTo(page, startBtn(page));
    await page.keyboard.press('Enter');
    await expect(confirmDlg(page)).toBeVisible();
    await expect(confirmDlg(page).getByRole('button', { name: md.confirm.cancel })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(confirmDlg(page)).toBeHidden();
    await expect(startBtn(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(confirmDlg(page)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(confirmDlg(page).getByRole('button', { name: md.confirm.ok, exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(confirmDlg(page)).toBeHidden();
    // TẠM DỪNG holds the days, TIẾP TỤC goes on
    const pause = page.getByRole('button', { name: SHARED.sequence.pause });
    await tabTo(page, pause);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: SHARED.sequence.resume })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(pause).toBeFocused();
    await runToResults(page, 'day6');
    // the focus is on the results; the tabs by arrow keys
    await expect(page.locator('#e3-results')).toBeFocused();
    const o = await expectResults(page, { food: false, water: true, oxygen: true, light: false, temperature: 25 });
    expect(o.level).toBe('dead');
    // the three tabs share one row (a long name wraps inside its tab)
    const tops = await page.locator('section.results [role="tab"]').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(tops).toHaveLength(3);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);
    const tab = (t: string) => page.getByRole('tab', { name: t });
    await tab(app.doneTitle).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(app.compareTitle)).toBeFocused();
    await expect(tab(app.compareTitle)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tab(app.doneTitle)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(tab(app.analysisTitle)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Tab');
    await expect(page.locator('#e3-panel-analysis')).toBeFocused();
    await shot(page, '5-analysis');
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: the page gets 640x360 CSS pixels and lays itself out in one column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one scrolling column, nothing wider than the screen or covered, down to 320 px: food, water and lamp at 37 °C', async ({ page }) => {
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
    await place('cage1', 'bench');
    await place('cage2', 'bench');
    await place('chickA', 'cage1');
    await place('chickB', 'cage2');
    await place('food', 'cage2');
    await place('water', 'cage2');
    await place('lamp', 'cage2');
    await tidy('set up');
    const start = startBtn(page);
    await start.focus();
    await page.keyboard.press('Enter');
    await expect(confirmDlg(page)).toBeVisible();
    await tidy('confirmation');
    await confirmDlg(page).getByRole('button', { name: md.confirm.ok, exact: true }).click();
    await runToResults(page);
    await tidy('results');
    const o = await expectResults(page, { food: true, water: true, oxygen: true, light: true, temperature: 37 });
    expect(o.key).toBe('warm');
    await tidy('results, done');
    await page.locator('#e3-panel-done .keywords').scrollIntoViewIfNeeded();
    await expect(page.locator('#e3-panel-done .keywords')).toBeInViewport();
    // 320 CSS pixels wide (1280 at 400 %)
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy('results, 320 px');
    // held upright, the panel is the bottom sheet: open it to reach the tabs
    const sheet = page.getByRole('button', { name: SHARED.sheet.open, exact: true });
    if (await sheet.isVisible()) {
      await sheet.click();
      await expect(page.getByRole('button', { name: SHARED.sheet.close })).toHaveAttribute('aria-expanded', 'true');
    }
    await page.getByRole('tab', { name: app.compareTitle }).click();
    await expect(page.locator('#e3-panel-compare')).toBeVisible();
    // the open sheet lies over the tray by design, so only cut-off text and sideways scrolling are looked for here
    await expect.poll(() => sideways(page), 'compare, 320 px').toBeLessThanOrEqual(0);
    await expect.poll(() => clipped(page), 'compare, 320 px').toEqual([]);
    await shot(page, 'results-320');
  });
});

// WCAG 1.4.12: with wider lines, paragraphs, letters and words nothing is lost at any size, before and after a card
// is picked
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
      await card(page, 'cage1').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'bench')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, cage 1 picked`).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-zone]')).toHaveCount(0);
    }
  });
});

// a finger that drags (CDP touch events, with the browser's own panning): a cage dragged onto the table
test.describe('finger drag, 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('a cage dragged onto the table with a finger lands in its place', async ({ page }) => {
    await open(page);
    await still(page);
    const a = centre((await card(page, 'cage1').boundingBox())!);
    const f = await finger(page, a);
    await f.move({ x: a.x, y: a.y - 40 }, 6);
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
    await f.move(centre((await zone(page, 'bench').boundingBox())!), 16);
    await f.up();
    await expect(toast(page, app.cageOne)).toBeVisible();
    await expect(card(page, 'cage1').locator('.tick')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.drag-ghost')).toHaveCount(0, { timeout: 30_000 });
  });
});

test.describe('sounds', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('no sound of the catalog clips and none is silent', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__testHooks = true; });
    await page.goto('/thi-nghiem/3?tier=phone');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
    const levels: Record<string, { peak: number; loud: number }> = await page.evaluate(() => (window as any).__labHooks.renderSounds());
    const names = Object.keys(levels);
    for (const n of ['cage', 'peep', 'peepWeak', 'chirp', 'tray', 'bowl', 'lamp', 'lid', 'lidOff', 'confetti', 'page', 'tick', 'finish', 'wrong', 'click', 'bed', 'mix']) expect(names).toContain(n);
    console.log(names.map((n) => `${n.padEnd(9)} peak ${levels[n].peak.toFixed(3)}  loudest 50 ms ${(20 * Math.log10(levels[n].loud)).toFixed(1)} dB`).join('\n'));
    for (const [n, { peak, loud }] of Object.entries(levels)) {
      expect.soft(peak, `${n} clips`).toBeLessThan(1);
      expect.soft(loud, `${n} is silent`).toBeGreaterThan(n === 'bed' ? 1e-4 : 1e-3);
    }
    const events = names.filter((n) => n !== 'bed' && n !== 'mix');
    for (const n of events) expect.soft(levels.bed.peak, `the bed louder than ${n}`).toBeLessThan(levels[n].peak);
  });
});

// Leftovers: reset in the middle of the days and after them; the lab holds what a fresh start holds
test.describe('leftovers', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('two resets (in the middle of the days, after them) hold what a fresh start holds', async ({ page }) => {
    test.setTimeout(300_000);
    await countLive(page);
    const cdp = await page.context().newCDPSession(page);
    await page.addInitScript(() => { (window as any).__testHooks = true; });
    await page.goto('/thi-nghiem/3?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'cage1')).not.toHaveAttribute('aria-disabled', 'true');
    await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settled(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    const place = async (item: string, where: string) => {
      await card(page, item).focus();
      await page.keyboard.press('Enter');
      await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
      await expect(card(page, item)).toHaveAttribute('aria-pressed', 'false');
    };
    const reset = async () => {
      await page.getByRole('button', { name: SHARED.reset.button }).click();
      const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
      await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
      await expect(confirm).toBeHidden();
      await expect(card(page, 'cage1').locator('.tick')).toHaveCount(0);
    };
    const setUp = async (lid: boolean) => {
      await place('cage1', 'bench');
      await place('cage2', 'bench');
      await place('chickA', 'cage1');
      await place('chickB', 'cage2');
      await place('food', 'cage1');
      await expect(toast(page, md.msg.cage1Fixed)).toBeVisible();
      await place('water', 'cage2');
      if (lid) await place('lid', 'cage2');
      await startBtn(page).click();
      await confirmDlg(page).getByRole('button', { name: md.confirm.ok, exact: true }).click();
    };
    // a run interrupted in the middle of its days, its info dialog seen on the way
    const interrupted = async () => {
      await setUp(true);
      await expect(page.locator('.caption')).toHaveText(md.days[1], { timeout: 30_000 });
      await reset();
    };
    await interrupted();
    // a run to its end (the confetti too), then the second reset
    await setUp(false);
    await expect(page.locator('#e3-results')).toBeAttached({ timeout: 60_000 });
    await page.getByRole('tab', { name: app.doneTitle }).click();
    await reset();
    await settled(page);
    await page.waitForTimeout(1500);
    const after = await count(page, cdp);
    console.log('fresh', brief(fresh), '\nafter', brief(after));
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

    // a third reset: exactly the same again, the nodes kept off the page too (the first resets may leave Svelte's
    // one-time template caches, as in leftover.spec.ts)
    await interrupted();
    await settled(page);
    await page.waitForTimeout(1500);
    const third = await count(page, cdp);
    console.log('third', brief(third));
    expect(steady(third)).toEqual(steady(after));
  });
});
