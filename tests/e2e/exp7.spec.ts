// Experiment 7 (the butterfly life cycle) in the browser, on Playwright's virtual clock moved to the lab's named
// moments: the garden corner with its perch, the big leaf, the flower and the table in front. Three whole plays, each
// with another way of moving things: with the mouse at 1280x720 (every wrong move on the way, the magnifier on the
// eggs and the pupa, the ruler, the moults, the 3D cut and a forming part, the sorting with a wrong card and its hint,
// the results), with a finger on an upright phone (the panel in the bottom sheet), and with the keyboard alone on a
// phone held sideways (pick and place, the frame's TẠM DỪNG in the parts that run by themselves, where the focus goes
// when a button takes itself away). Then: 200 % zoom (one scrolling column, nothing cut off or covered), text spacing,
// three resets that leave what a fresh start holds, and every sound of the catalog rendered offline without clipping.
// Screenshots for the eyes go to logs/exp7-shots.
import { test, expect, type Page } from '@playwright/test';
import TEXT from '../../src/lib/content/exp7';
import { SHARED, fmt } from '../../src/lib/content/shared';
import { resolveMsg } from '../../src/lib/core/messages';
import { expectNoSeriousAxe } from './axe';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settle } from './leftover';
import { card, drag, drawnAt, hold, keyPlace, moments, open, pick, runTo, shot, spot, state, still, tabTo, tagsCovering, tap, toast, touchDrag, zone } from './exp7-helpers';

const md = TEXT.md, app = TEXT.app;
const msg = (k: string) => resolveMsg(7, TEXT, k)!;
/** the screen's own words (src/lib/experiments/exp7/texts.ts) */
const T7 = { lensClose: 'Cất kính lúp: {0}', measured: 'Sâu non dài {0} mm.', mm: '{0} mm' };
/** the sounds of experiment 7 (src/lib/experiments/exp7/sounds.ts) */
const SOUNDS = ['flutter', 'land', 'lay', 'crack', 'munch', 'moult', 'shimmer', 'emerge', 'join', 'nectar', 'lens', 'glint', 'card'];
/** the stage cards as they stand in the tray (STAGE_ORDER), and the logic's card i in slot i */
const STAGE_ORDER = [2, 0, 3, 1];
test.describe.configure({ mode: 'parallel', timeout: 900_000 });
test.use({ actionTimeout: 30_000 });

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (the shared dev server runs without its websocket, HMR off: Vite's own client complains about it)
  const vite = /WebSocket connection to 'ws:|\[vite\]|Vite server/;
  page.on('console', (m) => { if (m.type() === 'error' && !vite.test(m.text())) errors.push(m.text()); });
  let loads = 0;
  page.on('load', () => { if (++loads > 1) console.warn(`exp7: the page was loaded again (${loads})`); });
  return errors;
}
const steps = async (page: Page) => (await state(page)).steps as string[];
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const lens = (page: Page) => page.locator('.e7-overlay button.lens');
const tag = (page: Page, text: string) => page.locator('.e7-overlay .tag').filter({ hasText: text });
const reading = (page: Page) => page.locator('.e7-overlay .tag.reading');
const panel = (page: Page) => page.locator('.panel');
const stageCard = (page: Page, i: number) => card(page, `stage${i}`);
const PARTS = ['wing', 'leg', 'eye', 'proboscis'] as const;
/** the cut's four dots (44 px squares) lie apart: none over another */
const dotsApart = (page: Page) => page.evaluate(() => {
  const r = [...document.querySelectorAll('[data-hotspot^="part-"]')].map((e) => e.getBoundingClientRect());
  const over = (p: DOMRect, q: DOMRect) => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1;
  return r.length === 4 && r.every((p, i) => r.slice(i + 1).every((q) => !over(p, q)));
});
/** the fertilization card's names clear of the frame and of one another while it plays (TẠM DỪNG over the picture)
 *  and when it is done (▶ TIẾP TỤC under it) */
async function cardClear(page: Page) {
  await drawnAt(page, 'fert');
  await expect(tag(page, md.labels.zygote)).toBeVisible();
  await expect.poll(() => tagsCovering(page)).toEqual([]);
  await runTo(page, 'fertDone');
  await expect(button(page, md.buttons.go)).toBeVisible();
  await expect.poll(() => tagsCovering(page)).toEqual([]);
}

/** a point of the 3D view with nothing over it, well away from the pupa's dots (null: none) */
const barePoint = (page: Page) => page.evaluate(() => {
  const r = document.querySelector('#noi-dung')!.getBoundingClientRect();
  const dots = [...document.querySelectorAll('[data-hotspot]')].map((e) => e.getBoundingClientRect());
  for (let y = r.top + 24; y < r.bottom - 24; y += 16) for (let x = r.left + 24; x < r.right - 24; x += 16) {
    const far = dots.every((d) => Math.hypot(x - (d.left + d.right) / 2, y - (d.top + d.bottom) / 2) > 120);
    if (far && document.elementFromPoint(x, y) instanceof HTMLCanvasElement) return { x, y };
  }
  return null;
});

/** the results in the side panel: the heading, the diagram box by box, the conclusion, the steps all done */
async function expectResults(page: Page) {
  await expect(page.locator('#e7-finish')).toHaveText(md.finish.title);
  await expect(panel(page)).toContainText(md.finish.line);
  const boxes = panel(page).locator('.diagram li');
  await expect(boxes).toHaveCount(md.diagram.length);
  for (const [i, d] of md.diagram.entries()) await expect(boxes.nth(i)).toHaveText(d);
  for (const p of md.finish.conclusion) await expect(panel(page)).toContainText(p);
  await expect(panel(page)).toContainText(md.finish.message);
  expect(await steps(page)).toEqual(Array(8).fill('done'));
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the whole life cycle with every wrong move answered; magnifier, ruler, cut, sorting hint, results', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'm01-start');
    await expectNoSeriousAxe(page);
    expect(await steps(page)).toEqual(['active', ...Array(7).fill('locked')]);
    await expect(panel(page).locator('.task')).toContainText(msg('placeTask'));

    // the two butterflies: the male let go off the garden, then in it; the female on the leaf
    await drag(page, card(page, 'male'), spot(null), msg('maleOff'));
    await drag(page, card(page, 'male'), 'area', md.right.male);
    await runTo(page, 'male');
    await still(page);
    await drag(page, card(page, 'female'), spot(null), msg('femaleOff'));
    await drag(page, card(page, 'female'), 'area', md.right.pair);
    await runTo(page, 'pair');
    expect(await steps(page)).toEqual(['done', 'active', ...Array(6).fill('locked')]);
    await still(page);
    await shot(page, 'm02-pair');
    await expect(tag(page, md.labels.male)).toBeVisible();
    await expect(tag(page, md.labels.female)).toBeVisible();
    // the male on the branch let go away from her, then on her
    await drag(page, pick(page, 'maleFly'), spot('area', 'top'), msg('maleFar'));
    // he flies back to his place first (a drop meanwhile is answered "wait")
    await runTo(page, 'back');
    await drag(page, pick(page, 'maleFly'), 'female', md.right.mate);
    await drawnAt(page, 'mating');
    await shot(page, 'm03-mating');
    await drawnAt(page, 'fert');
    await shot(page, 'm04-fert');
    await expect(tag(page, md.labels.zygote)).toBeVisible();
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    await runTo(page, 'fertDone');
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'open', ...Array(4).fill('locked')]);
    // ▶ TIẾP TỤC takes itself away: the focus goes on to the female's card (she goes onto the leaf next)
    await button(page, md.buttons.go).click();
    await expect(card(page, 'female')).toBeFocused();
    await expect(toast(page, md.right.afterFert)).toBeVisible();
    // the camera glides to the leaf: a drop is aimed only at a picture at rest
    await still(page);
    await shot(page, 'm05-leaf');
    await drag(page, card(page, 'female'), spot('area', 'top'), msg('femaleLeaf'));
    await drag(page, card(page, 'female'), 'leaf', md.right.layStart);
    // from here she lays by herself, for less than a drag lasts on a busy machine: the clock stands still meanwhile
    // (the camera is at rest: a drag's places need no new frame)
    await hold(page);
    await drag(page, card(page, 'lens'), 'leaf', app.busy);
    await drawnAt(page, 'laying');
    await shot(page, 'm06-laying');
    await runTo(page, 'laid');
    await page.clock.resume();
    await expect(tag(page, md.labels.eggs)).toBeVisible();
    await still(page);
    // the magnifier on the garden away from the eggs, then on the eggs; closed, the focus is back on its card
    await drag(page, card(page, 'lens'), async (p) => (await barePoint(p))!, msg('lensEggsOff'));
    await expect(lens(page)).toHaveCount(0);
    await drag(page, card(page, 'lens'), 'eggs', md.right.eggsLens);
    await expect(page.locator('.e7-overlay .chip')).toHaveText(md.labels.eggsLens);
    await runTo(page, 'eggsLens');
    await still(page);
    await shot(page, 'm07-eggs-lens');
    await lens(page).click();
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'lens')).toBeFocused();
    await expect(panel(page)).toContainText(md.marks.eggs);

    // the hatching: NGÀY 3, NGÀY 7, the caterpillar
    await button(page, md.buttons.hatch).click();
    await expect(card(page, 'leaf')).toBeFocused();
    await drawnAt(page, 'day3');
    await shot(page, 'm08-day3');
    await runTo(page, 'hatched');
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'done', 'done', 'active', 'locked', 'locked']);
    await still(page);
    await shot(page, 'm09-hatched');
    // the ruler away from the caterpillar, then along it: its reading over the picture; a click puts it away
    await drag(page, card(page, 'ruler'), spot('area', 'top'), msg('rulerFar'));
    await drag(page, card(page, 'ruler'), 'larva', fmt(T7.measured, 3));
    await expect(reading(page)).toContainText(fmt(T7.mm, 3));
    await still(page);
    await shot(page, 'm10-ruler');
    await reading(page).click();
    await expect(reading(page)).toHaveCount(0);
    await expect(card(page, 'ruler')).toBeFocused();
    // the leaf away from it, then to it: it eats, moults three times, walks to the branch and turns into a pupa (a
    // long part: TẠM DỪNG shows; the clock stands still for the short labels of the moults)
    await drag(page, card(page, 'leaf'), spot('area', 'top'), msg('leafFar'));
    await drag(page, card(page, 'leaf'), 'larva', md.right.eating);
    await hold(page);
    await expect(button(page, SHARED.sequence.pause)).toBeVisible();
    await drawnAt(page, 'eating');
    await shot(page, 'm11-eating');
    await drawnAt(page, 'moult1', 0.3);
    await expect(tag(page, md.labels.moult[0])).toBeVisible();
    await shot(page, 'm12-moult1');
    await drawnAt(page, 'grown');
    await shot(page, 'm13-grown');
    await drawnAt(page, 'hang');
    await shot(page, 'm14-hang');
    await runTo(page, 'pupa');
    await page.clock.resume();
    await expect(button(page, SHARED.sequence.pause)).toHaveCount(0);
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'done', 'done', 'done', 'active', 'locked']);
    await expect(panel(page)).toContainText(md.marks.fed);
    // the pupa: TUA NHANH is locked (with its reason) until the cut has been shown
    const emerge = button(page, md.buttons.emerge);
    await expect(emerge).toHaveAttribute('aria-disabled', 'true');
    await emerge.click({ force: true });
    await expect(toast(page, md.msg.locked)).toBeVisible();
    await still(page);
    await shot(page, 'm15-pupa');
    await drag(page, card(page, 'lens'), 'pupa', app.lensOn);
    await expect(page.locator('.e7-overlay .chip')).toHaveText(md.labels.pupa);
    await still(page);
    await shot(page, 'm16-pupa-lens');
    await lens(page).click();
    await expect(card(page, 'lens')).toBeFocused();
    await expect(panel(page)).toContainText(md.marks.pupa);
    // the 3D cut: the focus goes on to TUA NHANH, open once the cut has been shown
    await button(page, md.buttons.cut).click();
    await expect(emerge).toBeFocused();
    await runTo(page, 'cut');
    await expect(emerge).not.toHaveAttribute('aria-disabled', 'true');
    await expect(panel(page)).toContainText(md.marks.inside);
    await still(page);
    await shot(page, 'm17-cut');
    // a click on the picture off the pupa's dots says what to click
    const bare = await barePoint(page);
    expect(bare).not.toBeNull();
    await page.mouse.click(bare!.x, bare!.y);
    await expect(toast(page, msg('partOff'))).toBeVisible();
    // a forming part lit (they are not needed to go on)
    await page.locator('[data-hotspot="part-wing"]').click();
    await expect(tag(page, md.parts.wing)).toBeVisible();
    await expect(panel(page).locator('.parts li.done')).toHaveText([`${md.parts.wing}✓`]);
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    await still(page);
    await shot(page, 'm18-part');
    // the emergence (a long part), to the flower
    await emerge.click();
    await drawnAt(page, 'emerging');
    await shot(page, 'm19-emerging');
    await drawnAt(page, 'wings');
    await shot(page, 'm20-wings');
    await drawnAt(page, 'adult');
    await shot(page, 'm21-adult');
    await runTo(page, 'sorting');
    expect(await steps(page)).toEqual(Array(8).fill('done'));
    // the sorting: the tray holds the four stage cards; a wrong card, its hint in the panel, then the right order
    for (const t of ['male', 'female', 'lens', 'leaf', 'ruler']) await expect(card(page, t)).toHaveCount(0);
    for (let i = 0; i < 4; i++) await expect(stageCard(page, i)).toContainText(md.sort.cards[i]);
    await still(page);
    await shot(page, 'm22-sorting');
    await drag(page, stageCard(page, 1), 'slot0', md.msg.sortWrong);
    await expect(panel(page).locator('.e7-sort')).toContainText(md.sort.hint);
    for (let i = 0; i < 3; i++) await drag(page, stageCard(page, i), `slot${i}`);
    await drag(page, stageCard(page, 3), 'slot3', md.sort.right);
    await runTo(page, 'results');
    await expectResults(page);
    await still(page);
    await shot(page, 'm23-results');
    await expectNoSeriousAxe(page);
    // every program the end drew had had its first use while the stage was loading (task 2.9)
    expect(await page.evaluate(() => (window as any).__labHooks.counts().stage.lateFirstUses)).toBe(0);
    expect(errors).toEqual([]);
  });
});

test.describe('touch, 390x844 (upright)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the whole life cycle with a finger; the panel in the bottom sheet', async ({ page }) => {
    const errors = watchErrors(page);
    const handle = page.locator('.panel .handle');
    const sheet = async (open: boolean) => {
      if ((await handle.getAttribute('aria-expanded')) !== String(open)) await tap(page, handle);
      await expect(handle).toHaveAttribute('aria-expanded', String(open));
      // the sheet gives the 3D view back or takes it: the camera reframes, and a drop is aimed at the picture at rest
      await still(page);
    };
    await open(page);
    await still(page);
    await shot(page, 't01-start');
    await touchDrag(page, card(page, 'male'), 'area', md.right.male);
    await runTo(page, 'male');
    await touchDrag(page, card(page, 'female'), 'area', md.right.pair);
    await runTo(page, 'pair');
    await still(page);
    await shot(page, 't02-pair');
    await touchDrag(page, pick(page, 'maleFly'), 'female', md.right.mate);
    await cardClear(page);
    await still(page);
    await shot(page, 't03-fert');
    await tap(page, button(page, md.buttons.go));
    await still(page);
    await touchDrag(page, card(page, 'female'), 'leaf', md.right.layStart);
    await runTo(page, 'laid');
    await still(page);
    await touchDrag(page, card(page, 'lens'), 'eggs', md.right.eggsLens);
    await runTo(page, 'eggsLens');
    await still(page);
    await shot(page, 't04-eggs-lens');
    // its name holds the words it shows (WCAG 2.5.3)
    await expect(lens(page)).toHaveAccessibleName(fmt(T7.lensClose, md.labels.eggsLens));
    await expect(lens(page).locator('.chip')).toHaveText(md.labels.eggsLens);
    await tap(page, lens(page));
    await expect(lens(page)).toHaveCount(0);
    await tap(page, button(page, md.buttons.hatch));
    await runTo(page, 'hatched');
    await still(page);
    await shot(page, 't05-hatched');
    await sheet(true);
    await expect(panel(page)).toContainText(md.marks.eggs);
    await shot(page, 't06-sheet');
    await sheet(false);
    await touchDrag(page, card(page, 'ruler'), 'larva', fmt(T7.measured, 3));
    await still(page);
    await shot(page, 't07-ruler');
    await touchDrag(page, card(page, 'leaf'), 'larva', md.right.eating);
    // (the clock stopped for the moult's checks: the growth runs on by itself)
    await hold(page);
    await drawnAt(page, 'moult2');
    await shot(page, 't08-moult2');
    // the ruler stayed along it: the panel's reading follows the moults, and the new length is said
    await expect(reading(page)).toContainText(fmt(T7.mm, 16));
    await expect(panel(page)).toContainText(`${md.tools.ruler}: ${fmt(T7.mm, 16)}`);
    await expect(toast(page, fmt(T7.measured, 16))).toBeAttached();
    await page.clock.resume();
    await runTo(page, 'pupa');
    await still(page);
    await tap(page, button(page, md.buttons.cut));
    await runTo(page, 'cut');
    await still(page);
    await shot(page, 't09-cut');
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    // every dot of the cut can be tapped, its name clear of the frame
    expect(await dotsApart(page)).toBe(true);
    for (const p of PARTS) {
      await tap(page, page.locator(`[data-hotspot="part-${p}"]`));
      await expect(tag(page, md.parts[p])).toBeVisible();
      await expect.poll(() => tagsCovering(page)).toEqual([]);
    }
    await tap(page, button(page, md.buttons.emerge));
    await drawnAt(page, 'wings');
    await shot(page, 't10-wings');
    await runTo(page, 'sorting');
    await still(page);
    await shot(page, 't11-sorting');
    for (let i = 0; i < 4; i++) await touchDrag(page, stageCard(page, i), `slot${i}`, i === 3 ? md.sort.right : null);
    await runTo(page, 'results');
    await still(page);
    await shot(page, 't12-results');
    await sheet(true);
    await expectResults(page);
    await shot(page, 't13-results-sheet');
    await expectNoSeriousAxe(page);
    expect(errors).toEqual([]);
  });
});

test.describe('keyboard, 844x390', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('Tab and Enter only: pick and place, wrong drops, TẠM DỪNG, where the focus goes', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await shot(page, 'k01-start');
    await keyPlace(page, card(page, 'male'), 'area', md.right.male);
    await runTo(page, 'male');
    await keyPlace(page, card(page, 'female'), 'area', md.right.pair);
    await runTo(page, 'pair');
    // the male on the branch: picked from the picture, let go on the garden, then on the female
    await keyPlace(page, pick(page, 'maleFly'), 'area', msg('maleFar'));
    await runTo(page, 'back');
    await keyPlace(page, pick(page, 'maleFly'), 'female', md.right.mate);
    await cardClear(page);
    await tabTo(page, button(page, md.buttons.go));
    await page.keyboard.press('Enter');
    await expect(card(page, 'female')).toBeFocused();
    await keyPlace(page, card(page, 'female'), 'leaf', md.right.layStart);
    await runTo(page, 'laid');
    await keyPlace(page, card(page, 'lens'), 'eggs', md.right.eggsLens);
    await runTo(page, 'eggsLens');
    await tabTo(page, lens(page));
    await page.keyboard.press('Enter');
    await expect(card(page, 'lens')).toBeFocused();
    await tabTo(page, button(page, md.buttons.hatch));
    await page.keyboard.press('Enter');
    await expect(card(page, 'leaf')).toBeFocused();
    await runTo(page, 'hatched');
    await keyPlace(page, card(page, 'ruler'), 'larva', fmt(T7.measured, 3));
    await tabTo(page, reading(page));
    await page.keyboard.press('Enter');
    await expect(card(page, 'ruler')).toBeFocused();
    await keyPlace(page, card(page, 'leaf'), 'larva', md.right.eating);
    // the growth runs by itself: TẠM DỪNG holds it, TIẾP TỤC lets it go on (the clock stopped meanwhile, so the Tabs
    // cannot outlast it)
    await hold(page);
    await runTo(page, 'eating');
    await tabTo(page, button(page, SHARED.sequence.pause), true);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.resume)).toBeFocused();
    const before = (await moments(page)).pupa;
    await page.clock.runFor(4000);
    expect(Math.abs((await moments(page)).pupa - before)).toBeLessThan(0.05);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    // the magnifier on the caterpillar while it eats, its close-up focused: the lab puts it away as the walk to the
    // branch starts, and the focus goes back to the magnifier's card, never to the page
    await keyPlace(page, card(page, 'lens'), 'larva', app.lensOn);
    await tabTo(page, lens(page));
    await runTo(page, 'walk');
    await expect(lens(page)).toHaveCount(0);
    await expect(card(page, 'lens')).toBeFocused();
    await tabTo(page, button(page, SHARED.sequence.pause), true);
    await runTo(page, 'pupa');
    await expect(button(page, SHARED.sequence.pause)).toHaveCount(0);
    // TẠM DỪNG had the focus as it went away: the frame sends it to the task, never to the page
    await expect(panel(page).locator('.task')).toBeFocused();
    await page.clock.resume();
    await keyPlace(page, card(page, 'lens'), 'pupa', app.lensOn);
    await tabTo(page, lens(page));
    await page.keyboard.press('Enter');
    await expect(card(page, 'lens')).toBeFocused();
    // [ MẶT CẮT 3D ] hands the focus to TUA NHANH, which opens once the cut has been shown
    await tabTo(page, button(page, md.buttons.cut));
    await page.keyboard.press('Enter');
    const emerge = button(page, md.buttons.emerge);
    await expect(emerge).toBeFocused();
    await runTo(page, 'cut');
    await expect(emerge).not.toHaveAttribute('aria-disabled', 'true');
    await still(page);
    await shot(page, 'k02-cut');
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    await tabTo(page, page.locator('[data-hotspot="part-proboscis"]'));
    await page.keyboard.press('Enter');
    await expect(tag(page, md.parts.proboscis)).toBeVisible();
    await expect.poll(() => tagsCovering(page)).toEqual([]);
    // TUA NHANH hands the focus to TẠM DỪNG; when the emergence ends, the sorting's first card takes it
    await tabTo(page, emerge, true);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await runTo(page, 'sorting');
    await expect(stageCard(page, STAGE_ORDER[0])).toBeFocused();
    await still(page);
    await shot(page, 'k03-sorting');
    await keyPlace(page, stageCard(page, 3), 'slot0', md.msg.sortWrong);
    for (let i = 0; i < 4; i++) await keyPlace(page, stageCard(page, i), `slot${i}`, i === 3 ? md.sort.right : null);
    await runTo(page, 'results');
    await expectResults(page);
    // the focus stays where the last move was made (the last stage card), or goes to the results' heading if it
    // would be lost
    await expect.poll(() => page.evaluate(() => document.activeElement?.matches('[data-card="stage3"], #e7-finish') ?? false)).toBe(true);
    await still(page);
    await shot(page, 'k04-results');
    expect(errors).toEqual([]);
  });

  test('a mouse on the sideways phone: the card and the cut framed for it, every dot of the cut clicked', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await keyPlace(page, card(page, 'male'), 'area', md.right.male);
    await runTo(page, 'male');
    await keyPlace(page, card(page, 'female'), 'area', md.right.pair);
    await runTo(page, 'pair');
    await keyPlace(page, pick(page, 'maleFly'), 'female', md.right.mate);
    await runTo(page, 'fertDone');
    await button(page, md.buttons.go).click();
    await still(page);
    await keyPlace(page, card(page, 'female'), 'leaf', md.right.layStart);
    await runTo(page, 'laid');
    await button(page, md.buttons.hatch).click();
    await runTo(page, 'hatched');
    await keyPlace(page, card(page, 'leaf'), 'larva', md.right.eating);
    await runTo(page, 'pupa');
    await button(page, md.buttons.cut).click();
    await runTo(page, 'cut');
    await still(page);
    // a click waits until the dot itself is the one hit (no other dot, message or button over it)
    expect(await dotsApart(page)).toBe(true);
    for (const p of PARTS) {
      await page.locator(`[data-hotspot="part-${p}"]`).click();
      await expect(tag(page, md.parts[p])).toBeVisible();
      await expect.poll(() => tagsCovering(page)).toEqual([]);
    }
    await still(page);
    await shot(page, 'k05-parts');
    expect(errors).toEqual([]);
  });
});

test.describe('200 % zoom', () => {
  // 1280x720 at 200 %: 640x360 CSS pixels, one scrolling column
  test.use({ viewport: { width: 640, height: 360 } });

  test('one column, nothing wider than the screen, cut off or covered: start, picked, cut, sorting, results', async ({ page }) => {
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
    await expect(zone(page, 'area')).toBeVisible();
    await tidy('male picked');
    await zone(page, 'area').focus();
    await page.keyboard.press('Enter');
    await runTo(page, 'male');
    await keyPlace(page, card(page, 'female'), 'area', md.right.pair);
    await runTo(page, 'pair');
    await keyPlace(page, pick(page, 'maleFly'), 'female', md.right.mate);
    await runTo(page, 'fert');
    await tidy('fertilization');
    await runTo(page, 'fertDone');
    await button(page, md.buttons.go).click();
    await keyPlace(page, card(page, 'female'), 'leaf', md.right.layStart);
    await runTo(page, 'laid');
    await button(page, md.buttons.hatch).click();
    await runTo(page, 'hatched');
    await keyPlace(page, card(page, 'ruler'), 'larva', fmt(T7.measured, 3));
    await tidy('ruler');
    await keyPlace(page, card(page, 'leaf'), 'larva', md.right.eating);
    await runTo(page, 'pupa');
    await button(page, md.buttons.cut).click();
    await runTo(page, 'cut');
    await page.locator('[data-hotspot="part-leg"]').focus();
    await page.keyboard.press('Enter');
    await tidy('cut');
    await shot(page, 'z01-cut');
    await button(page, md.buttons.emerge).click();
    await runTo(page, 'sorting');
    await tidy('sorting');
    for (let i = 0; i < 4; i++) await keyPlace(page, stageCard(page, i), `slot${i}`);
    await runTo(page, 'results');
    await expect(page.locator('#e7-finish')).toHaveText(md.finish.title);
    await tidy('results');
    await shot(page, 'z02-results');
    await page.locator('.diagram').scrollIntoViewIfNeeded();
    await expect(page.locator('.diagram')).toBeInViewport();
    await expectNoSeriousAxe(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await tidy('results, 320 px');
    await shot(page, 'z03-results-320');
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
      await expect(zone(page, 'area')).toBeVisible();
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
    await page.goto('/thi-nghiem/7?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'male')).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    // the pair in the middle of the mating, with a wrong drop and its toast
    const mating = async () => {
      await place('male', 'area');
      await expect(card(page, 'male').locator('.tick')).toBeVisible();
      await place('female', 'area');
      await expect(pick(page, 'maleFly')).toBeVisible({ timeout: 30_000 });
      await place('maleFly', 'area');
      await expect(toast(page, msg('maleFar'))).toBeVisible();
      // he flies back to his place first (a drop meanwhile is answered "wait"): on her once he is back
      await expect.poll(async () => (await moments(page)).back ?? 1).toBeLessThanOrEqual(0);
      await place('maleFly', 'female');
      await expect.poll(async () => (await state(page)).logic.mated).toBe(true);
      await page.waitForTimeout(1500);
      await reset();
    };
    await mating();
    // on to the laying, reset while she lays
    await place('male', 'area');
    await place('female', 'area');
    await expect(pick(page, 'maleFly')).toBeVisible({ timeout: 30_000 });
    await place('maleFly', 'female');
    await button(page, md.buttons.go).click({ timeout: 60_000 });
    await place('female', 'leaf');
    await expect(toast(page, md.right.layStart)).toBeVisible();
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

    // a third reset: exactly the same again (the first resets may leave Svelte's one-time template caches)
    await mating();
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
