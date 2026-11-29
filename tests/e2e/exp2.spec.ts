// Experiment 2 played to its end on Playwright's virtual clock: with the mouse at 1280x720 (real drags of the tray's
// tools and of the O₂ / CO₂ molecules), with touch on a phone held upright (390x844, taps and a finger's drags) and
// with the keyboard only on a phone held sideways (844x390), each with wrong moves and their messages on the way; then
// at 200 % zoom (640x360, then 320 px wide), with the WCAG text spacing at five sizes, axe at the start and at the
// end, two resets against a fresh start, and the sounds' levels.
import { test, expect, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import { expectNoSeriousAxe } from './axe';
import { finger, centre } from './touch';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as stillLeft } from './leftover';
import { app, calm, card, drag, drawnAt, hot, keyPlace, md, mol, open, settle, sheet, shot, spot, state, still, subBtn, tabTo, tapZone, toast, topicBtn, zone } from './exp2-helpers';
import { EXTRA } from '../../src/lib/experiments/exp2/texts';

test.describe.configure({ timeout: 400_000 });
test.use({ actionTimeout: 30_000 });

/** a message key of the logic, as the screen says it (md.msg, then md.prompt, then app) */
const say = (k: string): string => (md.msg as any)[k] ?? (md.prompt as any)[k] ?? (app as any)[k];
const logic = async (page: Page) => (await state(page)).logic;
const handle = (page: Page) => page.locator('.panel .handle');

/** the end: the heading, the conclusion, what was learned, the summary, the synthesis and its second name */
async function expectFinish(page: Page) {
  await expect(page.locator('#e2-finish')).toHaveText(md.finish.title);
  await expect(page.locator('.side-cell')).toContainText(md.conclusion);
  for (const l of md.learned) await expect(page.locator('.side-cell')).toContainText(l);
  await expect(page.locator('.side-cell table')).toBeVisible();
  expect((await logic(page)).finished).toBe(true);
  await expect(page.locator('.lab .top')).toContainText(md.steps[3]);
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('dragged to the end, molecules too, with wrong moves', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    // a tool before the pot, then the pot
    await drag(page, card(page, 'water'), 'table', say('potOff'));
    await expect(topicBtn(page, 'air')).toHaveAttribute('aria-disabled', 'true');
    await expect(topicBtn(page, 'air')).toHaveAccessibleDescription(md.msg.potOff);
    await drag(page, card(page, 'pot'), 'table', md.placed);
    await still(page);
    await expect(topicBtn(page, 'air')).not.toHaveAttribute('aria-disabled', 'true');
    // the magnifier on the bare table (away from the plant, whose own places lie over the middle of the table), then
    // on the leaf; its round window put away with a click
    await drag(page, card(page, 'magnifier'), 'table', say('magOff'));
    await drag(page, card(page, 'magnifier'), 'leaf', app.magLeaf);
    await still(page);
    await expect(page.locator('.lens')).toBeVisible();
    await page.locator('.lens').click();
    await expect(page.locator('.lens')).toHaveCount(0);
    await expect(card(page, 'magnifier')).toBeFocused();
    // a part of the plant read about
    await hot(page, 'stem').click();
    await expect(page.getByRole('dialog')).toContainText(md.parts.stem.text);
    await page.keyboard.press('Escape');

    // TRAO ĐỔI KHÍ: respiration, a wrong molecule first
    await topicBtn(page, 'air').click();
    await subBtn(page, 'resp').click();
    await calm(page);
    // a molecule dropped back where it was: the logic answers null, it floats back without a word
    await drag(page, mol(page, 'co2-env'), 'env');
    await expect(toast(page, md.prompt.respPrompt1)).toHaveCount(0);
    expect((await logic(page)).resp.step).toBe(0);
    await drag(page, mol(page, 'co2-env'), 'leaf', say('respWrongIn'));
    await drag(page, mol(page, 'o2-env'), 'leaf', md.right.respIn.text);
    await calm(page);
    // the four molecules of the second move: four names (the gas and where it is), in one named group
    const names = await page.locator('[data-pick]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    expect(names).toHaveLength(4);
    expect(new Set(names).size).toBe(4);
    await expect(page.getByRole('group', { name: EXTRA.gases })).toBeVisible();
    await drag(page, mol(page, 'o2-leaf'), 'env', say('respWrongOut'));
    await drag(page, mol(page, 'co2-leaf'), 'env', md.right.respOut.text);
    await calm(page);
    await shot(page, 'mouse-resp-done');
    // photosynthesis
    await subBtn(page, 'photo').click();
    await calm(page);
    await drag(page, mol(page, 'o2-env'), 'leaf', say('photoWrongIn'));
    await drag(page, mol(page, 'co2-env'), 'leaf', md.right.photoIn.text);
    await calm(page);
    await drag(page, mol(page, 'o2-leaf'), 'env', md.right.photoOut.text);
    await calm(page);
    expect((await logic(page)).airDone).toBe(true);
    await expect(topicBtn(page, 'water')).toHaveClass(/\bnext\b/);

    // TRAO ĐỔI NƯỚC VÀ CHẤT KHOÁNG: the can before its part, on the leaf, then on the soil
    await topicBtn(page, 'water').click();
    // the box dropped on the plant while a topic is under way: it lifts itself at once, so it never hides the roots
    await drag(page, card(page, 'box'), 'plant');
    await settle(page);
    await expect(toast(page, app.boxLifted).first()).toBeVisible();
    await expect(toast(page, app.boxOn)).toHaveCount(0);
    await expect(hot(page, 'box')).toHaveCount(0);
    expect((await logic(page)).box).toBe(false);
    await drag(page, card(page, 'water'), 'soil', say('waterWhen'));
    await subBtn(page, 'water').click();
    await drag(page, card(page, 'water'), 'leaf', say('waterWrong'));
    await drag(page, card(page, 'minerals'), 'soil', say('mineralsWhen'));
    await drag(page, card(page, 'water'), 'soil', md.wm.waterRight);
    await drawnAt(page, 'beads');
    await shot(page, 'mouse-beads');
    await still(page);
    // the can again, its part done: the logic answers null, nothing is said
    await drag(page, card(page, 'water'), 'soil');
    await expect(toast(page, app.alreadyDone)).toHaveCount(0);
    await subBtn(page, 'minerals').click();
    await drag(page, card(page, 'minerals'), 'stem', say('mineralsWrong'));
    await drag(page, card(page, 'minerals'), 'soil', md.wm.mineralsRight);
    await still(page);
    await expectFinish(page);
    await shot(page, 'mouse-finish');
    await expectNoSeriousAxe(page);
    // TƯƠNG TÁC TỔNG HỢP, then back to the table: the button has its second name
    await page.getByRole('button', { name: md.finish.synthesis, exact: true }).click();
    await calm(page);
    await expect(page.locator('.side-cell')).toContainText(md.flows.soilFlow);
    await page.getByRole('button', { name: app.backToTable }).click();
    await expect(page.getByRole('button', { name: md.finish.review })).toBeVisible();
    // (VỀ BÀN QUAN SÁT went away with the focus: the results' title has it)
    await expect(page.locator('#e2-finish')).toBeFocused();
  });
});

test.describe('touch, phone held upright (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('tapped and dragged with a finger to the end', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await card(page, 'pot').tap();
    await tapZone(page, 'table');
    await expect(toast(page, md.placed).first()).toBeVisible();
    await still(page);
    // water first, from the sheet
    await sheet(page);
    await topicBtn(page, 'water').tap();
    // (chosen from the keyboard: the sheet goes down with the button, the focus goes to the sheet's handle)
    await subBtn(page, 'water').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: SHARED.sheet.open })).toHaveAttribute('aria-expanded', 'false');
    await expect(handle(page)).toBeFocused();
    await card(page, 'water').tap();
    await tapZone(page, 'soil');
    await expect(toast(page, md.wm.waterRight).first()).toBeVisible();
    await still(page);
    // the bag dragged by a finger onto the soil
    await sheet(page);
    await subBtn(page, 'minerals').tap();
    const a = centre((await card(page, 'minerals').boundingBox())!);
    const f = await finger(page, a);
    await f.move({ x: a.x, y: a.y - 40 }, 6);
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
    await spot(page, 'soil', (p) => f.move(p, 8));
    await f.up();
    await expect(toast(page, md.wm.mineralsRight).first()).toBeVisible();
    await still(page);
    // the gases: taps, and one molecule dragged by a finger
    await sheet(page);
    await topicBtn(page, 'air').tap();
    await subBtn(page, 'resp').tap();
    await calm(page);
    await shot(page, 'touch-resp');
    await mol(page, 'o2-env').tap();
    await tapZone(page, 'leaf');
    await expect(toast(page, md.right.respIn.text).first()).toBeVisible();
    await calm(page);
    const m = centre((await mol(page, 'co2-leaf').boundingBox())!);
    const g = await finger(page, m);
    await g.move({ x: m.x + 30, y: m.y - 20 }, 6);
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 30_000 });
    // (the middle of the air around the leaf is the leaf's own place: the finger goes where the air is lit)
    await spot(page, 'env', (p) => g.move(p, 8));
    await g.up();
    await expect(toast(page, md.right.respOut.text).first()).toBeVisible();
    await calm(page);
    await sheet(page);
    await subBtn(page, 'photo').tap();
    await calm(page);
    await mol(page, 'co2-env').tap();
    await tapZone(page, 'leaf');
    await calm(page);
    await mol(page, 'o2-leaf').tap();
    await tapZone(page, 'env');
    await expect(toast(page, md.right.photoOut.text).first()).toBeVisible();
    await calm(page);
    // the camera back at the table, the molecules gone: the focus goes to the sheet's handle (the results are in it)
    await expect(handle(page)).toBeFocused();
    await sheet(page);
    await expectFinish(page);
    await shot(page, 'touch-finish');
    await expectNoSeriousAxe(page);
    // TƯƠNG TÁC TỔNG HỢP from the keyboard: the sheet goes down, the focus to its handle; back at the table the same
    await page.getByRole('button', { name: md.finish.synthesis, exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(handle(page)).toBeFocused();
    await calm(page);
    await page.getByRole('button', { name: app.backToTable }).focus();
    await page.keyboard.press('Enter');
    await expect(handle(page)).toBeFocused();
  });
});

test.describe('keyboard only, phone held sideways (844x390)', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('played with Tab, Enter and Escape, with wrong moves', async ({ page }) => {
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await keyPlace(page, card(page, 'minerals'), 'table', say('potOff'));
    await keyPlace(page, card(page, 'pot'), 'table', md.placed);
    // Escape puts a picked card back
    await tabTo(page, card(page, 'box'));
    await page.keyboard.press('Enter');
    await expect(card(page, 'box')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(card(page, 'box')).toHaveAttribute('aria-pressed', 'false');
    await expect(card(page, 'box')).toBeFocused();
    // the box on the plant, lifted by its button over the 3D view
    await keyPlace(page, card(page, 'box'), 'plant', app.boxOn);
    await calm(page);
    await tabTo(page, hot(page, 'box'));
    await page.keyboard.press('Enter');
    await expect(toast(page, app.boxLifted).first()).toBeVisible();
    await expect(card(page, 'box')).toBeFocused();
    // the magnifier on the leaf; its round window put away with Enter, the focus goes back to its card
    await keyPlace(page, card(page, 'magnifier'), 'leaf', app.magLeaf);
    await still(page);
    await tabTo(page, page.locator('.lens'));
    await page.keyboard.press('Enter');
    await expect(page.locator('.lens')).toHaveCount(0);
    await expect(card(page, 'magnifier')).toBeFocused();
    // the gases, a wrong molecule and a picked molecule put back on the way
    await tabTo(page, topicBtn(page, 'air'));
    await page.keyboard.press('Enter');
    await tabTo(page, subBtn(page, 'photo'));
    await page.keyboard.press('Enter');
    await calm(page);
    await keyPlace(page, mol(page, 'o2-env'), 'leaf', say('photoWrongIn'));
    await tabTo(page, mol(page, 'co2-env'));
    await page.keyboard.press('Enter');
    await expect(mol(page, 'co2-env')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(mol(page, 'co2-env')).toHaveAttribute('aria-pressed', 'false');
    await keyPlace(page, mol(page, 'co2-env'), 'leaf', md.right.photoIn.text);
    await calm(page);
    await keyPlace(page, mol(page, 'o2-leaf'), 'env', md.right.photoOut.text);
    await calm(page);
    // VỀ BÀN QUAN SÁT goes away with the focus: the topic under way has it
    await tabTo(page, page.getByRole('button', { name: app.backToTable }));
    await page.keyboard.press('Enter');
    await expect(topicBtn(page, 'air')).toBeFocused();
    await tabTo(page, subBtn(page, 'resp'));
    await page.keyboard.press('Enter');
    await calm(page);
    await keyPlace(page, mol(page, 'o2-env'), 'leaf', md.right.respIn.text);
    await calm(page);
    await keyPlace(page, mol(page, 'co2-leaf'), 'env', md.right.respOut.text);
    await calm(page);
    // both processes seen: the camera goes back to the table and the molecules (with the focus) go; the topic to do
    // next has it
    await expect(topicBtn(page, 'water')).toBeFocused();
    // water and minerals
    await page.keyboard.press('Enter');
    await tabTo(page, subBtn(page, 'minerals'));
    await page.keyboard.press('Enter');
    await keyPlace(page, card(page, 'minerals'), 'soil', md.wm.mineralsRight);
    await still(page);
    await tabTo(page, subBtn(page, 'water'), true);
    await page.keyboard.press('Enter');
    await keyPlace(page, card(page, 'water'), 'soil', md.wm.waterRight);
    await still(page);
    await expectFinish(page);
    await shot(page, 'keys-finish');
    await expectNoSeriousAxe(page);
    // TƯƠNG TÁC TỔNG HỢP (an action, not a toggle: no aria-pressed) and back: the focus goes to the results' title
    const synth = page.getByRole('button', { name: md.finish.synthesis, exact: true });
    await expect(synth).not.toHaveAttribute('aria-pressed', /.*/);
    await tabTo(page, synth);
    await page.keyboard.press('Enter');
    await calm(page);
    await expect(page.getByRole('button', { name: md.finish.review })).toBeFocused();
    await tabTo(page, page.getByRole('button', { name: app.backToTable }));
    await page.keyboard.press('Enter');
    await expect(page.locator('#e2-finish')).toBeFocused();
  });
});

test.describe('200 % zoom', () => {
  test.use({ viewport: { width: 640, height: 360 } });

  test('one scrolling column, nothing wider than the screen or covered', async ({ page }) => {
    const tidy = async (at: string) => {
      await expect.poll(() => sideways(page), at).toBeLessThanOrEqual(0);
      await expect.poll(() => outside(page), at).toEqual([]);
      await expect.poll(() => clipped(page), at).toEqual([]);
      await expect.poll(() => overlaps(page), at).toEqual([]);
    };
    await open(page);
    await expect(page.locator('.lab')).toHaveClass(/\bflow\b/);
    await tidy('open');
    await card(page, 'pot').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'table')).toBeVisible();
    await tidy('pot picked');
    await zone(page, 'table').focus();
    await page.keyboard.press('Enter');
    await still(page);
    await tidy('pot placed');
    await topicBtn(page, 'air').focus();
    await page.keyboard.press('Enter');
    await subBtn(page, 'resp').focus();
    await page.keyboard.press('Enter');
    await calm(page);
    await tidy('leaf close-up');
    await mol(page, 'o2-env').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'leaf')).toBeVisible();
    await tidy('molecule picked');
    await shot(page, 'zoom-molecule-picked');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-zone]')).toHaveCount(0);
    await expectNoSeriousAxe(page);
    // 400 % of a 1280 px screen: 320 px wide
    await page.setViewportSize({ width: 320, height: 640 });
    await calm(page);
    await tidy('leaf close-up, 320 px');
    await mol(page, 'o2-env').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'leaf')).toBeVisible();
    await tidy('molecule picked, 320 px');
    await shot(page, 'zoom-320-molecule-picked');
    await page.keyboard.press('Escape');
  });
});

// f11 of the review: in the close-up of a leaf, after the window goes from 1280x720 to 390x844 the stage is rebuilt
// (RECREATE_DELAY) and then refines an ambient scene without a plain frame; the stage host now gives the watch()
// viewers the camera of a rebuilt stage at its first frame, so the molecules' buttons come back over their molecules
test('after a resize in the close-up of a leaf the molecules\' buttons come back over their molecules', async ({ page }) => {
  await open(page);
  await still(page);
  for (const [item, where] of [['pot', 'table']] as const) {
    await card(page, item).focus();
    await page.keyboard.press('Enter');
    await zone(page, where).focus();
    await page.keyboard.press('Enter');
  }
  await still(page);
  await sheet(page);
  await topicBtn(page, 'air').click();
  await subBtn(page, 'resp').click();
  await calm(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => { await page.clock.runFor(100); return outside(page); }, { timeout: 30_000 }).toEqual([]);
});

test.describe('text spacing', () => {
  test('line 1.5, paragraphs 2 em, letters 0.12 em, words 0.16 em: nothing cut off, covered or off the screen, at the start, in the close-up of a leaf and at the results', async ({ page }) => {
    const SIZES = [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 640, height: 360 }, { width: 320, height: 640 }];
    /** each size in turn, once the stage has seen it (its picture redrawn, rebuilt when it must be): nothing wider
     *  than the screen, off it, cut off or covered. A stage rebuilt for the new size places the buttons over its
     *  picture only at its first frame, which a busy machine draws seconds later: the clock moves on meanwhile */
    const sizes = async (where: string, rest: (page: Page) => Promise<void>, more?: (at: string) => Promise<void>) => {
      const layout = async () => {
        await page.clock.runFor(100);
        return { sideways: Math.max(0, await sideways(page)), outside: await outside(page), clipped: await clipped(page), overlaps: await overlaps(page) };
      };
      for (const vp of SIZES) {
        const at = `${where}, ${vp.width}x${vp.height}`;
        await page.setViewportSize(vp);
        await page.clock.runFor(500);
        await rest(page);
        await expect.poll(layout, { message: at, timeout: 30_000 }).toEqual({ sideways: 0, outside: [], clipped: [], overlaps: [] });
        await more?.(at);
      }
      await page.setViewportSize(SIZES[0]);
      await page.clock.runFor(500);
      await rest(page);
    };
    /** pick and place with the focus and Enter (a card of the tray, or a molecule over the close-up) */
    const place = async (item: string, where: string) => {
      await (item.includes('-') ? mol(page, item) : card(page, item)).focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    const press = async (button: ReturnType<typeof topicBtn>) => {
      await button.focus();
      await page.keyboard.press('Enter');
    };
    await open(page);
    await textSpacing(page);
    await sizes('start', still, async (at) => {
      await card(page, 'pot').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'table')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, pot picked`).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-zone]')).toHaveCount(0);
    });
    await place('pot', 'table');
    await still(page);
    await press(topicBtn(page, 'air'));
    await press(subBtn(page, 'resp'));
    await calm(page);
    // the molecules' buttons and their formulas over the close-up
    await sizes('leaf close-up', calm);
    await place('o2-env', 'leaf');
    await calm(page);
    await place('co2-leaf', 'env');
    await calm(page);
    await press(subBtn(page, 'photo'));
    await calm(page);
    await place('co2-env', 'leaf');
    await calm(page);
    await place('o2-leaf', 'env');
    await calm(page);
    await press(topicBtn(page, 'water'));
    await press(subBtn(page, 'water'));
    await place('water', 'soil');
    await still(page);
    await press(subBtn(page, 'minerals'));
    await place('minerals', 'soil');
    await still(page);
    expect((await logic(page)).finished).toBe(true);
    // the results: the conclusion, what was learned and the summary table in the side panel
    await sizes('results', still);
  });
});

test.describe('leftovers and sounds', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('two resets hold what a fresh start holds', async ({ page }) => {
    await countLive(page);
    const cdp = await page.context().newCDPSession(page);
    await page.addInitScript(() => { (window as any).__testHooks = true; });
    await page.goto('/thi-nghiem/2?tier=phone');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await stillLeft(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);
    expect(fresh.lab.lateFirstUses).toBe(0);
    /** how long until a moment of the lab (seconds; the page runs on its own clock here) */
    const moment = (n: string) => page.evaluate((n) => (window as any).__labHooks.moments()[n] ?? Infinity, n);
    /** after a reset: the picture at rest, nothing said or sounding any more, no timer or frame left over */
    const quiet = async () => {
      await stillLeft(page);
      await expect(page.locator('.toast')).toHaveCount(0, { timeout: 30_000 });
      await expect.poll(() => page.evaluate(() => (window as any).__audioStats().sources), { timeout: 30_000 }).toBe(0);
      await expect.poll(() => page.evaluate(() => (window as any).__live()), { timeout: 30_000 }).toEqual(fresh.live);
    };
    const place = async (item: string, where: string) => {
      // tray cards are [data-card]; the molecules over the close-up are [data-pick]
      await (item.includes('-') ? mol(page, item) : card(page, item)).focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    const reset = async () => {
      await page.getByRole('button', { name: SHARED.reset.button }).click();
      const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
      await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
      await expect(confirm).toBeHidden();
      await expect(card(page, 'pot').locator('.tick')).toHaveCount(0);
    };
    // the box and the magnifier out, the gases under way (a molecule half-way into the leaf), then a reset
    const gases = async () => {
      await place('pot', 'table');
      await place('box', 'plant');
      await place('magnifier', 'stem');
      await topicBtn(page, 'air').click();
      await subBtn(page, 'resp').click();
      await expect(mol(page, 'o2-env')).toBeVisible({ timeout: 30_000 });
      await place('o2-env', 'leaf');
      await expect.poll(() => moment('gas'), { timeout: 30_000 }).toBeLessThanOrEqual(0);
      await reset();
    };
    await gases();
    // the water rising (its beads half-way up), then the second reset
    await place('pot', 'table');
    await topicBtn(page, 'water').click();
    await subBtn(page, 'water').click();
    await place('water', 'soil');
    await expect.poll(() => moment('beads'), { timeout: 30_000 }).toBeLessThanOrEqual(0);
    await reset();
    await quiet();
    const after = await count(page, cdp);
    console.log('fresh', brief(fresh), '\nafter', brief(after));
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
    await gases();
    await quiet();
    const third = await count(page, cdp);
    console.log('third', brief(third));
    expect(steady(third)).toEqual(steady(after));
  });

  test('no sound of the catalog clips and none is silent', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__testHooks = true; });
    await page.goto('/thi-nghiem/2?tier=phone');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect.poll(() => page.evaluate(() => !!(window as any).__labHooks)).toBe(true);
    const levels: Record<string, { peak: number; loud: number }> = await page.evaluate(() => (window as any).__labHooks.renderSounds());
    // the catalog of src/lib/experiments/exp2/sounds.ts (its module cannot load here: it imports through $lib)
    for (const n of ['claypot', 'pour', 'granules', 'gasIn', 'gasOut', 'rise', 'lens', 'box', 'dim', 'bright']) {
      expect(levels[n], n).toBeTruthy();
      expect(levels[n].peak, n).toBeLessThan(1);
      expect(levels[n].loud, n).toBeGreaterThan(1e-3);
    }
  });
});
