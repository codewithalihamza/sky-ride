import { test, expect } from '@playwright/test';
test('boots into an offline menu and starts a ride', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /start ride/i })).toBeVisible();
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.locator('#score')).toBeVisible();
  await expect(page.locator('#side')).toContainText('SKY SIDE');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#side')).toContainText('GRAVITY FLIPPED');
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: /continue ride/i }),
  ).toBeVisible();
});
