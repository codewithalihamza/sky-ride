import { test, expect } from '@playwright/test';

test('starts a ride, maps keyboard controls, gravity and pause', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /start ride/i })).toBeVisible();
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.locator('#score')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('KeyG');
  await expect(page.locator('#side')).toContainText('SKY SURFACE');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: /continue ride/i }),
  ).toBeVisible();
});

test('touch action buttons are available during mobile play', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.getByRole('button', { name: 'Jump' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duck' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Switch gravity' }),
  ).toBeDisabled();
  await expect(page.locator('#side')).toContainText('SKY SURFACE');
  await context.close();
});
