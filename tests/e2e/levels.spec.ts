import { expect, test } from '@playwright/test';

test('endless launches safely and level mode saves first clear and daily gift', async ({
  page,
}, info) => {
  test.setTimeout(100_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: /START RIDE/ }).click();
  await expect(page.locator('#distance')).toHaveText(/^[2-9]\d m$/, {
    timeout: 12_000,
  });
  await page.screenshot({ path: info.outputPath('endless.png') });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.getByRole('button', { name: 'Level mode' }).click();
  await expect(
    page.getByRole('button', { name: 'Locked', exact: true }),
  ).toHaveCount(4);
  await page.getByRole('button', { name: 'Start level' }).click();
  await expect(page.locator('#level-mission')).toContainText(
    'Checkpoint saved',
    { timeout: 15_000 },
  );
  await page.screenshot({ path: info.outputPath('level-checkpoint.png') });
  await expect(
    page.getByRole('heading', { name: 'LEVEL COMPLETE' }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Bonus mission complete')).toBeVisible();
  await page.screenshot({
    path: info.outputPath('level-complete.png'),
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Next level' }).click();
  await expect(page.locator('#level-mission')).toContainText(
    'Checkpoint saved',
    { timeout: 18_000 },
  );
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: 'RIDE ENDED' })).toBeVisible({
    timeout: 10_000,
  });
  await page.getByRole('button', { name: 'Retry from checkpoint' }).click();
  await expect(page.locator('#level-mission')).toContainText(
    /Neon Circuit .* 9[6-9]\/192 m/,
  );
  await expect(
    page.getByRole('heading', { name: 'LEVEL COMPLETE' }),
  ).toBeVisible({ timeout: 18_000 });
  await page.reload();
  await page.getByRole('button', { name: 'Level mode' }).click();
  await expect(page.getByRole('button', { name: 'Replay' })).toHaveCount(2);
  await expect(
    page.getByRole('button', { name: 'Locked', exact: true }),
  ).toHaveCount(2);
  await page.locator('#back').click();
  await page.getByRole('button', { name: /Daily challenges/ }).click();
  await page.getByRole('button', { name: 'Claim daily gift' }).click();
  await expect(
    page.getByRole('button', { name: 'Claim daily gift' }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});
