import { test, expect } from '@playwright/test';
test('all menu screens, previews, settings persistence and tutorial', async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('#splash img[alt="Sky Ride"]'))
        document.documentElement.dataset.logoSeen = 'true';
      if (document.querySelector('#splash'))
        document.documentElement.dataset.splashSeen = 'true';
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute(
    'data-splash-seen',
    'true',
  );
  await expect(page.locator('html')).toHaveAttribute('data-logo-seen', 'true');
  await expect(page.locator('#splash')).toHaveCount(0);
  await expect(page.locator('.menu-app-logo')).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator('.menu-app-logo')
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBe(1254);
  await page.screenshot({ path: 'docs/screenshots/interface-home.png' });
  await page.screenshot({ path: 'docs/screenshots/logo-home.png' });
  for (const [button, heading] of [
    ['Garage', 'HOVERBOARD GARAGE'],
    ['Riders', 'CHOOSE YOUR RIDER'],
    ['Cloud Kingdom', 'CHOOSE YOUR WORLD'],
    ['Daily challenges', 'DAILY FLIGHTS'],
    ['Achievements', 'ACHIEVEMENTS'],
    ['Statistics', 'FLIGHT LOG'],
  ] as const) {
    await page.getByRole('button', { name: new RegExp(button) }).click();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.locator('#world canvas')).toHaveCount(1);
    if (button === 'Garage') {
      await page.getByRole('button', { name: 'Rotate right' }).click();
      await page.getByRole('button', { name: /Sunset Flash/ }).click();
      await expect(
        page.getByRole('button', { name: /UNLOCK FOR 30 COINS/ }),
      ).toBeDisabled();
    }
    if (button === 'Riders') {
      await expect(page.locator('.choices [data-choice]')).toHaveCount(13);
      await page.locator('[data-choice="12"]').click();
      await expect(page.getByText(/air-show announcer/)).toBeVisible();
      await page.locator('[data-choice="1"]').click();
      await expect(page.locator('[data-choice="1"]')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await page.screenshot({ path: 'docs/screenshots/interface-garage.png' });
    }
    if (button === 'Cloud Kingdom')
      await page.getByRole('button', { name: /Snow Mountains/ }).click();
    await page.getByRole('button', { name: /Back/ }).click();
  }
  await page.getByRole('button', { name: /Settings/ }).click();
  await page
    .getByRole('combobox', { name: 'Graphics quality' })
    .selectOption('low');
  await expect(
    page.getByRole('combobox', { name: 'Graphics quality' }),
  ).toHaveValue('low');
  await page.getByRole('switch', { name: /Sound effects/ }).click();
  await expect(
    page.getByRole('switch', { name: /Sound effects/ }),
  ).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await expect(page.locator('#splash')).toHaveCount(0);
  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(
    page.getByRole('combobox', { name: 'Graphics quality' }),
  ).toHaveValue('low');
  await expect(
    page.getByRole('switch', { name: /Sound effects/ }),
  ).toHaveAttribute('aria-checked', 'false');
  await page.getByRole('button', { name: 'Open interactive tutorial' }).click();
  for (const action of [
    'Move left',
    'Move right',
    'Jump',
    'Duck',
    'Switch gravity',
  ]) {
    await page.getByRole('button', { name: new RegExp(action) }).click();
    await page.waitForTimeout(750);
  }
  await expect(
    page.getByRole('heading', { name: 'Ready to ride!' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /start ride/i }).click();
  await page.getByRole('button', { name: 'Pause game' }).click();
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
  const pausedScore = await page.locator('#score').textContent();
  await page.waitForTimeout(250);
  await expect(page.locator('#score')).toHaveText(pausedScore!);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
  await page.getByRole('button', { name: /continue ride/i }).click();
  await expect(page.locator('#score')).toBeVisible();
  await page.getByRole('button', { name: 'Pause game' }).click();
  await page.getByRole('button', { name: 'End ride', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'SKY LEGEND' })).toBeVisible();
  await page.screenshot({ path: 'docs/screenshots/interface-results.png' });
  await page.getByRole('button', { name: 'RIDE AGAIN', exact: true }).click();
  await page.getByRole('button', { name: 'Pause game' }).click();
  await page.getByRole('button', { name: 'Restart ride', exact: true }).click();
  await expect(page.locator('#score')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('button', { name: /start ride/i })).toBeVisible();
  await page.getByRole('button', { name: /Achievements/ }).click();
  await expect(
    page.getByRole('heading', { name: 'ACHIEVEMENTS' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'LOCKED', exact: true }).first(),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});
test('compact portrait keeps navigation reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: /Tutorial/ }).click();
  await expect(
    page.getByRole('button', { name: /Move left/ }),
  ).toBeInViewport();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(
    page.getByRole('button', { name: 'Pause game' }),
  ).toBeInViewport();
  await expect(
    page.getByRole('button', { name: 'Switch gravity' }),
  ).toBeHidden();
});

test('garage unlocks persist and previewing does not spend coins', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('CapacitorStorage.sky-ride-progress-v1'))
      localStorage.setItem(
        'CapacitorStorage.sky-ride-progress-v1',
        JSON.stringify({ best: 0, coins: 40, board: 0, unlocked: [0] }),
      );
  });
  await page.goto('/');
  await page.getByRole('button', { name: /Garage/ }).click();
  await page.getByRole('button', { name: /Sunset Flash/ }).click();
  await expect(page.getByText(/Coin balance: 40/)).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'UNLOCK FOR 30 COINS' }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'UNLOCK FOR 30 COINS' }).click();
  await expect(page.locator('#equip-item')).toHaveText('EQUIPPED');
  await expect(page.getByText(/Coin balance: 10/)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /Garage/ }).click();
  await expect(
    page.getByRole('button', { name: /Sunset Flash/ }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#equip-item')).toBeDisabled();
  await expect(page.getByText(/Coin balance: 10/)).toBeVisible();
});

test('backgrounding pauses the run and requires explicit resume', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /start ride/i }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
  const score = await page.locator('#score').textContent();
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#score')).toHaveText(score!);
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
  await page.getByRole('button', { name: /continue ride/i }).click();
  await expect(page.locator('#score')).toBeVisible();
});
