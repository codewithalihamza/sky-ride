import { test, expect } from '@playwright/test';
test('versioned save migrates legacy data and reset is confirmed', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem(
      'CapacitorStorage.sky-ride-progress-v1',
      JSON.stringify({ best: 420, coins: 100, board: 1, unlocked: [0, 1] }),
    );
    localStorage.setItem(
      'CapacitorStorage.sky-ride-profile-v1',
      JSON.stringify({ crystals: 4, runs: 3, distance: 2500, sound: false }),
    );
  });
  await page.goto('/');
  await page.waitForTimeout(800);
  const saved = JSON.parse(
    (await page.evaluate(() =>
      localStorage.getItem('CapacitorStorage.sky-ride-save-v2'),
    ))!,
  );
  expect(saved.schemaVersion).toBe(2);
  expect(saved.coins).toBe(100);
  expect(saved.crystals).toBe(4);
  expect(saved.bestScore).toBe(420);
  expect(saved.unlockedHoverboards).toContain(1);
  await page
    .getByRole('button', { name: /Settings/ })
    .first()
    .click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /Reset progress/ }).click();
  await expect(page.locator('.panel')).toContainText('0');
});
