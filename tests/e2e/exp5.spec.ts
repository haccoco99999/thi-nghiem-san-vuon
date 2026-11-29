// Experiment 5 in the browser, on Playwright's virtual clock moved to the lab's named moments: the tomato flower, its
// parts, the pollination, the pollen tube, the fertilization, then the fruit and its seeds over 30 days. Three whole
// plays, each with another way of moving things: with the mouse at 1280x720 (every wrong move on the way, the pollen
// tube pulled down the style, the results checked with axe), with a finger on an upright phone (the panel in the
// bottom sheet), and with the keyboard alone on a phone held sideways (pick and place, where the focus goes when a
// control takes itself away, the frame's TẠM DỪNG in the part that runs by itself). Then: text spacing and 200 % zoom
// (nothing cut off, covered or off the screen), three resets that leave what a fresh start holds, and every sound of
// the catalog rendered offline without clipping. Screenshots for the eyes go to logs/exp5-shots.
import { test, expect, type Locator, type Page } from '@playwright/test';
import TEXT from '../../src/lib/content/exp5';
import { SHARED } from '../../src/lib/content/shared';
import { resolveMsg } from '../../src/lib/core/messages';
import { expectNoSeriousAxe } from './axe';
import { clipped, outside, overlaps, sideways, textSpacing } from './layout';
import { countLive, count, brief, steady, still as settle } from './leftover';
import { finger, centre } from './touch';
import { card, drag, drawnAt, grip, hold, keyPlace, moments, open, runTo, shot, state, still, tabTo, tap, toast, touchDrag, zone, type Box } from './exp5-helpers';

const md = TEXT.md, app = TEXT.app;
const msg = (k: string, part?: string) => resolveMsg(5, TEXT, k, part ? { part } : undefined)!;
const T5 = { lensClose: 'Cất kính lúp' };
/** the sounds of experiment 5 (src/lib/experiments/exp5/sounds.ts) */
const SOUNDS = ['set', 'lens', 'open', 'dot', 'ting', 'dust', 'germ', 'grow', 'chime', 'lapse', 'snip', 'slice', 'sparkle'];
/** the parts in the order the dots ask for them */
const PARTS = ['stamen', 'filament', 'anther', 'pistil', 'stigma', 'style', 'ovary', 'ovule'] as const;
test.describe.configure({ mode: 'parallel', timeout: 900_000 });
test.use({ actionTimeout: 30_000 });

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // (the shared dev server runs without its websocket, HMR off: Vite's own client complains about it)
  const vite = /WebSocket connection to 'ws:|\[vite\]|Vite server/;
  page.on('console', (m) => { if (m.type() === 'error' && !vite.test(m.text())) errors.push(m.text()); });
  let loads = 0;
  page.on('load', () => { if (++loads > 1) console.warn(`exp5: the page was loaded again (${loads})`); });
  return errors;
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const btn = (page: Page, id: 'structure' | 'pollinate' | 'lapse') => page.locator(`[data-btn="${id}"]`);
const hotspot = (page: Page, id: string) => page.locator(`[data-hotspot="${id}"]`);
const caption = (page: Page) => page.locator('.mid .caption');
const toastTexts = (page: Page) => page.locator('.toast').allTextContents();
const steps = async (page: Page) => (await state(page)).steps as string[];

/** the rectangles of the places the tube's tip can go to now (the tip picked, then put down again) */
async function tipZones(page: Page, ids: string[], how: 'mouse' | 'finger') {
  const tip = grip(page, 'tip');
  if (how === 'mouse') await tip.click();
  else await tap(page, tip);
  await expect(tip, JSON.stringify(await page.evaluate(() => {
    const s = (window as any).__labHooks.state(), b = document.querySelector('[data-pick="tip"]')!.getBoundingClientRect();
    return { picked: s.picked, busy: s.pending, message: s.message, toasts: s.toasts, at: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.outerHTML.slice(0, 80) };
  }))).toHaveAttribute('aria-pressed', 'true');
  const out: Record<string, Box> = {};
  for (const id of ids) {
    await expect(zone(page, id)).toBeVisible();
    out[id] = (await zone(page, id).boundingBox())!;
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-zone]')).toHaveCount(0);
  return out;
}
/** the tube's tip pulled with the mouse or a finger to a point (it follows the style, then the ovary's cut face) */
async function pull(page: Page, to: { x: number; y: number }, how: 'mouse' | 'finger') {
  const c = centre((await grip(page, 'tip').boundingBox())!);
  if (how === 'mouse') {
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.move(c.x + (to.x - c.x) * 0.1, c.y + (to.y - c.y) * 0.1, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 14 });
    await page.mouse.up();
  } else {
    const f = await finger(page, c);
    await f.move(to, 16);
    await f.up();
  }
}
/** where the style enters the ovary: on the style's line, 0.13 of the ovary's height under its top */
const entry = (z: Record<string, Box>) => ({ x: z.style.x + z.style.width / 2, y: z.ovary.y + z.ovary.height * 0.13 });

/** the results in the side panel: the heading, the chain and the conclusion */
type Rect = { l: number; t: number; r: number; b: number };
const inside = (a: Rect, m: Rect) => a.l >= m.l - 1 && a.r <= m.r + 1 && a.t >= m.t - 1 && a.b <= m.b + 1;
const meet = (a: Rect, b: Rect) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
/** the lengths of the dots' lines, in the parts' order (each from a dot to its part: longer when the camera is closer) */
const lineLengths = (page: Page) => page.evaluate(() => [...document.querySelectorAll('.e5-overlay .lines line:not(.halo)')].map((l) =>
  Math.hypot(+l.getAttribute('x2')! - +l.getAttribute('x1')!, +l.getAttribute('y2')! - +l.getAttribute('y1')!)));
/** the toasts on the screen (once the one of the part just clicked is there): they are gone before the camera rests */
async function toastsOf(page: Page, p: (typeof PARTS)[number]) {
  await expect(toast(page, `${md.parts[p]}:`)).toBeVisible();
  return page.evaluate(() => [...document.querySelectorAll('.toast')].filter((t) => getComputedStyle(t).visibility !== 'hidden').map((t) => {
    const b = t.getBoundingClientRect();
    return { l: b.left, t: b.top, r: b.right, b: b.bottom };
  }));
}
/** the camera close to the part just looked at (step 4), at rest: the part's line drawn longer than in the picture of
 *  the whole open flower (`whole`); its dot and its name (1rem at least) inside the middle column (the picture's free
 *  part) and under no toast (`toasts`: the ones there right after the click); the next dot there too, under no toast
 *  and no control, and the first thing a click on its middle meets */
async function closeUp(page: Page, p: (typeof PARTS)[number], whole: number[], toasts: Rect[]) {
  await drawnAt(page, 'obs-' + p);
  const r = await page.evaluate(() => {
    const box = (e: Element | null | undefined): Rect | null => {
      const b = e?.getBoundingClientRect();
      return b && (b.width || b.height) ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null;
    };
    const all = (q: string) => [...document.querySelectorAll(q)].filter((e) => getComputedStyle(e).visibility !== 'hidden').map(box).filter((b): b is Rect => !!b);
    const lit = document.querySelector('.e5-overlay .dot.lit'), next = document.querySelector('.e5-overlay .dot.next');
    const name = lit?.querySelector('.name'), nc = box(next?.querySelector('.core')), line = document.querySelector('.e5-overlay .lines line.lit');
    return {
      mid: box(document.querySelector('.mid'))!, toasts: all('.toast'), controls: all('.controls > *, .mid-top > *'),
      core: box(lit?.querySelector('.core')), name: box(name), font: name ? parseFloat(getComputedStyle(name).fontSize) : 0,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize), next: nc,
      hit: nc ? document.elementFromPoint((nc.l + nc.r) / 2, (nc.t + nc.b) / 2)?.closest('.dot') === next : null,
      len: line ? Math.hypot(+line.getAttribute('x2')! - +line.getAttribute('x1')!, +line.getAttribute('y2')! - +line.getAttribute('y1')!) : 0,
    };
  });
  const at = `${p} (${page.viewportSize()!.width}x${page.viewportSize()!.height})`, over = [...toasts, ...r.toasts];
  const zoom = r.len / whole[PARTS.indexOf(p)];
  test.info().annotations.push({ type: 'close-up', description: `${at}: ${zoom.toFixed(2)}x the whole flower` });
  expect(zoom, `${at}: the camera closer than to the whole flower`).toBeGreaterThan(1.02);
  expect(r.core && inside(r.core, r.mid), `${at}: its dot in the free part`).toBe(true);
  expect(r.name && inside(r.name, r.mid), `${at}: its name in the free part`).toBe(true);
  expect(r.font, `${at}: its name 1rem at least`).toBeGreaterThanOrEqual(r.rem - 0.01);
  expect(over.filter((t) => meet(r.core!, t) || meet(r.name!, t)), `${at}: its dot and name under no toast`).toEqual([]);
  if (p === PARTS[PARTS.length - 1]) return;
  expect(r.next && inside(r.next, r.mid), `${at}: the next dot in the free part`).toBe(true);
  expect([...over, ...r.controls].filter((t) => meet(r.next!, t)), `${at}: the next dot under no toast or control`).toEqual([]);
  expect(r.hit, `${at}: a click on the next dot's middle meets it`).toBe(true);
}
/** the card THỜI GIAN and the buttons below the picture cover nothing it shows: not the points the names point at
 *  (the tube's tip, the fruit), not a name, not the plate's magnifier; and what the moment shows is there */
async function clearOfControls(page: Page, want: 'ovary' | 'plant' | 'plate') {
  const r = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll('.controls > *')].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.height);
    const hit = (l: number, t: number, r: number, b: number) => boxes.some((c) => l < c.right && r > c.left && t < c.bottom && b > c.top);
    const out: string[] = [];
    for (const t of document.querySelectorAll<HTMLElement>('.tag[data-at]')) {
      const o = t.parentElement!.getBoundingClientRect(), [x, y] = t.dataset.at!.split(' ').map(Number), b = t.getBoundingClientRect();
      if (hit(o.left + x - 2, o.top + y - 2, o.left + x + 2, o.top + y + 2)) out.push(`${t.textContent} (its point)`);
      if (hit(b.left, b.top, b.right, b.bottom)) out.push(`${t.textContent} (its name)`);
    }
    for (const e of document.querySelectorAll<HTMLElement>('.glass, [data-pick]')) {
      const b = e.getBoundingClientRect();
      if (b.width && hit(b.left, b.top, b.right, b.bottom)) out.push(e.dataset.pick ?? e.className);
    }
    const tags = [...document.querySelectorAll('.tag')].map((t) => t.textContent!.trim());
    return { out, tags, glass: document.querySelectorAll('.glass').length, tip: !!document.querySelector('[data-pick="tip"]'), controls: boxes.length };
  });
  expect(r.out, want).toEqual([]);
  if (want === 'ovary') expect(r.tip, want).toBe(true);
  if (want === 'plant') expect(r.tags, want).toContain(md.labels.fruit);
  if (want === 'plate') {
    expect(r.glass, want).toBeGreaterThan(0);
    expect(r.tags, want).toEqual(expect.arrayContaining([md.labels.flesh, md.labels.jelly, md.labels.seed]));
  }
  if (want !== 'ovary') expect(r.controls, want).toBeGreaterThan(1);
}
async function expectResults(page: Page) {
  await expect(page.locator('#e5-finish')).toHaveText(md.finish.title);
  await expect(page.locator('.panel')).toContainText(md.finish.chain);
  expect(await steps(page)).toEqual(['done', 'done', 'done', 'done', 'done', 'locked']);
}

test.describe('mouse, 1280x720', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('the flower, its parts, the pollination, the tube, the fertilization and 30 days, with every wrong move', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await expectNoSeriousAxe(page);
    await shot(page, 'm01-start');
    // the magnifier before the flower: the toast says what to do (the clock stands still from just before each drop
    // until its toast is checked: a toast lasts less than a drag on a busy machine). The flower on the grass behind the
    // table, above the table's place: off the table (app.flowerOff), it goes back to the tray
    await hold(page);
    await drag(page, card(page, 'lens'), 'bench', msg('placeFirst'));
    await drag(page, card(page, 'flower'), { zone: 'bench', at: (b: Box) => {
      expect(b.y).toBeGreaterThan(260);
      return { x: b.x + b.width / 2, y: b.y - 80 };
    } }, msg('flowerOff'));
    await expect(card(page, 'flower')).toBeVisible();
    await drag(page, card(page, 'flower'), 'bench', app.placed);
    await page.clock.resume();
    await runTo(page, 'placed');
    await still(page);
    // the flower's card once more, dropped on the view: nothing to say (null message), the flower stays
    await hold(page);
    const before = await toastTexts(page);
    const c = centre((await card(page, 'flower').boundingBox())!), v = (await page.locator('.mid').boundingBox())!;
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    await page.mouse.move(c.x + 30, c.y - 10, { steps: 3 });
    await page.mouse.move(v.x + v.width / 2, v.y + v.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(page.locator('.drag-ghost')).toHaveCount(0);
    expect(await toastTexts(page)).toEqual(before);
    expect((await state(page)).logic.placed).toBe(true);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // (on the table away from the flower: the flower's place is over the middle of the table's)
    await drag(page, card(page, 'lens'), { zone: 'bench', at: (b: Box) => ({ x: b.x + b.width * 0.2, y: b.y + b.height * 0.8 }) }, app.lensOff);
    await drag(page, card(page, 'lens'), 'flower', app.lensOn);
    await page.clock.resume();
    await runTo(page, 'lens');
    await drawnAt(page, 'lens');
    await shot(page, 'm02-lens');
    await btn(page, 'structure').click();
    await runTo(page, 'structure');
    await drawnAt(page, 'structure');
    // a dot out of turn: the stamen first
    await hold(page);
    await page.locator('.dot:not(.next)').last().click();
    await expect(toast(page, msg('obsOrder', md.parts.stamen))).toBeVisible();
    await page.clock.resume();
    const whole = await lineLengths(page);
    expect(whole).toHaveLength(PARTS.length);
    for (const p of PARTS) {
      await expect(page.locator('.dot.next')).toHaveAccessibleName(new RegExp(`^${md.parts[p]}`));
      await page.locator('.dot.next').click();
      const toasts = await toastsOf(page, p);
      await runTo(page, 'obs-' + p);
      await closeUp(page, p, whole, toasts);
    }
    // (close to the ovary, the dots of the stamens are out of the picture: the logic says all were seen)
    const observed = (await state(page)).logic.observed as Record<string, boolean>;
    expect(PARTS.filter((p) => !observed[p])).toEqual([]);
    await drawnAt(page, 'obs-ovule');
    await shot(page, 'm03-parts');
    await btn(page, 'pollinate').click();
    await runTo(page, 'pollStart');
    await still(page);
    await hold(page);
    await drag(page, card(page, 'stick'), 'stigma', msg('collectWrong'));
    await drag(page, card(page, 'stick'), 'anther', md.right.collected);
    await page.clock.resume();
    await runTo(page, 'collected');
    await still(page);
    // the loaded stick back on the anther: nothing to say; on a petal: a few grains fall
    await hold(page);
    const loaded = await toastTexts(page);
    await drag(page, card(page, 'stick'), 'anther');
    expect(await toastTexts(page)).toEqual(loaded);
    expect((await state(page)).logic.hasPollen).toBe(true);
    await drag(page, card(page, 'stick'), 'petal', msg('pollenWrong'));
    await page.clock.resume();
    await page.clock.runFor(1500);
    await still(page);
    await hold(page);
    await drag(page, card(page, 'stick'), 'stigma', md.right.pollinated);
    await page.clock.resume();
    await runTo(page, 'pollinated');
    await drawnAt(page, 'pollinated');
    await shot(page, 'm04-pollinated');
    await hold(page);
    await hotspot(page, 'pistil').click();
    await expect(toast(page, msg('clickPollen'))).toBeVisible();
    await page.clock.resume();
    await hotspot(page, 'pollen').click();
    await runTo(page, 'germinated');
    await still(page);
    // the tube's tip pulled away from the style: it stays short of the ovary
    const z = await tipZones(page, ['style', 'ovary'], 'mouse');
    await hold(page);
    const tip = centre((await grip(page, 'tip').boundingBox())!);
    await pull(page, { x: tip.x + 160, y: tip.y + 20 }, 'mouse');
    await expect(toast(page, msg('tubeWrong'))).toBeVisible();
    expect((await state(page)).logic.tubeAtOvary).toBe(false);
    // down the style to the ovary
    await pull(page, entry(z), 'mouse');
    await expect(toast(page, md.prompt.ovuleTask)).toBeVisible();
    await page.clock.resume();
    await runTo(page, 'ovary');
    await drawnAt(page, 'ovary');
    await shot(page, 'm05-ovary');
    // in the ovary: let go between the ovules, then on one
    const o = await tipZones(page, ['ovule2', 'ovule3'], 'mouse');
    const [l, r] = [centre(o.ovule2), centre(o.ovule3)];
    await hold(page);
    // (between two ovules, in the ovary's core: neither is near enough)
    await pull(page, { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 }, 'mouse');
    await expect(toast(page, msg('ovuleWrong'))).toBeVisible();
    await pull(page, centre(o.ovule3), 'mouse');
    await expect(toast(page, md.right.ovuleReached)).toBeVisible();
    await page.clock.resume();
    await runTo(page, 'ovule');
    await still(page);
    await hold(page);
    await drag(page, grip(page, 'male'), 'ovary', msg('maleWrong'));
    await drag(page, grip(page, 'male'), 'ovule');
    await page.clock.resume();
    // THỤ TINH ĐÃ XẢY RA lasts 4 s: the clock stands still while it is checked
    await runTo(page, 'fertilized', -0.6);
    await hold(page);
    await expect(caption(page)).toHaveText(md.right.fertBig);
    await shot(page, 'm06-fertilized');
    await page.clock.resume();
    await runTo(page, 'fertilized');
    expect(await steps(page)).toEqual(['done', 'done', 'done', 'open', 'open', 'locked']);
    await btn(page, 'lapse').click();
    await runTo(page, 'day7');
    await runTo(page, 'plant');
    await drawnAt(page, 'plant');
    await shot(page, 'm07-day7');
    await button(page, app.keepGoing).click();
    await runTo(page, 'day14');
    await still(page);
    await hotspot(page, 'fruit').click();
    await runTo(page, 'seeds');
    await drawnAt(page, 'seeds');
    await shot(page, 'm08-seeds');
    await button(page, app.keepGoing).click();
    await runTo(page, 'day30');
    await still(page);
    await hotspot(page, 'fruit').click();
    await runTo(page, 'sliced');
    await drawnAt(page, 'sliced');
    await shot(page, 'm09-plate');
    await button(page, app.seeResults).click();
    await runTo(page, 'results');
    await still(page);
    await expectResults(page);
    await shot(page, 'm10-results');
    await expectNoSeriousAxe(page);
    expect(errors).toEqual([]);
  });
});

test.describe('touch, 390x844 (upright)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the whole play with a finger, the panel in the bottom sheet', async ({ page }) => {
    const errors = watchErrors(page);
    const handle = page.locator('.panel .handle');
    const sheet = async (open: boolean) => {
      if ((await handle.getAttribute('aria-expanded')) !== String(open)) await tap(page, handle);
      await expect(handle).toHaveAttribute('aria-expanded', String(open));
    };
    // a button of the panel: the sheet opened, the button, the sheet closed; the camera reframes, so the picture
    // must be at rest before the next drop is aimed
    const press = async (b: Locator) => {
      await sheet(true);
      await tap(page, b);
      await sheet(false);
      await still(page);
    };
    await open(page);
    await still(page);
    await shot(page, 't01-start');
    await hold(page);
    await touchDrag(page, card(page, 'flower'), 'bench', app.placed);
    await page.clock.resume();
    await runTo(page, 'placed');
    await still(page);
    await hold(page);
    await touchDrag(page, card(page, 'lens'), 'flower', app.lensOn);
    await page.clock.resume();
    await runTo(page, 'lens');
    await drawnAt(page, 'lens');
    await shot(page, 't02-lens');
    await press(btn(page, 'structure'));
    await runTo(page, 'structure');
    await drawnAt(page, 'structure');
    const whole = await lineLengths(page);
    expect(whole).toHaveLength(PARTS.length);
    for (const p of PARTS) {
      await tap(page, page.locator('.dot.next'));
      const toasts = await toastsOf(page, p);
      await runTo(page, 'obs-' + p);
      await closeUp(page, p, whole, toasts);
    }
    await drawnAt(page, 'obs-ovule');
    await sheet(true);
    await shot(page, 't03-parts');
    await sheet(false);
    await still(page);
    await press(btn(page, 'pollinate'));
    await runTo(page, 'pollStart');
    await still(page);
    await hold(page);
    await touchDrag(page, card(page, 'stick'), 'anther', md.right.collected);
    await page.clock.resume();
    await runTo(page, 'collected');
    await still(page);
    await hold(page);
    await touchDrag(page, card(page, 'stick'), 'stigma', md.right.pollinated);
    await page.clock.resume();
    await runTo(page, 'pollinated');
    await still(page);
    await tap(page, hotspot(page, 'pollen'));
    await runTo(page, 'germinated');
    await still(page);
    const z = await tipZones(page, ['style', 'ovary'], 'finger');
    await hold(page);
    await pull(page, entry(z), 'finger');
    await expect(toast(page, md.prompt.ovuleTask)).toBeVisible();
    await page.clock.resume();
    await runTo(page, 'ovary');
    await still(page);
    const o = await tipZones(page, ['ovule5'], 'finger');
    await hold(page);
    await pull(page, centre(o.ovule5), 'finger');
    await expect(toast(page, md.right.ovuleReached)).toBeVisible();
    await page.clock.resume();
    await runTo(page, 'ovule');
    await still(page);
    await touchDrag(page, grip(page, 'male'), 'ovule');
    await runTo(page, 'fertilized');
    await drawnAt(page, 'fertilized');
    await shot(page, 't04-fertilized');
    await sheet(true);
    await tap(page, btn(page, 'lapse'));
    // the part that runs by itself closes the sheet
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    await runTo(page, 'plant');
    await still(page);
    await tap(page, button(page, app.keepGoing));
    await runTo(page, 'day14');
    await still(page);
    await tap(page, hotspot(page, 'fruit'));
    await runTo(page, 'seeds');
    await drawnAt(page, 'seeds');
    await shot(page, 't05-seeds');
    await tap(page, button(page, app.keepGoing));
    await runTo(page, 'day30');
    await still(page);
    await tap(page, hotspot(page, 'fruit'));
    await runTo(page, 'sliced');
    await drawnAt(page, 'sliced');
    await shot(page, 't06-plate');
    await tap(page, button(page, app.seeResults));
    await runTo(page, 'results');
    await sheet(true);
    await expectResults(page);
    await shot(page, 't07-results');
    expect(errors).toEqual([]);
  });
});

test.describe('keyboard, 844x390', () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test('pick and place only; the focus goes on when its control goes; TẠM DỪNG holds the days; the results at 200 % zoom', async ({ page }) => {
    const errors = watchErrors(page);
    await open(page);
    await still(page);
    await hold(page);
    // the focus starts on the page's first thing (tabTo fails when the focus has fallen on the body)
    await page.keyboard.press('Tab');
    await keyPlace(page, card(page, 'lens'), 'bench', msg('placeFirst'));
    await keyPlace(page, card(page, 'flower'), 'bench', app.placed);
    await page.clock.resume();
    await runTo(page, 'placed');
    await still(page);
    await hold(page);
    await keyPlace(page, card(page, 'lens'), 'flower', app.lensOn);
    await page.clock.resume();
    await runTo(page, 'lens');
    await drawnAt(page, 'lens');
    await shot(page, 'k02-lens');
    await tabTo(page, btn(page, 'structure'));
    await page.keyboard.press('Enter');
    await runTo(page, 'structure');
    // the cut done, the dot to see first has the focus
    await expect(page.locator('.dot.next')).toBeFocused();
    await drawnAt(page, 'structure');
    const whole = await lineLengths(page);
    expect(whole).toHaveLength(PARTS.length);
    for (const p of PARTS) {
      // the dot just seen keeps the focus: one Tab goes on to the next one
      if (p !== PARTS[0]) await page.keyboard.press('Tab');
      await expect(page.locator('.dot.next')).toBeFocused();
      await expect(page.locator('.dot.next')).toHaveAccessibleName(new RegExp(`^${md.parts[p]}`));
      await page.keyboard.press('Enter');
      const toasts = await toastsOf(page, p);
      await runTo(page, 'obs-' + p);
      await closeUp(page, p, whole, toasts);
    }
    await drawnAt(page, 'obs-ovule');
    await shot(page, 'k03-parts');
    await tabTo(page, btn(page, 'pollinate'));
    await page.keyboard.press('Enter');
    // THỰC HIỆN THỤ PHẤN's job is done: the stick's card has the focus
    await expect(card(page, 'stick')).toBeFocused();
    await runTo(page, 'pollStart');
    await still(page);
    await hold(page);
    await keyPlace(page, card(page, 'stick'), 'anther', md.right.collected);
    await page.clock.resume();
    await runTo(page, 'collected');
    await still(page);
    await hold(page);
    await keyPlace(page, card(page, 'stick'), 'stigma', md.right.pollinated);
    await page.clock.resume();
    await runTo(page, 'pollinated');
    await still(page);
    await tabTo(page, hotspot(page, 'pollen'));
    await page.keyboard.press('Enter');
    await runTo(page, 'germinated');
    // the pollen's hotspot went with the germination: the tube's tip has the focus
    await expect(grip(page, 'tip')).toBeFocused();
    await keyPlace(page, grip(page, 'tip'), 'ovary');
    await runTo(page, 'ovary');
    await drawnAt(page, 'ovary');
    await clearOfControls(page, 'ovary');
    await shot(page, 'k04-ovary');
    await keyPlace(page, grip(page, 'tip'), 'ovule3', md.right.ovuleReached);
    await runTo(page, 'ovule');
    // the tip went once in its ovule: the male cell has the focus
    await expect(grip(page, 'male')).toBeFocused();
    await keyPlace(page, grip(page, 'male'), 'ovule');
    await runTo(page, 'fertilized');
    await expect(btn(page, 'lapse')).toBeFocused();
    await page.keyboard.press('Enter');
    await runTo(page, 'lapse1');
    // TẠM DỪNG: the days stand still while the page's clock runs on
    await hold(page);
    await tabTo(page, button(page, SHARED.sequence.pause), true);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.resume)).toBeFocused();
    const at = (await moments(page)).day7;
    await page.clock.runFor(4000);
    expect(Math.abs((await moments(page)).day7 - at)).toBeLessThan(0.05);
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await page.clock.resume();
    await runTo(page, 'plant');
    await drawnAt(page, 'plant');
    await clearOfControls(page, 'plant');
    await shot(page, 'k05-plant');
    // TẠM DỪNG went with the run: the focus is on the page's things again (not the body), and TIẾP TỤC TUA NHANH
    // is reached; pressed, it hands the focus to TẠM DỪNG
    await tabTo(page, button(page, app.keepGoing));
    await page.keyboard.press('Enter');
    await expect(button(page, SHARED.sequence.pause)).toBeFocused();
    await runTo(page, 'day14');
    await still(page);
    await tabTo(page, hotspot(page, 'fruit'));
    await page.keyboard.press('Enter');
    // the fruit's button went: the focus rests on the task
    await expect(page.locator('[data-focus-rest]')).toBeFocused();
    await runTo(page, 'seeds');
    await tabTo(page, button(page, app.keepGoing));
    await page.keyboard.press('Enter');
    await runTo(page, 'day30');
    await still(page);
    await tabTo(page, hotspot(page, 'fruit'));
    await page.keyboard.press('Enter');
    await runTo(page, 'sliced');
    await drawnAt(page, 'sliced');
    await clearOfControls(page, 'plate');
    await shot(page, 'k06-plate');
    await tabTo(page, button(page, app.seeResults));
    await page.keyboard.press('Enter');
    await runTo(page, 'results');
    // XEM KẾT QUẢ's job is done: the results' title has the focus
    await expect(page.locator('#e5-finish')).toBeFocused();
    await expectResults(page);
    await still(page);
    await shot(page, 'k01-results');
    // the results at 200 % zoom (one scrolling column) and on the smallest phone held upright, then with wider text
    // spacing too (WCAG 1.4.10 and 1.4.12; the text spacing test below stops before the results). Held upright, the
    // results are in the bottom sheet: opened, it covers the tray strip on purpose, so only what is cut off or sticks
    // out counts there
    const handle = page.locator('.panel .handle');
    const layout = async (at: string, covers = true) => {
      await expect.poll(async () => {
        await page.clock.runFor(100);
        return { sideways: (await sideways(page)) > 0, outside: await outside(page), clipped: await clipped(page), overlaps: covers ? await overlaps(page) : [] };
      }, { message: at, timeout: 30_000 }).toEqual({ sideways: false, outside: [], clipped: [], overlaps: [] });
    };
    for (const spacing of [false, true]) {
      if (spacing) await textSpacing(page);
      for (const vp of [{ width: 640, height: 360 }, { width: 320, height: 640 }]) {
        const at = `results, ${vp.width}x${vp.height}${spacing ? ', text spacing' : ''}`;
        await page.setViewportSize(vp);
        await layout(at);
        const upright = await handle.isVisible();
        if (upright) {
          await handle.click();
          await expect(handle).toHaveAttribute('aria-expanded', 'true');
          await layout(`${at}, the sheet open`, false);
        }
        await page.locator('#e5-finish').scrollIntoViewIfNeeded();
        await shot(page, spacing ? 'k08-results-spacing' : 'k07-results');
        if (upright) {
          await handle.click();
          await expect(handle).toHaveAttribute('aria-expanded', 'false');
        }
      }
    }
    await expectNoSeriousAxe(page);
    expect(errors).toEqual([]);
  });
});

// WCAG 1.4.10 and 1.4.12: at 200 % zoom and on the smallest phone, with wider lines, paragraphs, letters and words,
// nothing is lost, before and after a card is picked
test.describe('text spacing and zoom', () => {
  test('line 1.5, paragraphs 2 em, letters 0.12 em, words 0.16 em: nothing cut off, covered or off the screen', async ({ page }) => {
    await open(page);
    await textSpacing(page);
    for (const vp of [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 640, height: 360 }, { width: 320, height: 640 }]) {
      const at = `${vp.width}x${vp.height}`;
      await page.setViewportSize(vp);
      // the stage rebuilt for the new size lays the HTML over it at its first frame: the clock moves while it polls
      await expect.poll(async () => {
        await page.clock.runFor(100);
        return { sideways: (await sideways(page)) > 0, outside: await outside(page), clipped: await clipped(page), overlaps: await overlaps(page) };
      }, { message: at, timeout: 30_000 }).toEqual({ sideways: false, outside: [], clipped: [], overlaps: [] });
      await still(page);
      await card(page, 'flower').focus();
      await page.keyboard.press('Enter');
      await expect(zone(page, 'bench')).toBeVisible();
      await expect.poll(() => overlaps(page), `${at}, the flower picked`).toEqual([]);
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
      await expect(card(page, 'flower').locator('.tick')).toHaveCount(0);
    };
    await page.goto('/thi-nghiem/5?tier=slow');
    await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 90_000 });
    await expect(card(page, 'flower')).not.toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('button', { name: SHARED.topBar.help }).click();
    await page.keyboard.press('Escape');
    await settle(page);
    await expect.poll(() => page.evaluate(() => (window as any).__audioStats().state)).toBe('running');
    const fresh = await count(page, cdp);

    // the flower, a wrong drop and its toast, the magnifier, the cut and two parts seen
    const parts = async () => {
      await place('flower', 'bench');
      await expect(card(page, 'flower').locator('.tick')).toBeVisible();
      await page.waitForTimeout(1500);
      await place('lens', 'bench');
      await expect(toast(page, app.lensOff)).toBeVisible();
      await place('lens', 'flower');
      await expect(page.getByRole('button', { name: T5.lensClose })).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(1200);
      await btn(page, 'structure').click();
      await expect(page.locator('.dot.next')).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(1500);
      await page.locator('.dot.next').click();
      await page.waitForTimeout(400);
      await page.locator('.dot.next').click();
      await page.waitForTimeout(800);
      await reset();
    };
    await parts();
    // the flower and the magnifier, reset while the camera glides to the close-up
    await place('flower', 'bench');
    await expect(card(page, 'flower').locator('.tick')).toBeVisible();
    await page.waitForTimeout(1500);
    await place('lens', 'flower');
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

    // a third reset: exactly the same again, the nodes kept off the page too
    await parts();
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
