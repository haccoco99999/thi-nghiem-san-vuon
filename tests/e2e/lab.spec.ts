// The shared lab screen (task 2.4) on Experiment 1: dragging a card with the mouse, the keyboard's pick and place with
// wrong drops answered by soft toasts, Escape, the help and reset dialogs, the bottom sheet of an upright phone, and
// the fourteen days with their pause button. Real time: the experiment clock follows the stage's clock.
import { test, expect, type Page } from '@playwright/test';
import { SHARED } from '../../src/lib/content/shared';
import TEXT from '../../src/lib/content/exp1';
import { expectNoSeriousAxe } from './axe';

const md = TEXT.md, app = TEXT.app;
const card = (page: Page, id: string) => page.locator(`[data-card="${id}"]`);
const zone = (page: Page, id: string) => page.locator(`[data-zone="${id}"]`);
const toasts = (page: Page) => page.locator('.toast');

async function open(page: Page) {
  await page.goto('/thi-nghiem/1');
  await expect(page.locator('[data-stage-status]')).toHaveAttribute('data-stage-status', 'ready', { timeout: 60_000 });
  await expect(card(page, 'potA')).not.toHaveAttribute('aria-disabled', 'true');
}
/** pick and place with the keyboard: Enter on the card puts the focus on the first zone; Enter there drops */
async function place(page: Page, item: string, where: string) {
  await card(page, item).focus();
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toHaveAttribute('aria-pressed', 'true');
  await zone(page, where).focus();
  await page.keyboard.press('Enter');
  await expect(card(page, item)).toBeFocused();
}

test.describe('wide screen', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('a pot dragged with the mouse lands on the table and gets its ✓', async ({ page }) => {
    await open(page);
    const from = (await card(page, 'potA').boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 30, from.y + from.height / 2, { steps: 3 });
    // while it is dragged, the places it can go light up
    await expect(page.locator('.drag-ghost')).toBeVisible();
    const bench = (await zone(page, 'bench').boundingBox())!;
    await page.mouse.move(bench.x + bench.width / 2, bench.y + bench.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(toasts(page).filter({ hasText: app.placedA })).toBeVisible();
    await expect(card(page, 'potA').locator('.tick')).toBeVisible();
    await expect(page.locator('.drag-ghost')).toHaveCount(0);
    await expect(page.locator('.step[aria-current="step"]')).toContainText(md.steps[0]);
  });

  test('keyboard pick and place: wrong drops get a soft toast, Escape cancels, the right ones move the steps on', async ({ page }) => {
    await open(page);
    // the temperature is locked until both pots are on the table: the buttons say why, a press changes nothing
    const down = page.getByRole('button', { name: SHARED.temperature.down });
    await expect(down).toHaveAttribute('aria-disabled', 'true');
    await expect(down).toHaveAccessibleDescription(app.unlockHint);
    await down.focus();
    await page.keyboard.press('Enter');
    await expect(toasts(page).filter({ hasText: app.unlockHint })).toBeVisible();
    await expect(page.locator('output.temp')).toHaveText('28 °C');
    // a tool before the pots: only the table lights up, and the logic says what to do first
    await place(page, 'water', 'bench');
    await expect(toasts(page).filter({ hasText: md.msg.placePotsFirst })).toBeVisible();
    await expect(card(page, 'water')).toHaveAttribute('aria-pressed', 'false');
    // Escape puts a picked card back, the focus stays on it
    await card(page, 'potA').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'bench')).toBeFocused();
    await expect(page.locator('.picked').getByText(SHARED.pick.picked.replace('{0}', md.tray.potA))).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(card(page, 'potA')).toHaveAttribute('aria-pressed', 'false');
    await expect(card(page, 'potA')).toBeFocused();
    await expect(zone(page, 'bench')).toHaveCount(0);

    await place(page, 'potA', 'bench');
    await place(page, 'potB', 'bench');
    await expect(toasts(page).filter({ hasText: app.placedBoth })).toBeVisible();
    await expect(page.locator('.step[aria-current="step"]')).toContainText(md.steps[1]);
    // a tool on the control pot
    await card(page, 'water').focus();
    await page.keyboard.press('Enter');
    await expect(zone(page, 'potA')).toBeVisible();
    await expect(zone(page, 'potB')).toBeVisible();
    await expect(zone(page, 'potA')).toHaveAccessibleName(md.placard.A);
    await expectNoSeriousAxe(page);
    await zone(page, 'potA').focus();
    await page.keyboard.press('Enter');
    await expect(toasts(page).filter({ hasText: app.toolOnControl })).toBeVisible();
    // the right place: no message on screen, but the screen reader hears where it went
    await place(page, 'water', 'potB');
    await expect(page.locator('[role="status"][aria-live="polite"]')).toContainText(SHARED.placedAt.replace('{0}', md.tray.water).replace('{1}', md.placard.B));
    await expect(card(page, 'water').locator('.tick')).toBeVisible();
    // the temperature can be changed now
    const temp = page.locator('output.temp'), before = await temp.textContent();
    await page.getByRole('button', { name: SHARED.temperature.up }).focus();
    await page.keyboard.press('Enter');
    await expect(temp).not.toHaveText(before!);
  });

  test('the help dialog lists the steps and gives the focus back; the reset dialog starts again', async ({ page }) => {
    await open(page);
    const help = page.getByRole('button', { name: SHARED.topBar.help });
    await help.click();
    const dlg = page.getByRole('dialog', { name: SHARED.topBar.help });
    await expect(dlg).toBeVisible();
    await expect(dlg.locator('ol li')).toHaveCount(app.help.length);
    await expect(dlg.getByRole('button', { name: SHARED.buttons.understood })).toBeFocused();
    await expectNoSeriousAxe(page);
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(help).toBeFocused();

    await place(page, 'potA', 'bench');
    await expect(card(page, 'potA').locator('.tick')).toBeVisible();
    const reset = page.getByRole('button', { name: SHARED.reset.button });
    await reset.click();
    const confirm = page.getByRole('dialog', { name: SHARED.reset.button });
    await expect(confirm).toContainText(SHARED.reset.confirm);
    await expect(confirm.getByRole('button', { name: SHARED.reset.no })).toBeFocused();
    await confirm.getByRole('button', { name: SHARED.reset.no }).click();
    await expect(card(page, 'potA').locator('.tick')).toBeVisible();
    await reset.click();
    await confirm.getByRole('button', { name: SHARED.reset.yes }).click();
    await expect(confirm).toBeHidden();
    await expect(card(page, 'potA').locator('.tick')).toHaveCount(0);
    await expect(page.locator('.step[aria-current="step"]')).toContainText(md.steps[0]);
    // and the pot can go on the table again
    await place(page, 'potA', 'bench');
    await expect(toasts(page).filter({ hasText: app.placedA })).toBeVisible();
  });

  test('a closed dialog gives the focus back at once, and never later from where the student has gone on', async ({ page }) => {
    await open(page);
    const reset = page.getByRole('button', { name: SHARED.reset.button });
    await reset.click();
    await expect(page.getByRole('dialog', { name: SHARED.reset.button }).getByRole('button', { name: SHARED.reset.no })).toBeFocused();
    // KHÔNG, then a card before the next frame (the browser's close event comes with it), then two frames
    const focus = await page.evaluate(async () => {
      document.querySelector<HTMLElement>('dialog[open] [data-initial]')!.click();
      await Promise.resolve();
      const back = document.activeElement?.textContent?.trim();
      document.querySelector<HTMLElement>('[data-card="potA"]')!.focus();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { back, later: document.activeElement?.getAttribute('data-card') };
    });
    expect(focus).toEqual({ back: SHARED.reset.button, later: 'potA' });
  });

  test('the fourteen days run as one sequence that can be paused', async ({ page }) => {
    await open(page);
    const start = page.getByRole('button', { name: md.startButton });
    await expect(start).toHaveAttribute('aria-disabled', 'true');
    await place(page, 'potA', 'bench');
    await place(page, 'potB', 'bench');
    await place(page, 'blackBin', 'potB');
    await expect(start).not.toHaveAttribute('aria-disabled', 'true');
    await start.click();
    const caption = page.locator('.caption');
    await expect(caption).toHaveText(md.days[0], { timeout: 10_000 });
    const pause = page.getByRole('button', { name: SHARED.sequence.pause });
    await pause.click();
    const resume = page.getByRole('button', { name: SHARED.sequence.resume });
    await expect(resume).toBeVisible();
    const held = await caption.textContent();
    await page.waitForTimeout(2500);
    await expect(caption).toHaveText(held!);
    // nothing can be dropped while it runs: the logic says nothing (the 'locked' key shows no message)
    await place(page, 'water', 'potB');
    await expect(toasts(page)).toHaveCount(0);
    await resume.click();
    await expect(page.getByRole('button', { name: SHARED.sequence.pause })).toBeFocused();
    await expect(caption).toHaveText(md.after, { timeout: 20_000 });
    await expect(page.getByRole('button', { name: SHARED.sequence.pause })).toHaveCount(0);
    // the button had the focus as it went away: it goes on to the results, not to the page
    await expect(page.locator('#e1-compare')).toBeFocused();
    await expect(page.locator('.step[aria-current="step"]')).toContainText(md.steps[3]);
  });
});

test.describe('phone held upright', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the bottom sheet shows the task, opens with its button and closes with Escape', async ({ page }) => {
    await open(page);
    const handle = page.getByRole('button', { name: SHARED.sheet.open });
    await expect(handle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.panel .task')).toHaveText(app.help[0]);
    await expect(page.getByRole('button', { name: SHARED.reset.button })).toBeHidden();
    await handle.click();
    const closeBtn = page.getByRole('button', { name: SHARED.sheet.close });
    await expect(closeBtn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('button', { name: SHARED.reset.button })).toBeVisible();
    await expectNoSeriousAxe(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: SHARED.sheet.open })).toBeFocused();
    // the strip of cards and the compact progress line
    await expect(page.getByRole('button', { name: /^Bước 1\/4/ })).toBeVisible();
    const strip = (await page.locator('.tray').boundingBox())!;
    expect(strip.height).toBeLessThan(844 * 0.25);
    // a tap picks a card, a tap on a lit zone drops it
    await card(page, 'potB').tap();
    await zone(page, 'bench').tap();
    await expect(card(page, 'potB').locator('.tick')).toBeVisible();
  });
});
