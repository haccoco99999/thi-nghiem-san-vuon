// Experiment 4 (PART 2) in the browser, on Playwright's virtual clock moved to the lab's named moments: the white lab
// rat on the observation table. Three whole plays, each in another order and another way of moving things: with the
// mouse at 1280x720 (air first, every wrong move on the way, the magnifier on the see-through rat, the tray and the
// bowl, the results and the replay with its controls), with a finger on an upright phone (food and water first, so
// SỬ DỤNG waits for the O₂; the panel in the bottom sheet), and with the keyboard alone on a phone held sideways
// (pick and place, wrong drops too, the frame's TẠM DỪNG in the part that runs by itself and in the streams at the
// end, where the focus goes when a button takes itself away). Then: 200 % zoom (one scrolling column, nothing cut
// off or covered), three resets that leave what a fresh start holds, and every sound of the catalog rendered offline
// without clipping. Screenshots for the eyes go to logs/exp4-shots.
import { test, expect, type Page } from '@playwright/test';
import TEXT from '../../src/lib/content/exp4';
import { SHARED } from '../../src/lib/content/shared';
import { resolveMsg } from '../../src/lib/core/messages';
import { expectNoSeriousAxe } from './axe';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settle } from './leftover';
import { card, drag, hold, keyPlace, mol, moments, open, runTo, shot, state, still, tabTo, tap, toast, touchDrag, zone, type Target } from './exp4-helpers';

const md = TEXT.md, app = TEXT.app;
const msg = (k: string) => resolveMsg(4, TEXT, k)!;
const T4 = { lensClose: 'Cất kính phóng đại' };
/** the sounds of experiment 4 (src/lib/experiments/exp4/sounds.ts) */
const SOUNDS = ['patter', 'pad', 'squeak', 'sniff', 'tray', 'bowl', 'nibble', 'lap', 'breathIn', 'breathOut', 'pop', 'shimmer', 'later', 'plop', 'trickle', 'lens', 'flow'];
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
  page.on('load', () => { if (++loads > 1) console.warn(`exp4: the page was loaded again (${loads})`); });
  return errors;
}
const topic = (page: Page, t: 'air' | 'wfw') => page.locator('.e4-topics button.topic').filter({ hasText: md.topics[t] });
const steps = async (page: Page) => (await state(page)).steps as string[];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const lens = (page: Page) => page.getByRole('button', { name: T4.lensClose });
const caption = (page: Page) => page.locator('.mid .caption');
const tag = (page: Page, text: string) => page.locator('.e4-overlay .tag').filter({ hasText: text });
/** the overlay's labels that cover one another or lie under the frame's things over the picture (none may) */
const tagsCovering = (page: Page) => page.evaluate(() => {
  const boxes = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)]
    .map((e) => [e.textContent!.trim(), e.getBoundingClientRect()] as const).filter(([, r]) => r.width > 0 && r.height > 0);
  const tags = boxes('.e4-overlay .tag'), ui = boxes('.mid-top > *, .mid .controls > *');
  const hit = (p: DOMRect, q: DOMRect) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1;
  return tags.flatMap(([a, p], i) => [...tags.slice(i + 1), ...ui].filter(([, q]) => hit(p, q)).map(([b]) => `${a} × ${b}`));
});
const bubble = (page: Page) => page.locator('.e4-overlay .bubble');

/** a point of the 3D view where a drop lands on the place `id` (null: over the view but on no place), found by moving
 *  the dragged thing over a grid of the view and asking the lab what it is over (from the top or from the bottom) */
const spot = (id: string | null, from: 'top' | 'bottom' = id ? 'bottom' : 'top'): Target => async (page) => {
  const b = (await page.locator('.mid').boundingBox())!;
  const rows = 12, cols = 9;
  for (let r = 0; r < rows; r++) {
    const f = (r + 0.5) / rows, y = b.y + b.height * (from === 'top' ? f : 1 - f);
    for (let c = 0; c < cols; c++) {
      const x = b.x + b.width * ((c + 0.5) / cols);
      await page.mouse.move(x, y);
      const ok = await page.evaluate(([x, y, id]) => {
        const over = !!document.elementFromPoint(x as number, y as number)?.closest('[data-over-stage]');
        return over && (window as any).__labHooks.state().hover === id;
      }, [x, y, id] as const);
      if (ok) return { x, y };
    }
  }
  throw new Error(`no point of the view for ${id}`);
};
/** a finger's point in the air of the gas view: beside the rat's body, on the side of its nose */
const airBeside: Target = async (page) => {
  const body = (await zone(page, 'body').boundingBox())!;
  return { x: body.x + body.width + 22, y: body.y + body.height * 0.4 };
};

/** the results in the side panel: the six ticked lines, the observation, the conclusion and the table */
async function expectResults(page: Page) {
  const panel = page.locator('.panel');
  await expect(page.locator('#e4-finish')).toHaveText(md.finish.title);
  await expect(panel).toContainText(md.finish.sub);
  for (const l of md.finish.lines) await expect(panel.locator('.ticks')).toContainText(l);
  await expect(panel).toContainText(md.result.title);
  for (const l of [...md.result.inFlows, ...md.result.outFlows]) await expect(panel).toContainText(l);
  await expect(panel).toContainText(md.conclusion);
  for (const k of md.keywords) await expect(panel.locator('.keys')).toContainText(k);
  await expect(panel).toContainText(app.learnedTitle);
  const table = panel.locator('.learned table');
  for (const h of md.summary.head) await expect(table.locator('th').filter({ hasText: h }).first()).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(md.summary.rows.length);
  expect(await steps(page)).toEqual(['done', 'done', 'done', 'done']);
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('air first, then food, water and waste: every wrong move answered; magnifier; results; replay', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'm01-start');
    await expectNoSeriousAxe(page);
    expect(await steps(page)).toEqual(['active', 'locked', 'locked', 'locked']);
    await expect(page.locator('.panel')).toContainText(md.msg.mouseFirst);

    // nothing before the rat: the topics are locked, the tools wait
    await expect(topic(page, 'air')).toHaveAttribute('aria-disabled', 'true');
    // (aria-disabled: still a button that answers; Playwright counts it as disabled, so the click is forced)
    await topic(page, 'air').click({ force: true });
    await expect(toast(page, md.msg.mouseFirst)).toBeVisible();
    await drag(page, card(page, 'food'), 'table', md.msg.mouseFirst);
    await drag(page, card(page, 'magnifier'), 'table', md.msg.mouseFirst);
    // the rat let go beside the table, then on it
    await drag(page, card(page, 'mouse'), spot(null), md.msg.mouseOff);
    await drag(page, card(page, 'mouse'), 'table', md.placed);
    await runTo(page, 'placed');
    expect(await steps(page)).toEqual(['done', 'open', 'locked', 'open']);
    await expect(card(page, 'mouse').locator('.tick')).toBeVisible();
    await expect(topic(page, 'air')).not.toHaveAttribute('aria-disabled', 'true');
    await still(page);
    await shot(page, 'm02-placed');

    // the rat's information: a click on the rat, and on its card
    const info = page.getByRole('dialog', { name: md.tray.mouse });
    for (const opener of [page.locator('[data-hotspot="mouse"]'), card(page, 'mouse')]) {
      await opener.click();
      await expect(info).toBeVisible();
      for (const [, v] of md.info.rows) await expect(info).toContainText(v);
      await info.getByRole('button', { name: md.info.close }).click();
      await expect(info).toBeHidden();
    }
    // food before its topic
    await drag(page, card(page, 'food'), 'near', app.chooseWfw);

    // ---------------- TRAO ĐỔI KHÍ
    await topic(page, 'air').click();
    await expect(topic(page, 'air')).toHaveAttribute('aria-current', 'step');
    await runTo(page, 'gas');
    await expect(page.locator('.panel .task')).toContainText(msg('o2Task'));
    await expect(mol(page, 'o2')).toBeVisible();
    await expect(mol(page, 'co2air')).toBeVisible();
    await expect(mol(page, 'co2')).toHaveCount(0);
    await still(page);
    await shot(page, 'm03-gas');
    // a CO₂ of the air pushed into the rat: the O₂ comes first. The clock stands still until the O₂ is in: its
    // caption lasts less than a drag on a busy machine (the camera is at rest: a drag's places need no new frame)
    await hold(page);
    await drag(page, mol(page, 'co2air'), 'body', msg('o2Task'));
    await drag(page, mol(page, 'o2'), 'body', md.right.o2.text);
    await runTo(page, 'o2', -1.3);
    await expect(caption(page)).toHaveText(md.resp.o2Path);
    await shot(page, 'm04-o2-airway');
    await runTo(page, 'o2');
    await page.clock.resume();
    expect(await steps(page)).toEqual(['done', 'active', 'locked', 'open']);
    await expect(page.locator('.panel .task')).toContainText(msg('co2Ask'));
    await expect(page.locator('.panel .task')).toContainText(msg('co2Task'));
    // the CO₂ of the lungs pushed further in, the O₂ pulled in again
    await expect(mol(page, 'co2')).toBeVisible();
    await drag(page, mol(page, 'co2'), 'body', msg('co2Wrong'));
    await drag(page, mol(page, 'o2'), 'body', msg('co2Task'));
    // the magnifier on the see-through rat: its lungs
    await drag(page, card(page, 'magnifier'), 'mouse', app.magOn);
    await expect(page.locator('.e4-overlay .chip')).toHaveText(md.labels.lungs);
    await still(page);
    await shot(page, 'm05-lens-lungs');
    await lens(page).click();
    await expect(lens(page)).toHaveCount(0);
    // the camera glides back from the close-up: a drop is aimed only at a picture at rest (a busy machine draws the
    // glide in few frames, and a point found on one of them can be off the place by the next)
    await still(page);
    await drag(page, mol(page, 'co2'), spot('env'), md.right.co2.text);
    await runTo(page, 'co2');
    await expect(page.locator('.panel')).toContainText(md.airDone.text);
    await expect(topic(page, 'air')).toContainText('✓');
    expect(await steps(page)).toEqual(['done', 'active', 'locked', 'active']);
    await expect(page.locator('.panel .task')).toContainText(app.nextWfw);
    await topic(page, 'air').click();
    await expect(toast(page, app.alreadyDone)).toBeVisible();
    await button(page, app.backToTable).click();
    await expect.poll(async () => (await state(page)).view).toBe('table');
    await still(page);

    // ---------------- TRAO ĐỔI NƯỚC, THỨC ĂN VÀ CHẤT THẢI
    await topic(page, 'wfw').click();
    await expect(page.locator('.panel .task')).toContainText(msg('foodTask'));
    await drag(page, card(page, 'water'), 'near', msg('foodTask'));
    await drag(page, card(page, 'food'), spot('table'), msg('foodOff'));
    await drag(page, card(page, 'food'), 'near', md.right.food.text);
    // while the rat walks and eats, nothing else. The clock stands still until the meal is over: its 3 s caption
    // is shorter than a drag on a busy machine (the camera is at rest: a drag's places need no new frame)
    await hold(page);
    await drag(page, card(page, 'water'), 'near', app.busy);
    await runTo(page, 'ate', -1.2);
    await expect(caption(page)).toHaveText(md.right.food.anim);
    await shot(page, 'm06-eating');
    await runTo(page, 'ate');
    await page.clock.resume();
    await expect(page.locator('.panel .task')).toContainText(msg('waterTask'));
    // the magnifier over the food tray
    await drag(page, card(page, 'magnifier'), 'tray', app.magOn);
    await expect(page.locator('.e4-overlay .chip')).toHaveText(md.labels.food);
    await still(page);
    await shot(page, 'm07-lens-food');
    await lens(page).click();
    await expect(lens(page)).toHaveCount(0);
    await still(page);
    await drag(page, card(page, 'water'), spot('table'), msg('waterOff'));
    await drag(page, card(page, 'water'), 'near', md.right.water.text);
    // from here the run goes on by itself, and its captions and short states last less than a drag or a screenshot
    // on a busy machine: the clock stands still until the puddle is checked (the camera stays at rest)
    await hold(page);
    // the O₂ came in first, so with the water all is in: LẤY VÀO done, SỬ DỤNG under way
    expect(await steps(page)).toEqual(['done', 'done', 'active', 'active']);
    await runTo(page, 'drank', -1);
    await shot(page, 'm08-drinking');
    // MỘT KHOẢNG THỜI GIAN SAU...: it runs by itself (the frame's TẠM DỪNG shows), every move waits
    await runTo(page, 'later');
    await expect(caption(page)).toHaveText(md.wfw.later);
    await expect(button(page, SHARED.sequence.pause)).toBeVisible();
    await shot(page, 'm09-later');
    await drag(page, card(page, 'magnifier'), 'mouse', app.busy);
    await runTo(page, 'digested');
    await expect(page.locator('.panel')).toContainText(app.bodyTitle);
    await expect(page.locator('.panel')).toContainText(app.bodyFlows[0]);
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'active']);
    await runTo(page, 'waste');
    await expect(tag(page, md.wfw.wasteArea)).toBeVisible();
    for (const f of app.bodyFlows.slice(0, 3)) await expect(page.locator('.panel')).toContainText(f);
    await shot(page, 'm10-waste');
    await runTo(page, 'urine');
    await expect(tag(page, md.wfw.urineLabel)).toBeVisible();
    await expect(page.locator('.panel')).toContainText(app.bodyFlows[3]);
    await shot(page, 'm11-urine');
    await page.clock.resume();

    // ---------------- the end
    await runTo(page, 'finish');
    await expect(caption(page)).toHaveText(md.finish.title);
    await runTo(page, 'streams');
    for (const f of ['o2', 'co2', 'water', 'food', 'waste', 'urine'] as const) await expect(tag(page, md.labels[f]).first()).toBeVisible();
    // the six streams run by themselves for 9 s: the frame's TẠM DỪNG shows (it holds them: the keyboard test)
    await expect(button(page, SHARED.sequence.pause)).toBeVisible();
    await shot(page, 'm12-streams');
    await runTo(page, 'results');
    // the results heading takes the focus only from where it would be lost (the topics, a button gone): here it
    // stays on the magnifier card dragged last
    await expect(card(page, 'magnifier')).toBeFocused();
    await expectResults(page);
    await still(page);
    await shot(page, 'm13-results');
    await expectNoSeriousAxe(page);
    // every program the end drew (the beads, the droppings, the puddle, the shade) had had its first use while the
    // stage was loading (task 2.9)
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
    // the magnifier over the bowl
    await drag(page, card(page, 'magnifier'), 'bowl', app.magOn);
    await expect(page.locator('.e4-overlay .chip')).toHaveText(md.labels.water);
    await lens(page).click();

    // the replay: DỪNG freezes it, TIẾP TỤC goes on, XEM LẠI starts it again
    const [STOP, GO, AGAIN] = md.finish.controls;
    await button(page, md.finish.replay).click();
    // DỪNG early in the O₂'s segment (3 s before the next one), the checks and the shot after it
    await runTo(page, 'replay0', -1.2);
    await button(page, STOP).click();
    await expect(button(page, GO)).toBeVisible();
    await expect(bubble(page)).toHaveText(md.right.o2.text);
    await shot(page, 'm14-replay');
    await page.clock.runFor(6000);
    await expect(bubble(page)).toHaveText(md.right.o2.text);
    await button(page, GO).click();
    await runTo(page, 'replay2');
    await expect(bubble(page)).toHaveText(md.right.water.text);
    await button(page, AGAIN).click();
    await runTo(page, 'replay0');
    await expect(bubble(page)).toHaveText(md.right.o2.text);
    await runTo(page, 'replay5');
    await expect(bubble(page)).toHaveText(md.right.urine.text);
    await button(page, app.backToTable).click();
    await expect.poll(async () => (await state(page)).view).toBe('table');
    expect(errors).toEqual([]);
  });
});

test.describe('touch, 390x844 (upright)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('food and water first (SỬ DỤNG waits for the O₂), then the air; the panel in the bottom sheet', async ({ page }) => {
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
    await touchDrag(page, card(page, 'water'), 'table', md.msg.mouseFirst);
    await touchDrag(page, card(page, 'mouse'), 'table', md.placed);
    await runTo(page, 'placed');
    await still(page);
    await shot(page, 't02-placed');
    await sheet(true);
    await shot(page, 't03-sheet');
    await tap(page, topic(page, 'wfw'));
    await expect(page.locator('.panel .task')).toContainText(msg('foodTask'));
    await sheet(false);
    // the closed sheet gives the 3D view back: the camera reframes, and a drop is aimed at the picture at rest
    await still(page);
    await touchDrag(page, card(page, 'food'), 'near', md.right.food.text);
    await runTo(page, 'ate');
    await touchDrag(page, card(page, 'water'), 'near', md.right.water.text);
    // the run goes on by itself: the clock stands still for the short caption (as in the mouse test)
    await hold(page);
    await runTo(page, 'drank', -0.8);
    await shot(page, 't04-drinking');
    await runTo(page, 'later');
    await expect(caption(page)).toHaveText(md.wfw.later);
    await shot(page, 't05-later');
    await runTo(page, 'urine');
    await page.clock.resume();
    await still(page);
    await shot(page, 't06-urine');
    expect(await steps(page)).toEqual(['done', 'active', 'locked', 'active']);
    expect((await state(page)).logic).toMatchObject({ digested: true, wasteOut: true, urineOut: true, wfwDone: true, finished: false });

    await sheet(true);
    await expect(page.locator('.panel')).toContainText(app.bodyFlows[3]);
    await expect(page.locator('.panel .task')).toContainText(app.nextAir);
    await tap(page, topic(page, 'air'));
    await sheet(false);
    await runTo(page, 'gas');
    await still(page);
    await shot(page, 't07-gas');
    await touchDrag(page, mol(page, 'o2'), 'body', md.right.o2.text);
    await runTo(page, 'o2');
    // the O₂ was the last thing to come in, and the rat has used what it took: SỬ DỤNG is done
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'active']);
    await touchDrag(page, mol(page, 'co2'), 'body', msg('co2Wrong'));
    await touchDrag(page, mol(page, 'co2'), airBeside, md.right.co2.text);
    await runTo(page, 'streams');
    // the six labels (1rem) on a narrow screen: none covers another
    for (const f of ['o2', 'co2', 'water', 'food', 'waste', 'urine'] as const) await expect(tag(page, md.labels[f]).first()).toBeVisible();
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    await shot(page, 't08-streams');
    await runTo(page, 'results');
    await still(page);
    await shot(page, 't09-results');
    await sheet(true);
    await expectResults(page);
    await shot(page, 't10-results-sheet');
    await expectNoSeriousAxe(page);
    await tap(page, button(page, md.finish.replay));
    await sheet(false);
    await runTo(page, 'replay1');
    await expect(bubble(page)).toHaveText(md.right.co2.text);
    await shot(page, 't11-replay');
    await tap(page, button(page, md.finish.controls[0]));
    await expect(button(page, md.finish.controls[1])).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('keyboard, 844x390', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('Tab and Enter only: pick and place, wrong drops, the info, the magnifier, TẠM DỪNG, the replay', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'k01-start');
    await tabTo(page, topic(page, 'wfw'));
    await page.keyboard.press('Enter');
    await expect(toast(page, md.msg.mouseFirst)).toBeVisible();
    await keyPlace(page, card(page, 'food'), 'table', md.msg.mouseFirst);
    await keyPlace(page, card(page, 'mouse'), 'table', md.placed);
    await runTo(page, 'placed');
    // the rat's information from the rat itself
    await tabTo(page, page.locator('[data-hotspot="mouse"]'));
    await page.keyboard.press('Enter');
    const info = page.getByRole('dialog', { name: md.tray.mouse });
    await expect(info).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();

    await tabTo(page, topic(page, 'air'));
    await page.keyboard.press('Enter');
    await runTo(page, 'gas');
    await still(page);
    await shot(page, 'k02-gas');
    await keyPlace(page, mol(page, 'co2air'), 'body', msg('o2Task'));
    await keyPlace(page, mol(page, 'o2'), 'body', md.right.o2.text);
    await runTo(page, 'o2');
    await keyPlace(page, mol(page, 'co2'), 'body', msg('co2Wrong'));
    await keyPlace(page, card(page, 'magnifier'), 'mouse', app.magOn);
    await expect(page.locator('.e4-overlay .chip')).toHaveText(md.labels.lungs);
    await still(page);
    await shot(page, 'k03-lens');
    await tabTo(page, lens(page));
    await page.keyboard.press('Enter');
    await expect(lens(page)).toHaveCount(0);
    // the close-up gone, the focus is back on the magnifier's card
    await expect(card(page, 'magnifier')).toBeFocused();
    await keyPlace(page, mol(page, 'co2'), 'env', md.right.co2.text);
    await runTo(page, 'co2');
    await tabTo(page, button(page, app.backToTable));
    await page.keyboard.press('Enter');
    // the button gone with the gas view, the focus is on the topic just left
    await expect(topic(page, 'air')).toBeFocused();

    await tabTo(page, topic(page, 'wfw'));
    await page.keyboard.press('Enter');
    await keyPlace(page, card(page, 'water'), 'near', msg('foodTask'));
    await keyPlace(page, card(page, 'food'), 'table', msg('foodOff'));
    await keyPlace(page, card(page, 'food'), 'mouse', md.right.food.text);
    await runTo(page, 'ate');
    await keyPlace(page, card(page, 'water'), 'table', msg('waterOff'));
    await keyPlace(page, card(page, 'water'), 'near', md.right.water.text);
    await runTo(page, 'later');
    // (no wait for a still picture here: the part that runs by itself never rests, and the clock would run past it)
    await shot(page, 'k04-later');
    // TẠM DỪNG holds the part that runs by itself; TIẾP TỤC lets it go on
    await tabTo(page, button(page, SHARED.sequence.pause));
    await page.keyboard.press('Enter');
    const before = (await page.evaluate(() => (window as any).__labHooks.moments())).waste;
    await page.clock.runFor(4000);
    const held = (await page.evaluate(() => (window as any).__labHooks.moments())).waste;
    expect(Math.abs(held - before)).toBeLessThan(0.05);
    await tabTo(page, button(page, SHARED.sequence.resume));
    await page.keyboard.press('Enter');
    await runTo(page, 'results');
    await expect(page.locator('#e4-finish')).toBeFocused();
    // the six streams run by themselves for 9 s: TẠM DỪNG holds them too, TIẾP TỤC lets them end (the clock stopped
    // meanwhile, so the Tabs cannot outlast them)
    await hold(page);
    await tabTo(page, button(page, SHARED.sequence.pause), true);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.resume)).toBeFocused();
    await page.clock.runFor(12_000);
    expect((await state(page)).streams).toBe(true);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await runTo(page, 'streamsEnd');
    expect((await state(page)).streams).toBe(false);
    await expect(button(page, SHARED.sequence.pause)).toHaveCount(0);
    // TẠM DỪNG had the focus as it went away: the frame sends it to the task, never to the page
    await expect(page.locator('.panel .task')).toBeFocused();
    await page.clock.resume();
    await expectResults(page);
    await still(page);
    await shot(page, 'k05-results');
    await tabTo(page, button(page, md.finish.replay));
    await page.keyboard.press('Enter');
    await runTo(page, 'replay3');
    await expect(bubble(page)).toHaveText(md.right.food.text);
    await shot(page, 'k06-replay');
    await tabTo(page, button(page, md.finish.controls[0]), true);
    await page.keyboard.press('Enter');
    await expect(button(page, md.finish.controls[1])).toBeFocused();
    // TIẾP TỤC: the replay runs to its end, and the focus goes from DỪNG, gone with it, to XEM LẠI
    await page.keyboard.press('Enter');
    await expect(button(page, md.finish.controls[0])).toBeFocused();
    await runTo(page, 'replay5', 2);
    await expect.poll(async () => (await state(page)).replayAt).toBe(-1);
    await expect(button(page, md.finish.controls[0])).toHaveCount(0);
    await expect(button(page, md.finish.controls[2])).toBeFocused();
    // VỀ BÀN QUAN SÁT from the results: the focus on the results' heading
    await tabTo(page, button(page, app.backToTable));
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await state(page)).view).toBe('table');
    await expect(page.locator('#e4-finish')).toBeFocused();
    expect(errors).toEqual([]);
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: 640x360 CSS pixels, one scrolling column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one column, nothing wider than the screen, cut off or covered: start, picked, gas view, results', async ({ page }) => {
    const tidy = async (at: string) => {
      await expect.poll(() => sideways(page), at).toBeLessThanOrEqual(0);
      await expect.poll(() => outside(page), at).toEqual([]);
      await expect.poll(() => clipped(page), at).toEqual([]);
      await expect.poll(() => overlaps(page), at).toEqual([]);
      await expect.poll(() => tagsCovering(page), at).toEqual([]);
    };
    await open(page);
    await expect(page.locator('.lab')).toHaveClass(/\bflow\b/);
    await tidy('open');
    await card(page, 'mouse').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'table')).toBeVisible();
    await tidy('rat picked');
    await zone(page, 'table').focus();
    await page.keyboard.press('Enter');
    await runTo(page, 'placed');
    await topic(page, 'air').focus();
    await page.keyboard.press('Enter');
    await runTo(page, 'gas');
    await tidy('gas view');
    await keyPlace(page, mol(page, 'o2'), 'body', md.right.o2.text);
    await runTo(page, 'o2');
    await keyPlace(page, mol(page, 'co2'), 'env', md.right.co2.text);
    await runTo(page, 'co2');
    await topic(page, 'wfw').focus();
    await page.keyboard.press('Enter');
    await keyPlace(page, card(page, 'food'), 'near', md.right.food.text);
    await runTo(page, 'ate');
    await keyPlace(page, card(page, 'water'), 'near', md.right.water.text);
    await runTo(page, 'waste');
    await tidy('waste');
    await runTo(page, 'results');
    // (the focus stays on the water card, where the last move was made; the heading takes it only from the topics)
    await expect(page.locator('#e4-finish')).toHaveText(md.finish.title);
    await tidy('results');
    await shot(page, 'z01-results');
    await page.locator('.learned').scrollIntoViewIfNeeded();
    await expect(page.locator('.learned')).toBeInViewport();
    await expectNoSeriousAxe(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy('results, 320 px');
    await shot(page, 'z02-results-320');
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
      // the picture at rest first: a card picked while the camera still moves can keep its places where the last
      // moving frame left them (see the notes, "Requests for shared files")
      await still(page);
      await expect.poll(() => sideways(page), at).toBeLessThanOrEqual(0);
      await expect.poll(() => outside(page), at).toEqual([]);
      await expect.poll(() => clipped(page), at).toEqual([]);
      await expect.poll(() => overlaps(page), at).toEqual([]);
      await card(page, 'mouse').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'table')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, the rat picked`).toEqual([]);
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
      await page.locator(`[data-card="${item}"], [data-pick="${item}"]`).first().focus();
      await page.keyboard.press('Enter');
      await zone(page, where).focus();
      await page.keyboard.press('Enter');
    };
    const reset = async () => {
      await page.getByRole('button', { name: SHARED.reset.button }).click();
      const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
      await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
      await expect(confirm).toBeHidden();
      await expect(card(page, 'mouse').locator('.tick')).toHaveCount(0);
    };
    await page.goto('/thi-nghiem/4?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'mouse')).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    // the air in the middle of the O₂'s way, with a wrong drop and its toast
    const air = async () => {
      await place('mouse', 'table');
      await expect(card(page, 'mouse').locator('.tick')).toBeVisible();
      await topic(page, 'air').click();
      await expect(mol(page, 'co2air')).toBeVisible({ timeout: 15_000 });
      await place('co2air', 'body');
      await expect(toast(page, msg('o2Task'))).toBeVisible();
      await place('o2', 'body');
      await page.waitForTimeout(1200);
      await reset();
    };
    await air();
    // food and water, reset while the time passes (the shade dims the table)
    await place('mouse', 'table');
    await expect(card(page, 'mouse').locator('.tick')).toBeVisible();
    await topic(page, 'wfw').click();
    await place('food', 'near');
    await expect(card(page, 'food').locator('.tick')).toBeVisible();
    await expect.poll(async () => (await moments(page)).ate ?? 1, { timeout: 30_000 }).toBeLessThan(0);
    await place('water', 'near');
    await expect(caption(page)).toHaveText(md.wfw.later, { timeout: 30_000 });
    await page.waitForTimeout(1500);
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
    await air();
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
    for (const n of [...SOUNDS, 'pick', 'wrong', 'click', 'page', 'finish', 'reset', 'bed', 'mix']) expect(names).toContain(n);
    console.log(names.map((n) => `${n.padEnd(10)} peak ${levels[n].peak.toFixed(3)}  loudest 50 ms ${(20 * Math.log10(levels[n].loud)).toFixed(1)} dB`).join('\n'));
    for (const [n, { peak, loud }] of Object.entries(levels)) {
      expect.soft(peak, `${n} clips`).toBeLessThan(1);
      expect.soft(loud, `${n} is silent`).toBeGreaterThan(n === 'bed' ? 1e-4 : 1e-3);
    }
    for (const n of SOUNDS) expect.soft(levels.bed.peak, `the bed louder than ${n}`).toBeLessThan(levels[n].peak);
  });
});

