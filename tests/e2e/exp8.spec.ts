// Experiment 8 (the pig: reproduction and life cycle) in the browser, on Playwright's virtual clock moved to the lab's
// named moments: the observation table, the dish of the cells, the view inside the mother, the table again with the
// sow and her piglet, the stage cards. Three whole plays, each with another way of moving things: with the mouse at
// 1280x720 (every wrong move on the way answered, the magnifier early and on nothing, a locked mark, a wrong card, the
// results and their review), with a finger on an upright phone (the panel in the bottom sheet), and with the keyboard
// alone on a phone held sideways (pick and place, the time bars' slider, where the focus goes when what had it goes
// away). Then: 200 % zoom (one scrolling column, nothing cut off or covered), text spacing, three resets that leave
// what a fresh start holds, and every sound of the catalog rendered offline without clipping. Screenshots for the eyes
// go to logs/exp8-shots.
import { test, expect, type Locator, type Page } from '@playwright/test';
import TEXT from '../../src/lib/content/exp8';
import { SHARED, fmt } from '../../src/lib/content/shared';
import { resolveMsg } from '../../src/lib/core/messages';
import { expectNoSeriousAxe } from './axe';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settle } from './leftover';
import { card, clickFree, drag, drawnAt, keyPlace, moments, open, pick, runTo, shot, spot, state, still, tabTo, tap, toast, touchDrag, zone, type Target } from './exp8-helpers';

const md = TEXT.md, app = TEXT.app;
const msg = (k: string) => resolveMsg(8, TEXT, k)!;
/** the screen's own words (src/lib/experiments/exp8/texts.ts) */
const T8 = { lensClose: 'Cất kính phóng đại: {0}' };
/** the sounds of experiment 8 (src/lib/experiments/exp8/sounds.ts) */
const SOUNDS = ['thud', 'grunt', 'swim', 'join', 'divide', 'beat', 'lens', 'glint', 'swell', 'squeak', 'munch', 'card'];
/** the stage cards as they stand in the tray (CARD_ORDER in lab.svelte.ts): the logic's card i goes in place i */
const CARD_ORDER = [5, 2, 7, 0, 6, 1, 3, 4];
test.describe.configure({ mode: 'parallel', timeout: 1_200_000 });
test.use({ actionTimeout: 30_000 });

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (the shared dev server runs without its websocket, HMR off: Vite's own client complains about it)
  const vite = /WebSocket connection to 'ws:|\[vite\]|Vite server/;
  page.on('console', (m) => { if (m.type() === 'error' && !vite.test(m.text())) errors.push(m.text()); });
  return errors;
}
const steps = async (page: Page) => (await state(page)).steps as string[];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const hot = (page: Page, id: string) => page.locator(`[data-hotspot="${id}"]`);
const lens = (page: Page) => page.locator('.e8-overlay button.lens');
const tag = (page: Page, text: string) => page.locator('.e8-overlay .tag').filter({ hasText: text });
const panel = (page: Page) => page.locator('.panel');
const mark = (page: Page, i: number) => page.locator('.time button.mark').nth(i);
const slider = (page: Page) => page.locator('.time input[type=range]');
const sortCard = (page: Page, i: number) => card(page, `card${i}`);
/** the element with the focus is a real control, never the page itself */
const focusKept = (page: Page) => page.evaluate(() => !!document.activeElement && document.activeElement !== document.body);

/** the labels over the 3D view: none over another, none over the frame (the bars, the tray, the panel, the buttons);
 *  a hotspot's tip that shows (hover, focus, or kept by a tap) counts as a label */
const tagsCovering = (page: Page) => page.evaluate(() => {
  const boxes = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)]
    .filter((e) => !e.matches('.tip') || Number(getComputedStyle(e).opacity) > 0)
    .map((e) => [e.textContent!.trim().slice(0, 40), e.getBoundingClientRect()] as const).filter(([, r]) => r.width > 0 && r.height > 0);
  const tags = boxes('.e8-overlay .tag:not(.wait), [data-hotspot] .tip');
  const ui = boxes('.lab > .top, .tray-cell .tray, .side-cell .panel, .mid-top > *, .mid .controls > *');
  const hit = (p: DOMRect, q: DOMRect) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1;
  return tags.flatMap(([a, p], i) => [...tags.slice(i + 1), ...ui].filter(([, q]) => hit(p, q)).map(([b]) => `${a} × ${b}`));
});
/** the points of the phase's object (the embryo, the fetus's parts, the young pig) that lie under the time bar or the
 *  button below the picture (none: it stands above them); 'none' when the lab names no point */
const underBar = (page: Page) => page.evaluate(() => {
  const pts = (window as any).__labHooks.state().objectAt as { x: number; y: number }[];
  if (!pts.length) return ['none'];
  return pts.filter((p) => !!document.elementFromPoint(p.x, p.y)?.closest('.controls')).map((p) => `${Math.round(p.x)},${Math.round(p.y)}`);
});
/** a phase that has just begun has said its task: the panel's last message is not the phase before's */
async function saysTask(page: Page) {
  const st = await state(page);
  expect(st.task).not.toBe('');
  expect(st.message).toBe(st.task);
}
/** a point of the 3D view with nothing over it, well away from the clickable things (null: none) */
const barePoint = (page: Page) => page.evaluate(() => {
  const r = document.querySelector('#noi-dung')!.getBoundingClientRect();
  const dots = [...document.querySelectorAll('[data-hotspot], [data-pick]')].map((e) => e.getBoundingClientRect());
  for (let y = r.top + 24; y < r.bottom - 24; y += 16) for (let x = r.left + 24; x < r.right - 24; x += 16) {
    const far = dots.every((d) => Math.hypot(x - (d.left + d.right) / 2, y - (d.top + d.bottom) / 2) > 140);
    if (far && document.elementFromPoint(x, y) instanceof HTMLCanvasElement) return { x, y };
  }
  return null;
});

/** the results in the side panel: the heading, the diagram box by box, the conclusion, the end, the steps all done */
async function expectResults(page: Page) {
  await expect(page.locator('#e8-finish')).toHaveText(md.finish.title);
  await expect(panel(page)).toContainText(md.finish.line);
  const boxes = panel(page).locator('.diagram li');
  await expect(boxes).toHaveCount(md.steps.length);
  for (const [i, d] of md.steps.entries()) await expect(boxes.nth(i)).toHaveText(d);
  await expect(panel(page)).toContainText(md.finish.conclusion);
  await expect(panel(page)).toContainText(md.finish.end);
  expect(await steps(page)).toEqual(Array(9).fill('done'));
}

/** one way of moving things (the mouse, a finger, the keyboard), for the parts of a play that are the same */
type Way = {
  place: (item: Locator, where: Target, answer?: string | null) => Promise<void>;
  press: (el: Locator) => Promise<void>;
  /** the time bar on to mark i */
  step: (i: number) => Promise<void>;
  /** the magnifier's close-up put away */
  unlens: () => Promise<void>;
  /** the bottom sheet opened or closed (a no-op where the panel is always there) */
  sheet?: (open: boolean) => Promise<void>;
};
const mouse = (page: Page): Way => ({
  place: (item, where, answer) => drag(page, item, where, answer),
  press: (el) => clickFree(page, el),
  step: (i) => clickFree(page, mark(page, i)),
  unlens: async () => {
    await clickFree(page, lens(page));
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'lens')).toBeFocused();
  },
});

/** a whole play from the first card to the results, with `way`; `wrong` adds the wrong moves and their answers (the
 *  mouse), `shots` names the screenshots (their size is in the file name) */
async function play(page: Page, way: Way, o: { wrong?: boolean; prefix: string; keys?: boolean }) {
  const { wrong = false, prefix } = o;
  let n = 1;
  const snap = async (what: string) => {
    await still(page);
    await shot(page, `${prefix}${String(++n).padStart(2, '0')}-${what}`);
  };
  const busyFree = async () => {
    // no move is planned for later: a drop is answered by what it does, not "wait"
    await expect.poll(async () => (await state(page)).busy ?? false).toBe(false);
  };

  // the two pigs on the table (the male off it first, and the locked start with its reason); the screen reader's
  // picture says the table is empty
  expect((await state(page)).scene).toBe(SHARED.scene.empty);
  if (wrong) {
    const start = button(page, md.buttons.start);
    await expect(start).toHaveAttribute('aria-disabled', 'true');
    await expect(start).toHaveAccessibleDescription(app.startLocked);
    await start.click({ force: true });
    await expect(toast(page, app.startLocked)).toBeVisible();
    await way.place(card(page, 'male'), spot(null, 'top'), msg('maleOff'));
  }
  await way.place(card(page, 'male'), 'table', md.right.male);
  await runTo(page, 'male');
  await way.place(card(page, 'female'), 'table', md.right.bothPlaced);
  await runTo(page, 'female');
  await snap('placed');
  expect(await steps(page)).toEqual(['active', ...Array(8).fill('locked')]);
  await way.press(button(page, md.buttons.start));
  await expect(panel(page)).toContainText(md.stageTitles[0]);

  // which is which: a click beside them first
  if (wrong) {
    await still(page);
    const bare = await barePoint(page);
    expect(bare).not.toBeNull();
    await page.mouse.click(bare!.x, bare!.y);
    await expect(toast(page, msg('identifyWrong'))).toBeVisible();
  }
  await way.press(hot(page, 'pig-left'));
  await expect(toast(page, md.right.maleId)).toBeVisible();
  await way.press(hot(page, 'pig-right'));
  await expect(toast(page, md.right.femaleId)).toBeVisible();
  await expect(tag(page, md.labels.male)).toBeVisible();
  await expect(tag(page, md.labels.female)).toBeVisible();
  await expect.poll(() => tagsCovering(page)).toEqual([]);
  await snap('identified');
  expect((await steps(page))[0]).toBe('done');

  // the cells: the sperm to the male, the egg to the female (each to the other first)
  await way.press(button(page, app.next));
  await runTo(page, 'phase2');
  await still(page);
  if (wrong) {
    await way.place(pick(page, 'sperm'), 'femaleArea', msg('spermWrong'));
    await way.place(pick(page, 'egg'), 'maleArea', msg('eggWrong'));
  }
  await way.place(pick(page, 'sperm'), 'maleArea', md.right.spermPlaced);
  // from the keyboard the focus goes on to the cell left to place, then to ▶ TIẾP TỤC
  if (o.keys) await expect(pick(page, 'egg')).toBeFocused();
  await runTo(page, 'sperm');
  await way.place(pick(page, 'egg'), 'femaleArea', `${md.right.eggPlaced} ${md.msg.phaseDone}`);
  if (o.keys) await expect(button(page, app.next)).toBeFocused();
  await runTo(page, 'egg');
  await expect.poll(() => tagsCovering(page)).toEqual([]);
  await snap('cells');
  expect((await steps(page)).slice(0, 2)).toEqual(['done', 'done']);

  // the fertilization: a click on the egg, a sperm let go far from it, then by it
  await way.press(button(page, app.next));
  await runTo(page, 'phase3');
  await saysTask(page);
  await still(page);
  if (wrong) {
    await clickFree(page, hot(page, 'egg'));
    await expect(toast(page, msg('eggClick'))).toBeVisible();
    await way.place(pick(page, 'swim0'), spot(null, 'bottom'), msg('spermFar'));
  }
  await way.place(pick(page, 'swim0'), 'egg');
  await drawnAt(page, 'fert');
  await shot(page, `${prefix}${String(++n).padStart(2, '0')}-fert`);
  await runTo(page, 'fertDone');
  await expect(toast(page, md.right.fertilized)).toBeVisible();
  // the sperm is gone (DropZones put the focus on the tray's first card): ▶ TIẾP TỤC takes it as it comes
  if (o.keys) await expect(button(page, app.next)).toBeFocused();
  await expect(panel(page)).toContainText(md.stageTitles[2]);

  // the zygote: the magnifier on nothing, then on it; a click on it
  await way.press(button(page, app.next));
  await runTo(page, 'phase4');
  await saysTask(page);
  if (o.keys) await expect(card(page, 'lens')).toBeFocused();
  await still(page);
  if (wrong) await way.place(card(page, 'lens'), spot(null, 'bottom'), msg('lensZygoteOff'));
  await way.place(card(page, 'lens'), 'zygote', `${md.right.zygote} ${app.zygoteClickTask}`);
  await runTo(page, 'lens');
  await expect(lens(page)).toHaveAccessibleName(fmt(T8.lensClose, md.steps[3]));
  await snap('zygote-lens');
  await way.unlens();
  await way.press(hot(page, 'zygote'));
  await expect(toast(page, md.right.zygote)).toBeVisible();

  // the embryo: the time bar from Ngày 0 to Ngày 30 (a locked mark first, the magnifier early), the magnifier on it
  await way.press(button(page, md.buttons.embryo));
  await runTo(page, 'embryo0');
  if (o.keys) await expect(slider(page)).toBeFocused();
  if (wrong) {
    await expect(mark(page, 3)).toHaveAttribute('aria-disabled', 'true');
    await expect(mark(page, 3)).toHaveAccessibleDescription(md.msg.markLocked);
    await mark(page, 3).click({ force: true });
    await expect(toast(page, md.msg.markLocked)).toBeVisible();
    await still(page);
    await way.place(card(page, 'lens'), 'embryo', app.lensEmbryoEarly);
    await way.unlens();
  }
  for (const i of [1, 2, 3]) {
    await way.step(i);
    await runTo(page, `embryo${i}`);
  }
  await expect(toast(page, md.msg.embryoLensTask)).toBeAttached();
  await snap('embryo');
  // the embryo stands above the time bar (on a phone held sideways too), and above ▶ TIẾP TỤC once that comes
  await expect.poll(() => underBar(page)).toEqual([]);
  await way.place(card(page, 'lens'), 'embryo', app.lensOn);
  await runTo(page, 'lens');
  await way.unlens();
  await still(page);
  await expect.poll(() => underBar(page)).toEqual([]);

  // the fetus: Ngày 70, near the birth; its parts; the magnifier
  await way.press(button(page, app.next));
  await runTo(page, 'fetus0');
  for (const i of [1, 2]) {
    await way.step(i);
    await runTo(page, `fetus${i}`);
  }
  await still(page);
  for (const p of ['head', 'body', 'legs', 'tail'] as const) {
    await way.press(hot(page, `part-${p}`));
    await expect(tag(page, md.parts[p])).toBeVisible();
  }
  await expect.poll(() => tagsCovering(page)).toEqual([]);
  await snap('fetus-parts');
  await expect.poll(() => underBar(page)).toEqual([]);
  await way.place(card(page, 'lens'), 'fetus', `${md.right.fetusPart} ${app.lensOn}`);
  await runTo(page, 'lens');
  await way.unlens();
  await still(page);
  await expect.poll(() => underBar(page)).toEqual([]);

  // the birth; the newborn: a click beside it, the magnifier before it is clicked, then on it (its regions)
  await way.press(button(page, app.next));
  // the shot once the fade is over: the sow and her newborn on the table
  await drawnAt(page, 'born');
  await expect(page.locator('.e8-overlay .fade')).toHaveCount(0);
  await shot(page, `${prefix}${String(++n).padStart(2, '0')}-birth`);
  await expect(toast(page, md.right.kittenBorn)).toBeVisible();
  await still(page);
  if (wrong) {
    const bare = await barePoint(page);
    expect(bare).not.toBeNull();
    await page.mouse.click(bare!.x, bare!.y);
    await expect(toast(page, msg('kittenOff'))).toBeVisible();
    await way.place(card(page, 'lens'), 'kitten', app.kittenFirst);
    await way.unlens();
    // the camera glides back from the close-up: the piglet's hotspot and place are measured once it is at rest
    await still(page);
  }
  await way.press(hot(page, 'kitten'));
  await expect(toast(page, md.msg.kittenLensTask)).toBeVisible();
  await way.place(card(page, 'lens'), 'kitten', md.right.kittenLens);
  await runTo(page, 'regions');
  for (const r of md.regions) await expect(tag(page, r)).toBeVisible();
  await snap('newborn-lens');
  await way.unlens();

  // the piglet grows (1 week to 2 months), then three piglets side by side to compare
  await way.press(button(page, app.next));
  await runTo(page, 'growth0');
  for (const i of [1, 2, 3]) {
    await way.step(i);
    await runTo(page, `growth${i}`);
    if (i === 2) {
      // the growing piglet stands above the time bar (the bar goes once the three piglets come); the screen reader's
      // picture names its mark
      await still(page);
      await expect.poll(() => underBar(page)).toEqual([]);
      expect((await state(page)).scene).toContain(`(${md.marks.growth[2]})`);
    }
  }
  await runTo(page, 'compare');
  // the time bar went away with the focus on it: the focus went to the first piglet, never to the page
  if (o.keys) await expect(hot(page, 'cmp0')).toBeFocused();
  await still(page);
  for (const i of [0, 1, 2]) {
    await busyFree();
    await way.press(hot(page, `cmp${i}`));
    await expect(tag(page, md.labels.compare[i])).toBeVisible();
  }
  await expect(toast(page, md.right.compareAll)).toBeAttached();
  await expect.poll(() => tagsCovering(page)).toEqual([]);
  await snap('compared');

  // the adult: 6 months, 1 year
  await way.press(button(page, app.next));
  await runTo(page, 'adult0');
  for (const i of [1, 2]) {
    await way.step(i);
    await runTo(page, `adult${i}`);
  }
  await expect(toast(page, md.right.adultAll)).toBeAttached();
  expect((await state(page)).scene).toContain(`${md.steps[8].toLocaleLowerCase('vi')} (${md.marks.adult[2]})`);
  await snap('adult');
  await expect.poll(() => underBar(page)).toEqual([]);

  // the sorting: a wrong card, then the eight in order
  await way.press(button(page, app.next));
  await runTo(page, 'phase10');
  if (o.keys) await expect(sortCard(page, CARD_ORDER[0])).toBeFocused();
  for (const t of ['male', 'female', 'lens']) await expect(card(page, t)).toHaveCount(0);
  await snap('sorting');
  if (wrong) await way.place(sortCard(page, 3), 'slot0', md.msg.sortWrong);
  for (let i = 0; i < 8; i++) await way.place(sortCard(page, i), `slot${i}`, i === 7 ? md.sort.right : null);
  await runTo(page, 'diagram');
  await way.sheet?.(true);
  await expectResults(page);
  await snap('results');
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the whole play with every wrong move answered; the magnifier, the time bars, the sorting, the results', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'm01-start');
    await expectNoSeriousAxe(page);
    expect(await steps(page)).toEqual(['active', ...Array(8).fill('locked')]);
    await expect(panel(page).locator('.task')).toContainText(msg('placeMaleTask'));
    await play(page, mouse(page), { wrong: true, prefix: 'm' });
    await expectNoSeriousAxe(page);
    // XEM LẠI THÍ NGHIỆM: a stage's page and back, nothing changed
    await button(page, md.buttons.review).click();
    await expect(page.locator('#e8-review')).toBeFocused();
    await page.locator('[data-review="2"]').click();
    await expect(page.locator('#e8-review')).toHaveText(md.stageTitles[2]);
    await expect(page.locator('#e8-review')).toBeFocused();
    await shot(page, 'm12-review');
    await button(page, app.reviewBack).click();
    await expect(page.locator('[data-review="2"]')).toBeFocused();
    await button(page, app.reviewClose).click();
    await expect(button(page, md.buttons.review)).toBeFocused();
    expect(await steps(page)).toEqual(Array(9).fill('done'));
    // every program the end drew had had its first use while the stage was loading (task 2.9)
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('touch, 390x844 (upright)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the whole play with a finger; the panel in the bottom sheet', async ({ page }) => {
    const errors = watchErrors(page);
    const handle = page.locator('.panel .handle');
    const sheet = async (open: boolean) => {
      if ((await handle.getAttribute('aria-expanded')) !== String(open)) await tap(page, handle);
      await expect(handle).toHaveAttribute('aria-expanded', String(open));
      // the sheet gives the 3D view back or takes it: the camera reframes, and a drop is aimed at the picture at rest
      await still(page);
    };
    const way: Way = {
      place: (item, where, answer) => touchDrag(page, item, where, answer),
      press: (el) => tap(page, el),
      step: (i) => tap(page, mark(page, i)),
      unlens: async () => {
        // a tap on a busy machine is now and then taken for a long press (no click): tried again while the close-up stays
        await expect(async () => {
          if (await lens(page).count()) await tap(page, lens(page));
          await expect(lens(page)).toHaveCount(0, { timeout: 3000 });
        }).toPass({ timeout: 30_000 });
      },
      sheet,
    };
    await open(page);
    await still(page);
    await shot(page, 't01-start');
    await play(page, way, { prefix: 't' });
    await shot(page, 't12-results-sheet');
    await expectNoSeriousAxe(page);
    expect(errors).toEqual([]);
  });
});

test.describe('keyboard, 844x390', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('Tab, Enter and the arrows only: pick and place, the slider, where the focus goes, the review', async ({ page }) => {
    const errors = watchErrors(page);
    const way: Way = {
      place: async (item, where, answer) => {
        if (typeof where !== 'string') throw new Error('the keyboard places on a named place');
        await keyPlace(page, item, where, answer);
        expect(await focusKept(page)).toBe(true);
      },
      press: async (el) => {
        await tabTo(page, el);
        await page.keyboard.press('Enter');
        await expect.poll(() => focusKept(page)).toBe(true);
      },
      // the slider has the focus (TIẾP TỤC hands it over); an arrow moves the picture to the next mark
      step: async () => {
        await tabTo(page, slider(page), true);
        await page.keyboard.press('ArrowRight');
      },
      unlens: async () => {
        await tabTo(page, lens(page));
        await page.keyboard.press('Enter');
        await expect(lens(page)).toHaveCount(0);
        await expect(card(page, 'lens')).toBeFocused();
      },
    };
    await open(page);
    await still(page);
    await shot(page, 'k01-start');
    await play(page, way, { prefix: 'k', keys: true });
    // the focus went to the results' heading as the last stage card's place went away
    await expect(page.locator('#e8-finish')).toBeFocused();
    // the review, from the keyboard: each page takes the focus, and gives it back where it came from
    await way.press(button(page, md.buttons.review));
    await expect(page.locator('#e8-review')).toBeFocused();
    await way.press(page.locator('[data-review="5"]'));
    await expect(page.locator('#e8-review')).toHaveText(md.stageTitles[5]);
    await expect(page.locator('#e8-review')).toBeFocused();
    await way.press(button(page, app.reviewBack));
    await expect(page.locator('[data-review="5"]')).toBeFocused();
    await way.press(button(page, app.reviewClose));
    await expect(button(page, md.buttons.review)).toBeFocused();
    expect(errors).toEqual([]);
  });

  test('what comes takes the focus: the left pig, the sperm in the dish, the egg, TIẾP TỤC, the first of the ten sperm', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await keyPlace(page, card(page, 'male'), 'table', md.right.male);
    await runTo(page, 'male');
    await keyPlace(page, card(page, 'female'), 'table', md.right.bothPlaced);
    await runTo(page, 'female');
    // ▶ BẮT ĐẦU QUAN SÁT hands the focus to the left pig
    await tabTo(page, button(page, md.buttons.start));
    await page.keyboard.press('Enter');
    await expect(hot(page, 'pig-left')).toBeFocused();
    await page.keyboard.press('Enter');
    await tabTo(page, hot(page, 'pig-right'));
    await page.keyboard.press('Enter');
    await tabTo(page, button(page, app.next));
    await page.keyboard.press('Enter');
    // the dish comes into sight: the sperm takes the focus
    await runTo(page, 'phase2');
    await expect(pick(page, 'sperm')).toBeFocused();
    await keyPlace(page, pick(page, 'sperm'), 'maleArea', md.right.spermPlaced);
    // the sperm stays in sight, placed: the focus goes on to the egg, then (the phase over) to ▶ TIẾP TỤC
    await expect(pick(page, 'egg')).toBeFocused();
    await runTo(page, 'sperm');
    await expect(pick(page, 'egg')).toBeFocused();
    await keyPlace(page, pick(page, 'egg'), 'femaleArea');
    await expect(button(page, app.next)).toBeFocused();
    await runTo(page, 'egg');
    await expect(button(page, app.next)).toBeFocused();
    await page.keyboard.press('Enter');
    // inside the mother: the first sperm takes the focus once the ten are in sight
    await runTo(page, 'phase3');
    await expect(pick(page, 'swim0')).toBeFocused();
    await keyPlace(page, pick(page, 'swim0'), 'egg');
    // the ten sperm go as it swims in, the focus waits in the tray (never on the page); ▶ TIẾP TỤC takes it as it comes
    await expect.poll(() => focusKept(page)).toBe(true);
    await runTo(page, 'fertDone');
    await expect(button(page, app.next)).toBeFocused();
    expect(errors).toEqual([]);
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: 640x360 CSS pixels, one scrolling column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one column, nothing wider than the screen, cut off or covered: start, picked, identified, cells, sorting, results', async ({ page }) => {
    const tidy = async (at: string) => {
      const layout = async () => {
        await page.clock.runFor(100);
        return { sideways: Math.max(0, await sideways(page)), outside: await outside(page), clipped: await clipped(page), overlaps: await overlaps(page), tags: await tagsCovering(page) };
      };
      await expect.poll(layout, { message: at, timeout: 30_000 }).toEqual({ sideways: 0, outside: [], clipped: [], overlaps: [], tags: [] });
    };
    await open(page);
    await expect(page.locator('.lab')).toHaveClass(/\bflow\b/);
    await tidy('open');
    await card(page, 'male').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'table')).toBeVisible();
    await tidy('male picked');
    await zone(page, 'table').focus();
    await page.keyboard.press('Enter');
    await runTo(page, 'male');
    await keyPlace(page, card(page, 'female'), 'table', md.right.bothPlaced);
    await runTo(page, 'female');
    await button(page, md.buttons.start).click();
    await hot(page, 'pig-left').focus();
    await page.keyboard.press('Enter');
    await hot(page, 'pig-right').focus();
    await page.keyboard.press('Enter');
    await tidy('identified');
    await button(page, app.next).click();
    await runTo(page, 'phase2');
    await tidy('cells');
    await shot(page, 'z01-cells');
    await keyPlace(page, pick(page, 'sperm'), 'maleArea', md.right.spermPlaced);
    await runTo(page, 'sperm');
    await keyPlace(page, pick(page, 'egg'), 'femaleArea');
    await runTo(page, 'egg');
    await button(page, app.next).click();
    await runTo(page, 'phase3');
    await keyPlace(page, pick(page, 'swim0'), 'egg');
    // the focus moved on by the student while the sperm swims in: ▶ TIẾP TỤC comes without taking it
    await page.keyboard.press('Tab');
    await runTo(page, 'fertDone');
    await expect(button(page, app.next)).toBeVisible();
    await expect(button(page, app.next)).not.toBeFocused();
    expect(await focusKept(page)).toBe(true);
    await button(page, app.next).click();
    await runTo(page, 'phase4');
    await keyPlace(page, card(page, 'lens'), 'zygote');
    await runTo(page, 'lens');
    await tidy('magnifier');
    await shot(page, 'z02-lens');
    await clickFree(page, lens(page));
    await hot(page, 'zygote').focus();
    await page.keyboard.press('Enter');
    await button(page, md.buttons.embryo).click();
    await runTo(page, 'embryo0');
    await tidy('time bar');
    await shot(page, 'z03-bar');
    // on to the sorting (keyboard and mouse at this size), the fetus's parts, the newborn and the piglets checked on the way
    for (const i of [1, 2, 3]) {
      await mark(page, i).click();
      await runTo(page, `embryo${i}`);
    }
    await keyPlace(page, card(page, 'lens'), 'embryo');
    await runTo(page, 'lens');
    await clickFree(page, lens(page));
    await button(page, app.next).click();
    await runTo(page, 'fetus0');
    for (const i of [1, 2]) {
      await mark(page, i).click();
      await runTo(page, `fetus${i}`);
    }
    for (const p of ['head', 'body', 'legs', 'tail']) {
      await hot(page, `part-${p}`).focus();
      await page.keyboard.press('Enter');
    }
    await tidy('fetus parts');
    // each part clicked keeps its label in sight (none waits hidden to leave the room clear)
    for (const p of ['head', 'body', 'legs', 'tail'] as const) {
      const name = md.parts[p][0].toLocaleUpperCase('vi') + md.parts[p].slice(1);
      await expect(page.locator('.e8-overlay .tag:not(.wait)').filter({ hasText: new RegExp(`^${name}$`) })).toBeVisible();
    }
    await expect(page.locator('.e8-overlay .tag.wait')).toHaveCount(0);
    await shot(page, 'z03b-fetus-parts');
    await keyPlace(page, card(page, 'lens'), 'fetus');
    await runTo(page, 'lens');
    await clickFree(page, lens(page));
    await button(page, app.next).click();
    await runTo(page, 'born');
    await hot(page, 'kitten').focus();
    await page.keyboard.press('Enter');
    await keyPlace(page, card(page, 'lens'), 'kitten');
    await runTo(page, 'regions');
    await tidy('newborn regions');
    await clickFree(page, lens(page));
    await button(page, app.next).click();
    await runTo(page, 'growth0');
    for (const i of [1, 2, 3]) {
      await mark(page, i).click();
      await runTo(page, `growth${i}`);
    }
    await runTo(page, 'compare');
    for (const i of [0, 1, 2]) {
      await hot(page, `cmp${i}`).focus();
      await page.keyboard.press('Enter');
      await page.clock.runFor(1000);
    }
    await tidy('compared');
    await button(page, app.next).click();
    await runTo(page, 'adult0');
    for (const i of [1, 2]) {
      await mark(page, i).click();
      await runTo(page, `adult${i}`);
    }
    await button(page, app.next).click();
    await runTo(page, 'phase10');
    await tidy('sorting');
    for (let i = 0; i < 8; i++) await keyPlace(page, sortCard(page, i), `slot${i}`);
    await runTo(page, 'diagram');
    await expect(page.locator('#e8-finish')).toHaveText(md.finish.title);
    await tidy('results');
    await shot(page, 'z04-results');
    await page.locator('.diagram').scrollIntoViewIfNeeded();
    await expect(page.locator('.diagram')).toBeInViewport();
    await expectNoSeriousAxe(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy('results, 320 px');
    await shot(page, 'z05-results-320');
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
      // a stage rebuilt for the new size places the HTML over it only at its first frame: the clock moves on
      await still(page);
      const layout = async () => {
        await page.clock.runFor(100);
        return { sideways: Math.max(0, await sideways(page)), outside: await outside(page), clipped: await clipped(page), overlaps: await overlaps(page) };
      };
      await expect.poll(layout, { message: at, timeout: 30_000 }).toEqual({ sideways: 0, outside: [], clipped: [], overlaps: [] });
      await card(page, 'male').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'table')).toBeVisible();
      await expect.poll(async () => { await page.clock.runFor(100); return overlaps(page); }, { message: `${at}, the male picked`, timeout: 30_000 }).toEqual([]);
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
      await expect(card(page, 'male').locator('.tick')).toHaveCount(0);
    };
    await page.goto('/thi-nghiem/8?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'male')).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    // the pigs on the table, identified, the cells in the dish, a sperm by the egg: reset while it swims in
    const deep = async () => {
      await place('male', 'table');
      await expect(card(page, 'male').locator('.tick')).toBeVisible();
      await place('female', 'table');
      await expect(card(page, 'female').locator('.tick')).toBeVisible();
      await button(page, md.buttons.start).click({ timeout: 60_000 });
      await hot(page, 'pig-left').click({ timeout: 60_000 });
      await hot(page, 'pig-right').click();
      await button(page, app.next).click({ timeout: 60_000 });
      await expect(pick(page, 'sperm')).toBeVisible({ timeout: 30_000 });
      await place('egg', 'maleArea');
      await expect(toast(page, msg('eggWrong'))).toBeVisible();
      await place('sperm', 'maleArea');
      await expect.poll(async () => (await state(page)).logic.spermPlaced).toBe(true);
      await expect.poll(async () => (await moments(page)).sperm ?? 1).toBeLessThanOrEqual(0);
      await place('egg', 'femaleArea');
      await expect(button(page, app.next)).toBeVisible({ timeout: 60_000 });
      await button(page, app.next).click();
      await expect(pick(page, 'swim0')).toBeVisible({ timeout: 60_000 });
      await place('swim0', 'egg');
      // reset while it swims in (the fertilization planned, not over)
      await expect.poll(async () => (await moments(page)).fertDone ?? -1).toBeGreaterThan(1);
      await page.waitForTimeout(1000);
      expect((await state(page)).logic.fertilized).toBe(false);
      await reset();
    };
    await deep();
    await settle(page);
    await page.waitForTimeout(1500);
    const after = await count(page, cdp);
    console.log('fresh', brief(fresh), '\nafter', brief(after));
    // no shader first used once the stage was ready, at the slowest tier too (task 2.9)
    expect(fresh.lab.lateFirstUses).toBe(0);
    expect(after.lab.lateFirstUses).toBe(0);
    expect(after.state).toEqual(fresh.state);
    expect(after.lab).toEqual(fresh.lab);
    expect(after.live).toEqual(fresh.live);
    expect(after.listeners).toBe(fresh.listeners);
    expect(after.delegated).toBe(fresh.delegated);
    expect(after.documents).toBe(fresh.documents);
    expect(after.nodes.attached).toBe(fresh.nodes.attached);
    expect(steady(after).audio).toEqual(steady(fresh).audio);
    expect(after.audio).toMatchObject({ contexts: 1, kits: 1, state: 'running', sources: 0 });

    // a second and a third reset: the third exactly as the second (the first resets may leave Svelte's one-time
    // template caches)
    await deep();
    await settle(page);
    await page.waitForTimeout(1500);
    const second = await count(page, cdp);
    await deep();
    await settle(page);
    await page.waitForTimeout(1500);
    const third = await count(page, cdp);
    console.log('second', brief(second), '\nthird', brief(third));
    expect(steady(third)).toEqual(steady(second));
    expect(third.lab.lateFirstUses).toBe(0);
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
