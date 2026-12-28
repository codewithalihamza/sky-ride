import { test, expect } from '@playwright/test';

test('starts a ride, maps keyboard controls, gravity and pause', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /start ride/i })).toBeVisible();
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.locator('#minimap')).toBeVisible();
  await expect
    .poll(() =>
      page.locator('#minimap').evaluate((element) =>
        (element as HTMLCanvasElement)
          .getContext('2d')
          ?.getImageData(0, 0, 108, 120)
          .data.some((value) => value > 0),
      ),
    )
    .toBe(true);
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
  await page.getByRole('button', { name: /Settings/ }).click();
  await page
    .getByRole('combobox', { name: 'Control mode' })
    .selectOption('buttons');
  await page.locator('#back').click();
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.getByRole('button', { name: 'Move left' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Move right' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Jump' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Duck' })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Switch gravity' }),
  ).toBeDisabled();
  await expect(page.locator('#side')).toContainText('SKY SURFACE');
  await context.close();
});

test('supports swipe controls without console errors or portrait overflow', async ({
  page,
}) => {
  const errors: string[] = [];
  const externalRequests: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:'))
      externalRequests.push(request.url());
  });
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 360, height: 800 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.getByRole('button', { name: /start ride/i }).click();
    await expect(
      page.getByRole('button', { name: 'Pause game' }),
    ).toBeInViewport();
    await expect(
      page.getByRole('button', { name: 'Switch gravity' }),
    ).toBeHidden();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(
      overflow,
      `${viewport.width}x${viewport.height} horizontal overflow`,
    ).toBe(false);
    const world = page.locator('#world');
    const box = await world.boundingBox();
    if (!box) throw new Error('Game world has no layout box');
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.7);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.7, {
      steps: 4,
    });
    await page.mouse.up();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
    await page.getByRole('button', { name: /continue ride/i }).click();
  }
  expect(externalRequests).toEqual([]);
  expect(errors).toEqual([]);
});
