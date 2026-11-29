// Experiment 6 (PART 2) in the browser, on Playwright's virtual clock moved to the lab's named moments: young plants
// from a mung bean seed, a sweet potato root, a potato tuber and a kalanchoe leaf, in four pots. Three whole plays,
// each with other pots and another way of moving things: with the mouse at 1280x720 (two pots, every wrong move on
// the way, the locked start, the magnifier, TẠM DỪNG, a pot's close-up, the results of two pots), with a finger on an
// upright phone (all four pots, the panel in the bottom sheet) and with the keyboard alone on a phone held sideways
// (two other pots, where the focus goes when a button takes itself away); in all three the magnifier's chip while
// the days are held lies under none of the frame's things over the picture. Then: NGÀY 14 taking away what had the
// focus (the magnifier's close-up, its places), 200 % zoom (one scrolling column, nothing cut off or covered; a pot
// that does not grow picked at NGÀY 14), wider text spacing at five sizes, three resets that leave what a fresh start
// holds, and every sound of the catalog rendered offline without clipping. Screenshots for the eyes go to
// logs/exp6-shots.
import { test, expect, type Page } from '@playwright/test';
import TEXT from '../../src/lib/content/exp6';
import { SHARED, fmt } from '../../src/lib/content/shared';
import { fill, resolveMsg } from '../../src/lib/core/messages';
import { T6 } from '../../src/lib/experiments/exp6/texts';
import { expectNoSeriousAxe } from './axe';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settle } from './leftover';
import { card, drag, hold, keyPlace, moments, open, runTo, shot, state, still, tabTo, tap, toast, touchDrag, zone } from './exp6-helpers';

const md = TEXT.md, app = TEXT.app;
const msg = (k: string) => resolveMsg(6, TEXT, k)!;
/** the sounds of experiment 6 (src/lib/experiments/exp6/sounds.ts) */
const SOUNDS = ['claypot', 'plop', 'pour', 'lens', 'sprout', 'card', 'grow'];
const START = md.start.replace(/^▶\s*/, '');
const backName = (used: number) => (used === 4 ? md.back : app.backSome).replace(/^←\s*/, '');
const water = (i: number) => fill(md.right.water, { pot: i + 1 });
test.describe.configure({ mode: 'parallel', timeout: 600_000 });
test.use({ actionTimeout: 30_000 });

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (the shared dev server runs without its websocket, HMR off: Vite's own client complains about it)
  const vite = /WebSocket connection to 'ws:|\[vite\]|Vite server/;
  page.on('console', (m) => { if (m.type() === 'error' && !vite.test(m.text())) errors.push(m.text()); });
  // the shared dev server reloads the page when another experiment's files change: say so, as the lab starts again
  let loads = 0;
  page.on('load', () => { if (++loads > 1) console.warn(`exp6: the page was loaded again (${loads})`); });
  return errors;
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** the magnifier's close-up (its name goes on with what it shows) */
const lens = (page: Page) => page.getByRole('button', { name: T6.lensClose.split(':')[0] });
const hotspot = (page: Page, i: number) => page.locator(`[data-hotspot="zoom${i}"]`);
const caption = (page: Page) => page.locator('.mid .caption');
const chip = (page: Page) => page.locator('.e6-overlay .chip');
/** the description of the picture for screen readers */
const sceneText = (page: Page) => page.locator('section[aria-labelledby="scene-heading"] p');
/** the day or stage the THỜI GIAN card shows as now */
/** the panel's one current chip: a day, then (from CÂY CON on, NGÀY 14 done) a stage of the growing up */
const now = (page: Page) => page.locator('.panel li[aria-current="step"]');
/** the overlay's chips that lie under the frame's things over the picture (none may) */
const chipsCovering = (page: Page) => page.evaluate(() => {
  const boxes = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)]
    .map((e) => [e.textContent!.trim(), e.getBoundingClientRect()] as const).filter(([, r]) => r.width > 0 && r.height > 0);
  const chips = boxes('.e6-overlay .chip'), ui = boxes('.mid-top > *, .mid .controls > *, .mid .caption');
  const hit = (p: DOMRect, q: DOMRect) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1;
  return chips.flatMap(([a, p]) => ui.filter(([, q]) => hit(p, q)).map(([b]) => `${a} × ${b}`));
});
/** the layout at this size, polled with the clock moving (a stage built again for a new size lays the HTML over it
 *  only at its first frame): nothing wider than the screen, sticking out, cut off or covered */
async function tidy(page: Page, at: string) {
  const layout = async () => {
    await page.clock.runFor(100);
    return { sideways: Math.max(0, await sideways(page)), outside: await outside(page), clipped: await clipped(page), overlaps: await overlaps(page), chips: await chipsCovering(page) };
  };
  await expect.poll(layout, { message: at, timeout: 30_000 }).toEqual({ sideways: 0, outside: [], clipped: [], overlaps: [], chips: [] });
}
/** the results in the side panel, for the pots used: the lines, the table's rows, the diagram and the conclusion */
async function expectResults(page: Page, used: number[]) {
  await expect(page.locator('#e6-result')).toHaveText(md.result.title);
  await expect(page.locator('.panel .results .lines li')).toHaveText(used.map((i) => md.result.lines[i]));
  await expect(page.locator('.panel table tbody th')).toHaveText(used.map((i) => md.table.rows[i][0]));
  await expect(page.locator('.panel table tbody td.from')).toHaveText(used.map((i) => md.table.rows[i][2]));
  await expect(page.locator('.panel .chain')).toHaveCount(used.length);
  await expect(page.locator('.panel .conclusion')).toContainText(md.result.conclusion);
  await expect(page.locator('.panel .task')).toContainText(md.result.sentence);
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('two pots (1 and 3), every wrong move, the locked start, the magnifier, TẠM DỪNG, a close-up, the results', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, 'm01-start');
    // the start is locked, and says why, until a pot has its sample and its water
    const start = button(page, START);
    await expect(start).toHaveAttribute('aria-disabled', 'true');
    await expect(start).toHaveAttribute('aria-describedby', 'e6-locked');
    await expect(page.locator('#e6-locked')).toHaveText(T6.startLocked);
    await start.click({ force: true });
    await expect(toast(page, T6.startLocked)).toBeVisible();
    expect((await state(page)).logic.started).toBe(false);

    await drag(page, card(page, 'sample1'), 'bench', app.potFirst);
    await drag(page, card(page, 'pot0'), 'place1', md.msg.potWrong);
    await drag(page, card(page, 'pot0'), 'place0', md.right.pot);
    await drag(page, card(page, 'pot2'), 'place2', md.right.pot);
    await runTo(page, 'settled');
    await expect(card(page, 'pot0').locator('.tick')).toBeVisible();
    await drag(page, card(page, 'lens'), 'in0', app.lensEmpty);
    await drag(page, card(page, 'can'), 'in0', md.msg.waterOff);
    await drag(page, card(page, 'sample0'), 'in2', md.msg.wrong0);
    await drag(page, card(page, 'sample0'), 'in0', md.right.sample0);
    await drag(page, card(page, 'sample2'), 'in2', md.right.sample2);
    await drag(page, card(page, 'can'), 'bench', md.msg.waterOff);
    await drag(page, card(page, 'lens'), 'bench', app.lensOff);
    await drag(page, card(page, 'can'), 'in0', water(0));
    await drag(page, card(page, 'can'), 'in2', water(2));
    await expect(start).not.toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('#e6-locked')).toHaveCount(0);
    await runTo(page, 'settled');
    await still(page);
    await shot(page, 'm02-ready');
    expect((await state(page)).logic).toMatchObject({ pots: [true, false, true, false], samples: [true, false, true, false], watered: [true, false, true, false] });

    // the magnifier over the potato's eyes; a click puts it away and the focus goes to its card
    await drag(page, card(page, 'lens'), 'in2', app.lensOn);
    await expect(chip(page)).toHaveText(md.lens[2]);
    // its name says what a click does, then what it shows; the description of the picture names it too
    await expect(lens(page)).toHaveAccessibleName(fmt(T6.lensClose, md.lens[2]));
    await expect(sceneText(page)).toContainText(`${md.tools.lens}: ${md.lens[2].toLocaleLowerCase('vi')}`);
    await still(page);
    await shot(page, 'm03-lens');
    await lens(page).click();
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'lens')).toBeFocused();
    await still(page);

    await start.click();
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    // TẠM DỪNG holds the days; with the picture at rest a pot dragged now is refused: the pots are fixed
    await button(page, SHARED.sequence.pause).click();
    await still(page);
    await drag(page, card(page, 'pot1'), 'bench', app.locked);
    const before = (await moments(page)).plantlets;
    await page.clock.runFor(3000);
    expect(Math.abs((await moments(page)).plantlets - before)).toBeLessThan(0.05);
    // the magnifier while the days are held: its chip goes below TIẾP TỤC and the day's caption, never under them
    await drag(page, card(page, 'lens'), 'in2', app.lensOn);
    await still(page);
    await expect(chip(page)).toHaveText(md.lens[2]);
    await expect.poll(() => chipsCovering(page)).toEqual([]);
    await shot(page, 'm03b-lens-paused');
    await lens(page).click();
    await expect(lens(page)).toHaveCount(0);
    await still(page);
    await button(page, SHARED.sequence.resume).click();
    // the run goes on by itself: the clock stands still for the short words of each moment
    await hold(page);
    await runTo(page, 'day2', 0.4);
    await expect(caption(page)).toHaveText(md.days[1]);
    await expect(toast(page, md.right.germ)).toBeVisible();
    await runTo(page, 'day4');
    await expect(now(page)).toHaveText(md.days[2]);
    await shot(page, 'm04-day4');
    await runTo(page, 'plantlets');
    await expect(caption(page)).toHaveText(md.plantlets);
    await runTo(page, 'plantlets', 0.7);
    await expect(toast(page, `${md.right.made[0]} ${md.right.made[2]}`)).toBeVisible();
    await expect(page.locator('.panel .made li')).toHaveText([md.right.made[0], md.right.made[2]]);
    // the card CÂY CON ĐÃ HÌNH THÀNH keeps them: they are not the panel's last message too
    await expect(page.locator('.panel .last')).toHaveCount(0);
    await page.clock.resume();
    // only the cards of the pots used, and the progress at CÂY CON and PHÂN LOẠI
    await expect(page.locator('[data-card]')).toHaveCount(2);
    await expect(card(page, 'card0')).toContainText(md.classify.cards[0]);
    await expect(card(page, 'card2')).toContainText(md.classify.cards[2]);
    await expect(page.locator('.panel .task')).toContainText(msg('classTask'));
    await still(page);
    await shot(page, 'm05-plantlets');

    // a pot's close-up: its name over it, QUAY LẠI QUAN SÁT CÁC CHẬU (two pots used) at the bottom
    await hotspot(page, 0).click();
    await expect(button(page, backName(2))).toBeVisible();
    await expect(chip(page)).toHaveText(md.zoom[0]);
    await still(page);
    await expect.poll(() => chipsCovering(page)).toEqual([]);
    await shot(page, 'm06-zoom0');
    await button(page, backName(2)).click();
    await expect(button(page, backName(2))).toHaveCount(0);
    await still(page);

    await drag(page, card(page, 'card0'), 'plant2', md.msg.classWrong);
    await drag(page, card(page, 'card0'), 'plant0', md.right.classOne);
    await drag(page, card(page, 'card2'), 'plant2', `${md.right.classOne} ${app.classAllSome}`);
    await expect(page.locator('.panel .task')).toContainText(msg('growTask'));
    await expect(sceneText(page)).toContainText(fmt(T6.withSample, md.pots[0], `${md.stages.young.toLocaleLowerCase('vi')}, ${fmt(T6.cardIn, md.classify.cards[0])}`));
    await runTo(page, 'settled');
    await still(page);
    await shot(page, 'm07-classified');
    await button(page, app.keepGoing).click();
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await hold(page);
    for (const k of ['young', 'growing', 'mature'] as const) {
      await runTo(page, k);
      await expect(caption(page)).toHaveText(md.stages[k]);
      await expect(now(page)).toHaveText(md.stages[k]);
    }
    await shot(page, 'm08-mature');
    await page.clock.resume();
    await runTo(page, 'results');
    await expect(page.locator('#e6-result')).toBeFocused();
    await expectResults(page, [0, 2]);
    // the description of the picture: the grown plants, their cards and the tags over them
    for (const i of [0, 2]) {
      const has = [md.stages.mature.toLocaleLowerCase('vi'), fmt(T6.cardIn, md.classify.cards[i]), fmt(T6.tagOver, md.compare[i])].join(', ');
      await expect(sceneText(page)).toContainText(fmt(T6.withSample, md.pots[i], has));
    }
    expect((await state(page)).steps).not.toContain('todo');
    await still(page);
    await shot(page, 'm09-results');
    await expectNoSeriousAxe(page);
    // every program the end drew (the grown plants, their flowers and pods, the flags) had had its first use while the
    // stage was loading (task 2.9)
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('touch, 390x844 (upright)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('all four pots with a finger, the panel in the bottom sheet', async ({ page }) => {
    const errors = watchErrors(page);
    const handle = page.locator('.panel .handle');
    const sheet = async (open: boolean) => {
      if ((await handle.getAttribute('aria-expanded')) !== String(open)) await tap(page, handle);
      await expect(handle).toHaveAttribute('aria-expanded', String(open));
      await expect(handle).toHaveText(open ? SHARED.sheet.close : SHARED.sheet.open);
    };
    await open(page);
    await still(page);
    await shot(page, 't01-start');
    await touchDrag(page, card(page, 'sample3'), 'bench', app.potFirst);
    for (let i = 0; i < 4; i++) await touchDrag(page, card(page, 'pot' + i), 'place' + i, md.right.pot);
    await runTo(page, 'settled');
    for (let i = 0; i < 4; i++) await touchDrag(page, card(page, 'sample' + i), 'in' + i, md.right[`sample${i}` as 'sample0']);
    for (let i = 0; i < 4; i++) await touchDrag(page, card(page, 'can'), 'in' + i, water(i));
    await runTo(page, 'settled');
    await still(page);
    await shot(page, 't02-ready');
    await touchDrag(page, card(page, 'lens'), 'in3', app.lensOn);
    await expect(chip(page)).toHaveText(md.lens[3]);
    await still(page);
    await shot(page, 't03-lens');
    await tap(page, lens(page));
    await expect(lens(page)).toHaveCount(0);

    await sheet(true);
    await shot(page, 't04-sheet');
    await tap(page, button(page, START));
    await sheet(false);
    // TẠM DỪNG at once (NGÀY 14, which takes the magnifier's card away, is 8.8 s on); the magnifier then: its chip goes
    // below TIẾP TỤC and the day's caption, never under them
    await tap(page, button(page, SHARED.sequence.pause));
    await expect(button(page, SHARED.sequence.resume)).toBeVisible();
    await still(page);
    await touchDrag(page, card(page, 'lens'), 'in3', app.lensOn);
    await still(page);
    await expect(chip(page)).toHaveText(md.lens[3]);
    await expect.poll(() => chipsCovering(page)).toEqual([]);
    await shot(page, 't04b-lens-paused');
    await tap(page, lens(page));
    await expect(lens(page)).toHaveCount(0);
    await still(page);
    await tap(page, button(page, SHARED.sequence.resume));
    await expect(button(page, SHARED.sequence.pause)).toBeVisible();
    await runTo(page, 'plantlets');
    await still(page);
    await shot(page, 't05-plantlets');
    await expect(page.locator('[data-card]')).toHaveCount(4);

    await tap(page, hotspot(page, 3));
    await expect(button(page, backName(4))).toBeVisible();
    await expect(chip(page)).toHaveText(md.zoom[3]);
    await still(page);
    await expect.poll(() => chipsCovering(page)).toEqual([]);
    await shot(page, 't06-zoom3');
    await tap(page, button(page, backName(4)));
    await expect(button(page, backName(4))).toHaveCount(0);
    await still(page);

    for (let i = 0; i < 3; i++) await touchDrag(page, card(page, 'card' + i), 'plant' + i, md.right.classOne);
    await touchDrag(page, card(page, 'card3'), 'plant3', `${md.right.classOne} ${md.right.classAll}`);
    await sheet(true);
    await tap(page, button(page, app.keepGoing));
    await expect(button(page, app.keepGoing)).toHaveCount(0);
    await sheet(false);
    expect((await state(page)).paused).toBe(false);
    await runTo(page, 'results');
    await still(page);
    await shot(page, 't07-results');
    await sheet(true);
    await expectResults(page, [0, 1, 2, 3]);
    await shot(page, 't08-results-sheet');
    await expectNoSeriousAxe(page);
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('keyboard, 844x390', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('Tab and Enter only: pots 2 and 4, wrong drops, the magnifier, TẠM DỪNG, a close-up, where the focus goes', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'k01-start');
    // the focus starts on the page's first thing (tabTo refuses to start from the page itself)
    await page.keyboard.press('Tab');
    const start = button(page, START);
    await tabTo(page, start);
    await page.keyboard.press('Enter');
    await expect(toast(page, T6.startLocked)).toBeVisible();
    await keyPlace(page, card(page, 'pot3'), 'place1', md.msg.potWrong);
    await keyPlace(page, card(page, 'pot3'), 'place3', md.right.pot);
    await keyPlace(page, card(page, 'pot1'), 'place1', md.right.pot);
    await keyPlace(page, card(page, 'lens'), 'in3', app.lensEmpty);
    await keyPlace(page, card(page, 'sample3'), 'in1', md.msg.wrong3);
    await keyPlace(page, card(page, 'sample3'), 'in3', md.right.sample3);
    await keyPlace(page, card(page, 'sample1'), 'in1', md.right.sample1);
    await keyPlace(page, card(page, 'can'), 'in1', water(1));
    await keyPlace(page, card(page, 'can'), 'in3', water(3));
    await runTo(page, 'settled');
    await keyPlace(page, card(page, 'lens'), 'in1', app.lensOn);
    await expect(chip(page)).toHaveText(md.lens[1]);
    await still(page);
    await shot(page, 'k02-lens');
    await tabTo(page, lens(page));
    await page.keyboard.press('Enter');
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'lens')).toBeFocused();

    // BẮT ĐẦU QUAN SÁT goes away as it is pressed: the focus goes to TẠM DỪNG, which came in its place
    await tabTo(page, start);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.resume)).toBeFocused();
    const before = (await moments(page)).plantlets;
    await page.clock.runFor(4000);
    expect(Math.abs((await moments(page)).plantlets - before)).toBeLessThan(0.05);
    // the magnifier while the days are held: its chip goes below TIẾP TỤC and the day's caption, never under them
    await still(page);
    await keyPlace(page, card(page, 'lens'), 'in1', app.lensOn);
    await still(page);
    await expect(chip(page)).toHaveText(md.lens[1]);
    await expect.poll(() => chipsCovering(page)).toEqual([]);
    await shot(page, 'k02b-lens-paused');
    await tabTo(page, lens(page));
    await page.keyboard.press('Enter');
    await expect(card(page, 'lens')).toBeFocused();
    await still(page);
    await tabTo(page, button(page, SHARED.sequence.resume));
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await runTo(page, 'day7');
    await shot(page, 'k03-day7');
    await runTo(page, 'plantlets');
    await expect(button(page, SHARED.sequence.pause)).toHaveCount(0);
    // TẠM DỪNG had the focus as it went away: the frame sends it to the task, never to the page
    await expect.poll(() => page.evaluate(() => !!document.activeElement?.matches('.panel .task, [aria-controls="panel-more"]'))).toBe(true);
    await expect(page.locator('[data-card]')).toHaveCount(2);

    // a pot's close-up from its own button over the picture; going back, the focus returns to that button
    await still(page);
    await tabTo(page, hotspot(page, 3));
    await page.keyboard.press('Enter');
    await expect(button(page, backName(2))).toBeFocused();
    await expect(chip(page)).toHaveText(md.zoom[3]);
    await still(page);
    await shot(page, 'k04-zoom3');
    await page.keyboard.press('Enter');
    await expect(hotspot(page, 3)).toBeFocused();

    await keyPlace(page, card(page, 'card3'), 'bench', md.msg.classWrong);
    await keyPlace(page, card(page, 'card3'), 'plant1', md.msg.classWrong);
    await keyPlace(page, card(page, 'card3'), 'plant3', md.right.classOne);
    await keyPlace(page, card(page, 'card1'), 'plant1', `${md.right.classOne} ${app.classAllSome}`);
    // TIẾP TỤC TUA NHANH goes away as it is pressed: the focus to TẠM DỪNG again, then to the results' heading
    await tabTo(page, button(page, app.keepGoing));
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await runTo(page, 'results');
    await expect(page.locator('#e6-result')).toBeFocused();
    await expectResults(page, [1, 3]);
    await still(page);
    await shot(page, 'k05-results');
    expect(errors).toEqual([]);
  });
});

test.describe('NGÀY 14, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('NGÀY 14 puts the magnifier away: its close-up or its places had the focus, and the focus goes to the first new card', async ({ page }) => {
    const errors = watchErrors(page);
    const place = async (item: string, where: string) => {
      await card(page, item).focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    const reset = async () => {
      await page.getByRole('button', { name: SHARED.reset.button }).click();
      const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
      await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
      await expect(confirm).toBeHidden();
      await expect(card(page, 'pot0')).toBeVisible();
      await expect(card(page, 'pot0').locator('.tick')).toHaveCount(0);
    };
    /** pot 1 set up and its days started, the clock held (the checks around NGÀY 14 do not race the days) */
    const days = async () => {
      await place('pot0', 'place0');
      await expect(card(page, 'pot0').locator('.tick')).toBeVisible();
      await place('sample0', 'in0');
      await place('can', 'in0');
      await runTo(page, 'settled');
      await button(page, START).focus();
      await page.keyboard.press('Enter');
      await expect(button(page, SHARED.sequence.pause)).toBeFocused();
      await hold(page);
    };
    await open(page);
    await still(page);
    // the close-up open over the soil since NGÀY 4, its button with the focus
    await days();
    await runTo(page, 'day4');
    await place('lens', 'in0');
    await expect(lens(page)).toBeVisible();
    await lens(page).focus();
    await runTo(page, 'day14');
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'card0')).toBeFocused();
    await still(page);
    await shot(page, 'f01-day14');
    await page.clock.resume();
    await reset();
    await still(page);
    // the magnifier picked at NGÀY 7, the focus on a place
    await days();
    await runTo(page, 'day7');
    await card(page, 'lens').focus();
    await page.keyboard.press('Enter');
    await expect(card(page, 'lens')).toHaveAttribute('aria-pressed', 'true');
    await expect(zone(page, 'bench')).toBeFocused();
    await runTo(page, 'day14');
    await expect(page.locator('[data-zone]')).toHaveCount(0);
    await expect(card(page, 'card0')).toBeFocused();
    await page.clock.resume();
    expect(errors).toEqual([]);
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: 640x360 CSS pixels, one scrolling column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one column, nothing wider than the screen, cut off or covered: start, picked, plantlets, close-up, results', async ({ page }) => {
    const errors = watchErrors(page);
    const place = async (item: string, where: string) => {
      await card(page, item).focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    await open(page);
    await expect(page.locator('.lab')).toHaveClass(/\bflow\b/);
    await tidy(page, 'open');
    await card(page, 'pot0').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'place0')).toBeVisible();
    // each place shows its pot's number only, and its name starts with it (WCAG 2.5.3)
    await expect(zone(page, 'place0')).toHaveAccessibleName(fmt(T6.zoneName, '1', md.places[0]));
    const names = await page.locator('[data-zone]').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label') ?? e.textContent!.trim(), e.textContent!.trim()]));
    expect(names).toHaveLength(5);
    expect(names.filter(([name, shown]) => !name.startsWith(shown))).toEqual([]);
    await tidy(page, 'pot picked');
    await zone(page, 'place0').focus();
    await page.keyboard.press('Enter');
    await place('sample0', 'in0');
    await place('can', 'in0');
    await runTo(page, 'settled');
    await button(page, START).focus();
    await page.keyboard.press('Enter');
    // a pot that does not grow picked at NGÀY 7, the focus on a place: NGÀY 14 takes the pots' cards and their places
    // away, and the focus goes to the first new card (the clock held: NGÀY 7 to NGÀY 14 is only 2.2 s)
    await hold(page);
    await runTo(page, 'day7');
    await card(page, 'pot1').focus();
    await page.keyboard.press('Enter');
    await expect(card(page, 'pot1')).toHaveAttribute('aria-pressed', 'true');
    await expect(zone(page, 'bench')).toBeFocused();
    await runTo(page, 'day14');
    await expect(page.locator('[data-zone]')).toHaveCount(0);
    await expect(card(page, 'card0')).toBeFocused();
    await page.clock.resume();
    await runTo(page, 'plantlets');
    await tidy(page, 'plantlets');
    await hotspot(page, 0).focus();
    await page.keyboard.press('Enter');
    await expect(button(page, backName(1))).toBeFocused();
    await still(page);
    await tidy(page, 'close-up');
    await shot(page, 'z01-zoom0');
    await page.keyboard.press('Enter');
    await place('card0', 'plant0');
    await expect(toast(page, `${md.right.classOne} ${app.classAllSome}`)).toBeVisible();
    await button(page, app.keepGoing).focus();
    await page.keyboard.press('Enter');
    await runTo(page, 'results');
    await expect(page.locator('#e6-result')).toHaveText(md.result.title);
    await tidy(page, 'results');
    await shot(page, 'z02-results');
    await page.locator('.panel .conclusion').scrollIntoViewIfNeeded();
    await expect(page.locator('.panel .conclusion')).toBeInViewport();
    await expectNoSeriousAxe(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy(page, 'results, 320 px');
    await shot(page, 'z03-results-320');
    expect(errors).toEqual([]);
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
      await tidy(page, at);
      // the picture at rest first: the places of a card picked are laid over the picture as it is drawn
      await still(page);
      await card(page, 'pot0').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'place0')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, a pot picked`).toEqual([]);
      await shot(page, 's01-picked-spaced');
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-zone]')).toHaveCount(0);
    }
  });
});

test.describe('leftovers and sounds, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('three resets hold what a fresh start holds', async ({ page }) => {
    await countLive(page);
    await page.addInitScript(() => { (window as any).__testHooks = true; });
    const cdp = await page.context().newCDPSession(page);
    const place = async (item: string, where: string) => {
      await card(page, item).focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    const reset = async () => {
      await page.getByRole('button', { name: SHARED.reset.button }).click();
      const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
      await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
      await expect(confirm).toBeHidden();
      await expect(card(page, 'pot0')).toBeVisible();
      await expect(card(page, 'pot0').locator('.tick')).toHaveCount(0);
    };
    await page.goto('/thi-nghiem/6?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'pot0')).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    // one pot set up, a wrong drop and its toast, the magnifier, and the days started: reset while they run
    const days = async () => {
      await place('pot0', 'place0');
      await expect(card(page, 'pot0').locator('.tick')).toBeVisible();
      await place('sample1', 'bench');
      await expect(toast(page, app.potFirst)).toBeVisible();
      await place('sample0', 'in0');
      await place('can', 'in0');
      await place('lens', 'in0');
      await expect(lens(page)).toBeVisible();
      await expect(button(page, START)).not.toHaveAttribute('aria-disabled', 'true');
      await button(page, START).click();
      await expect(button(page, SHARED.sequence.pause)).toBeVisible();
      await page.waitForTimeout(1500);
      await reset();
    };
    await days();
    // three pots, reset while their samples fall in
    for (const i of [1, 2, 3]) await place('pot' + i, 'place' + i);
    await expect(card(page, 'pot3').locator('.tick')).toBeVisible();
    for (const i of [1, 2, 3]) await place('sample' + i, 'in' + i);
    await page.waitForTimeout(300);
    await reset();
    await settle(page);
    await page.waitForTimeout(1500);
    const after = await count(page, cdp);
    console.log('fresh', brief(fresh), '\nafter', brief(after));
    // no shader first used once the stage was ready, at the slowest tier too (task 2.9)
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
    await days();
    await settle(page);
    await page.waitForTimeout(1500);
    const third = await count(page, cdp);
    console.log('third', brief(third));
    expect(steady(third)).toEqual(steady(after));
  });

  test('every sound of the catalog renders without clipping and none is silent', async ({ page }) => {
    await open(page);
    const levels: Record<string, { peak: number; loud: number }> = await page.evaluate(() => (window as any).__labHooks.renderSounds());
    const names = Object.keys(levels);
    for (const n of [...SOUNDS, 'pick', 'wrong', 'click', 'page', 'tick', 'finish', 'reset', 'bed', 'mix']) expect(names).toContain(n);
    console.log(names.map((n) => `${n.padEnd(10)} peak ${levels[n].peak.toFixed(3)}  loudest 50 ms ${(20 * Math.log10(levels[n].loud)).toFixed(1)} dB`).join('\n'));
    for (const [n, { peak, loud }] of Object.entries(levels)) {
      expect.soft(peak, `${n} clips`).toBeLessThan(1);
      expect.soft(loud, `${n} is silent`).toBeGreaterThan(n === 'bed' ? 1e-4 : 1e-3);
    }
    for (const n of SOUNDS) expect.soft(levels.bed.peak, `the bed louder than ${n}`).toBeLessThan(levels[n].peak);
  });
});
