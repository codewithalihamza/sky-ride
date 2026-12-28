import { test, expect } from '@playwright/test';
test('boost, two impacts and a paid recovery in endless', async ({ page }) => {
  test.setTimeout(70000);
  await page.addInitScript(() =>
    localStorage.setItem(
      'CapacitorStorage.sky-ride-profile-v1',
      JSON.stringify({ crystals: 2 }),
    ),
  );
  await page.goto('/');
  await page.locator('#start').click();
  const hearts = page.locator('#hearts');
  await expect(hearts).toHaveAttribute('data-hp', '2');
  await page.locator('#boost').click();
  await expect(page.locator('#boost')).toBeDisabled();
  await expect(page.locator('#boost small')).toHaveText(/s/);
  await page.keyboard.press('ArrowRight');
  await expect(hearts).toHaveAttribute('data-hp', '1', { timeout: 26000 });
  await expect(hearts).toHaveClass(/protected/);
  await expect(page.locator('#revive')).toBeEnabled({ timeout: 12000 });
  await page.screenshot({ path: test.info().outputPath('continue.png') });
  const score = await page.locator('.final-score').innerText();
  const coins = await page.locator('#coins').textContent();
  const distance = await page.locator('#distance').textContent();
  await page.locator('#revive').click();
  await expect(hearts).toHaveAttribute('data-hp', '1');
  await expect(hearts).toHaveClass(/protected/);
  expect(
    Number((await page.locator('#score').innerText()).replace(/,/g, '')),
  ).toBeGreaterThanOrEqual(Number(score.replace(/,/g, '')));
  expect(await page.locator('#coins').textContent()).toBe(coins);
  await expect(page.locator('#distance')).not.toHaveText(distance!);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('CapacitorStorage.sky-ride-save-v2')!)
          .crystals,
    ),
  ).toBe(1);
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('heading', { name: 'RIDE ENDED' })).toBeVisible({
    timeout: 20000,
  });
  await expect(page.locator('#revive')).toHaveCount(0);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('CapacitorStorage.sky-ride-save-v2')!),
  );
  expect(saved.gamesPlayed).toBe(1);
  expect(saved.crystals).toBe(1);
});
