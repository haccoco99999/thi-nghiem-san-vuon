// Experiment 2's key moments at the three sizes, saved for the eyes (logs/exp2-shots): the start, the pot on the
// table, the close-up of a leaf in the dark and in the sun, the soil cut open with the magnifier, the beads rising,
// the transparent box, the end and TƯƠNG TÁC TỔNG HỢP. Not a check of the pictures: the playthroughs check the play.
import { test, expect } from '@playwright/test';
import { app, calm, card, drawnAt, hot, keyPlace, md, mol, open, shot, still, subBtn, topicBtn, sheet } from './exp2-helpers';

test.describe.configure({ timeout: 400_000 });
test.use({ actionTimeout: 30_000 });
for (const [w, h] of [[1280, 720], [390, 844], [844, 390]] as const) {
  test(`key moments at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    await still(page);
    await shot(page, '01-start');
    await keyPlace(page, card(page, 'pot'), 'table', md.placed);
    await still(page);
    await shot(page, '02-placed');
    await keyPlace(page, card(page, 'box'), 'plant', app.boxOn);
    await calm(page);
    await shot(page, '03-box');
    await hot(page, 'box').click();
    await keyPlace(page, card(page, 'magnifier'), 'stem', app.magStem);
    await still(page);
    await shot(page, '04-mag-stem');
    await sheet(page);
    await topicBtn(page, 'air').click();
    await subBtn(page, 'resp').click();
    await calm(page);
    await shot(page, '05-resp');
    await keyPlace(page, mol(page, 'o2-env'), 'leaf');
    await drawnAt(page, 'gas');
    await shot(page, '06-resp-gas');
    await calm(page);
    await shot(page, '07-resp-step2');
    await keyPlace(page, mol(page, 'co2-leaf'), 'env');
    await calm(page);
    await sheet(page);
    await subBtn(page, 'photo').click();
    await calm(page);
    await shot(page, '08-photo');
    await keyPlace(page, mol(page, 'co2-env'), 'leaf');
    await calm(page);
    await keyPlace(page, mol(page, 'o2-leaf'), 'env');
    await calm(page);
    await shot(page, '09-air-done');
    await sheet(page);
    await topicBtn(page, 'water').click();
    await subBtn(page, 'water').click();
    await still(page);
    await shot(page, '10-water');
    await keyPlace(page, card(page, 'water'), 'soil', md.wm.waterRight);
    await drawnAt(page, 'beads');
    await shot(page, '11-beads');
    await still(page);
    await sheet(page);
    await subBtn(page, 'minerals').click();
    await keyPlace(page, card(page, 'minerals'), 'soil', md.wm.mineralsRight);
    await still(page);
    await shot(page, '12-finish');
    await sheet(page);
    await page.getByRole('button', { name: md.finish.synthesis }).click();
    await calm(page);
    await shot(page, '13-synthesis');
    await page.getByRole('button', { name: app.backToTable }).click();
    await hot(page, 'soil').click();
    await still(page);
    await shot(page, '14-root-info');
    await page.keyboard.press('Escape');
    await keyPlace(page, card(page, 'magnifier'), 'soil', app.magSoil);
    await still(page);
    await shot(page, '15-root-mag');
    expect((await page.evaluate(() => (window as any).__labHooks.state())).logic.finished).toBe(true);
  });
}
