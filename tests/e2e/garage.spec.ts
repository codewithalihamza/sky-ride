import { test, expect } from '@playwright/test';
test('offline garage unlocks hoverboard once and equips it', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem(
      'CapacitorStorage.sky-ride-save-v2',
      JSON.stringify({
        schemaVersion: 2,
        coins: 40,
        unlockedHoverboards: [0],
        selectedHoverboard: 0,
      }),
    );
  });
  await page.goto('/');
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Garage/ }).click();
  await page.getByRole('button', { name: /Sunset Flash/ }).click();
  const preview = JSON.parse(
    (await page.evaluate(() =>
      localStorage.getItem('CapacitorStorage.sky-ride-save-v2'),
    ))!,
  );
  expect(preview.coins).toBe(40);
  expect(preview.unlockedHoverboards).not.toContain(1);
  await page.getByRole('button', { name: 'UNLOCK FOR 30 COINS' }).click();
  const first = JSON.parse(
    (await page.evaluate(() =>
      localStorage.getItem('CapacitorStorage.sky-ride-save-v2'),
    ))!,
  );
  expect(first.coins).toBe(10);
  expect(first.unlockedHoverboards).toContain(1);
  await expect(page.locator('.panel')).toContainText('Sunset Flash');
  const equipped = JSON.parse(
    (await page.evaluate(() =>
      localStorage.getItem('CapacitorStorage.sky-ride-save-v2'),
    ))!,
  );
  expect(equipped.coins).toBe(10);
  expect(equipped.unlockedHoverboards).toContain(1);
  expect(equipped.selectedHoverboard).toBe(1);
});
