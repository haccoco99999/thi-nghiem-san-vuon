import { test, expect } from '@playwright/test';
import { expectNoSeriousAxe } from './axe';

test('home page: no serious or critical axe issue', async ({ page }) => {
  await page.goto('/');
  await expectNoSeriousAxe(page);
});

test('top bar: names, tooltips on hover and focus, Escape, sound setting kept', async ({ page }) => {
  await page.goto('/thi-nghiem/1');
  await expect(page).toHaveTitle('Các yếu tố cần thiết cho sự sống và phát triển của thực vật – Phòng thí nghiệm sân vườn');
  const home = page.getByRole('link', { name: 'Về trang chủ' });
  const help = page.getByRole('button', { name: 'Hướng dẫn' });
  await expect(home).toBeVisible();
  await expect(help).toBeVisible();
  for (const el of [home, help]) {
    const box = (await el.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  // the tooltip shows on keyboard focus and closes with Escape
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  const tip = page.locator('.tip', { hasText: 'Về trang chủ' });
  await expect(tip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  // and on hover
  await help.hover();
  await expect(page.locator('.tip', { hasText: 'Hướng dẫn' })).toBeVisible();
  // the sound button names the action and the choice survives a reload
  await page.getByRole('button', { name: 'Tắt âm thanh' }).click();
  await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Bật âm thanh' })).toBeVisible();
  await expectNoSeriousAxe(page);
});
