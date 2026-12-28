import { expect, test } from '@playwright/test';

test('renders the cinematic Cloud Kingdom on phone and desktop', async ({
  browser,
}) => {
  for (const viewport of [
    { width: 390, height: 844, name: 'mobile' },
    { width: 1440, height: 900, name: 'desktop' },
  ]) {
    const page = await browser.newPage({ viewport });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/?preview=1');
    await expect(page.locator('#world canvas')).toBeVisible();
    await page.waitForTimeout(1600);
    await page.screenshot({
      path: test.info().outputPath(`${viewport.name}-preview.png`),
    });
    expect(errors).toEqual([]);
    await page.close();
  }
});

test('previews and equips all eight distinct worlds', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem(
      'CapacitorStorage.sky-ride-profile-v1',
      JSON.stringify({
        coins: 1000,
        unlockedEnvironments: [0, 1, 2, 3, 4, 5, 6, 7],
      }),
    );
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Cloud Kingdom/ }).click();
  await expect(
    page.getByRole('heading', { name: 'CHOOSE YOUR WORLD' }),
  ).toBeVisible();
  await expect(page.getByText('FLIGHT ROUTES')).toBeVisible();
  for (const name of [
    'Cloud Kingdom',
    'Neon City',
    'River Valley',
    'Snow Mountains',
    'Sky Forest',
    'Modern City',
    'Desert Safari',
    'Jungle Adventure',
  ]) {
    await page.getByRole('button', { name: new RegExp(name) }).click();
    await expect(
      page.getByRole('button', { name: new RegExp(name) }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#world canvas')).toHaveCount(1);
    if (name !== 'Cloud Kingdom') {
      await page.getByRole('button', { name: 'EQUIP SELECTED' }).click();
      await expect(page.locator('#equip-item')).toHaveText('EQUIPPED');
    }
  }
  await page.getByRole('button', { name: '‹ Back' }).click();
  await page.getByRole('button', { name: /START RIDE/ }).click();
  await expect(page.locator('#distance')).toHaveText(/^[1-9]\d m$/);
  await page.screenshot({
    path: test.info().outputPath('jungle-adventure.png'),
  });
  expect(errors).toEqual([]);
});
