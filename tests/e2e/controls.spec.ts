import { expect, test } from '@playwright/test';

test('control modes apply immediately, persist, and teach only the selected gestures', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Settings/ }).click();
  const mode = page.getByRole('combobox', { name: 'Control mode' });
  await expect(mode).toHaveValue('swipe');
  await expect(page.getByRole('slider', { name: 'Button size' })).toHaveCount(
    0,
  );
  await page
    .getByRole('combobox', { name: 'Swipe sensitivity' })
    .selectOption('high');
  await mode.selectOption('buttons');
  await expect(
    page.getByRole('combobox', { name: 'Swipe sensitivity' }),
  ).toHaveCount(0);
  await page.getByRole('slider', { name: 'Button opacity' }).fill('0.5');
  await page.getByRole('slider', { name: 'Button size' }).fill('64');
  await page.getByRole('combobox', { name: 'Frame rate' }).selectOption('30');
  await page.reload();
  await page.getByRole('button', { name: /Settings/ }).click();
  await expect(mode).toHaveValue('buttons');
  await expect(page.getByRole('slider', { name: 'Button size' })).toHaveValue(
    '64',
  );
  await expect(
    page.getByRole('slider', { name: 'Button opacity' }),
  ).toHaveValue('0.5');
  await expect(page.getByRole('combobox', { name: 'Frame rate' })).toHaveValue(
    '30',
  );
  await page.getByRole('button', { name: 'Open interactive tutorial' }).click();
  const stage = page.locator('.tutorial-stage');
  const swipe = async (dx: number, dy: number) => {
    const b = (await stage.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, {
      steps: 5,
    });
    await page.mouse.up();
    await page.waitForTimeout(750);
  };
  await swipe(-90, 0);
  await expect(
    page.getByRole('heading', { name: 'Move left into the next lane' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Settings/ }).click();
  await page.getByRole('button', { name: 'Reset controls to default' }).click();
  await expect(mode).toHaveValue('swipe');
  await expect(page.getByRole('combobox', { name: 'Frame rate' })).toHaveValue(
    '30',
  );
  await page.getByRole('button', { name: 'Open interactive tutorial' }).click();
  await swipe(-90, 0);
  await expect(
    page.getByRole('heading', { name: 'Move right into the next lane' }),
  ).toBeVisible();
  await swipe(90, 0);
  await swipe(0, -90);
  await swipe(0, 90);
  await stage.dblclick({ delay: 80 });
  await expect(
    page.getByRole('heading', { name: 'Ready to ride!' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /start ride/i }).click();
  await expect(page.locator('.touch-actions')).toBeHidden();
  await page.locator('#pause').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await mode.selectOption('buttons');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /continue ride/i }).click();
  for (const label of [
    'Move left',
    'Move right',
    'Jump',
    'Duck',
    'Switch gravity',
  ])
    await expect(
      page.getByRole('button', { name: label, exact: true }),
    ).toBeInViewport();
  await page.locator('#pause').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('slider', { name: 'Button size' }).fill('72');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /continue ride/i }).click();
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const label of [
      'Move left',
      'Move right',
      'Jump',
      'Duck',
      'Switch gravity',
    ])
      await expect(
        page.getByRole('button', { name: label, exact: true }),
      ).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: 'docs/screenshots/overhaul/after/buttons.png',
  });
});

test('shared input rejects canceled gestures, duplicate swipes, and button-mode double taps', async ({
  page,
}) => {
  await page.goto('/');
  const actions = await page.evaluate(async () => {
    const modulePath = '/src/input/gestures.ts';
    const { bindInput } = await import(modulePath);
    const element = document.createElement('div');
    document.body.append(element);
    element.setPointerCapture = () => undefined;
    const received: string[] = [];
    let mode = 'swipe';
    let active = true;
    const dispose = bindInput(
      element,
      (action: string) => received.push(action),
      () => ({
        controlMode: mode,
        swipeSensitivity: 'medium',
        enabled: active,
        keyboard: false,
      }),
    );
    const pointer = (type: string, x: number, y: number) =>
      element.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          button: 0,
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    pointer('pointerdown', 100, 100);
    pointer('pointermove', 110, 100);
    pointer('pointerup', 110, 100);
    pointer('pointerdown', 100, 100);
    pointer('pointercancel', 100, 100);
    pointer('pointerdown', 100, 100);
    pointer('pointermove', 20, 100);
    pointer('pointermove', 0, 100);
    pointer('pointerup', 0, 100);
    for (let i = 0; i < 2; i++) {
      pointer('pointerdown', 100, 100);
      pointer('pointerup', 100, 100);
    }
    mode = 'buttons';
    pointer('pointerdown', 100, 100);
    pointer('pointermove', 200, 100);
    pointer('pointerup', 200, 100);
    for (let i = 0; i < 2; i++) {
      pointer('pointerdown', 100, 100);
      pointer('pointerup', 100, 100);
    }
    mode = 'swipe';
    active = false;
    pointer('pointerdown', 100, 100);
    pointer('pointermove', 200, 100);
    pointer('pointerup', 200, 100);
    dispose();
    element.remove();
    return received;
  });
  expect(actions).toEqual(['left', 'gravity']);
});
