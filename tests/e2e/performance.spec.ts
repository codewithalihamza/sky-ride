import { expect, test } from '@playwright/test';

test('quality presets, context recovery and a 45 second mobile render session', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem(
      'CapacitorStorage.sky-ride-profile-v1',
      JSON.stringify({ coins: 1000, unlockedEnvironments: [0, 1, 2, 3] }),
    );
  });
  await page.goto('/?perf=1');
  const overlay = page.locator('.performance-overlay');
  await expect(overlay).toContainText('draw calls');
  await page.getByRole('button', { name: /Settings/ }).click();
  const quality = page.getByRole('combobox', { name: 'Graphics quality' });
  await quality.selectOption('low');
  await expect(overlay).toContainText('DPR 1.00');
  await quality.selectOption('medium');
  await page.locator('#back').click();
  await page.getByRole('button', { name: /START RIDE/ }).click();

  await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!;
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
  });
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible();
  await expect(overlay).toContainText('WEBGL LOST');
  await page.evaluate(() => {
    document
      .querySelector('canvas')!
      .dispatchEvent(new Event('webglcontextrestored'));
  });
  await page.getByRole('button', { name: /CONTINUE RIDE/ }).click();
  await expect(overlay).toContainText('WEBGL OK');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Home', exact: true }).click();

  await page.getByRole('button', { name: /Cloud Kingdom/ }).click();
  await expect(page.locator('[data-choice="0"]')).toBeVisible();
  await page.waitForTimeout(900);
  const startText = (await overlay.textContent()) ?? '';
  const startGeometries = Number(startText.match(/(\d+) geometries/)?.[1]);
  for (let cycle = 0; cycle < 5; cycle++)
    for (const environment of [1, 2, 3, 4, 0])
      await page.locator(`[data-choice="${environment}"]`).click();
  await page.waitForTimeout(900);
  const endText = (await overlay.textContent()) ?? '';
  const endGeometries = Number(endText.match(/(\d+) geometries/)?.[1]);
  console.info(
    'Browser scene memory sample',
    JSON.stringify({ startGeometries, endGeometries, endText }),
  );
  expect(Number.isFinite(startGeometries)).toBe(true);
  expect(endGeometries).toBeLessThanOrEqual(startGeometries + 8);

  await page.locator('#back').click();
  await page.getByRole('button', { name: /START RIDE/ }).click();
  const deadline = Date.now() + 45_000;
  const samples: {
    fps: number;
    frameMs: number;
    geometries: number;
    heapMb?: number;
  }[] = [];
  while (Date.now() < deadline) {
    const rideAgain = page.getByRole('button', {
      name: 'RIDE AGAIN',
      exact: true,
    });
    if (await rideAgain.isVisible().catch(() => false)) await rideAgain.click();
    await page.waitForTimeout(900);
    samples.push(
      await page.evaluate(() => {
        const content = document.querySelector('.performance-overlay')?.textContent ?? '';
        const fps = Number(content.match(/(\d+) FPS/)?.[1] ?? 0);
        const frameMs = Number(content.match(/([\d.]+) ms/)?.[1] ?? 0);
        const geometries = Number(content.match(/(\d+) geometries/)?.[1] ?? 0);
        const heapMb = Number(content.match(/JS heap (\d+)/)?.[1]);
        return { fps, frameMs, geometries, ...(Number.isFinite(heapMb) ? { heapMb } : {}) };
      }),
    );
  }
  await expect(overlay).toContainText(/\d+ FPS/);
  await expect(overlay).toContainText(/\d+\.\d+ ms/);
  await expect(overlay).toContainText(/\d+ draw calls/);
  const validSamples = samples.filter((sample) => sample.fps > 0);
  expect(validSamples.length).toBeGreaterThan(10);
  const firstSample = validSamples[0]!;
  const lastSample = validSamples.at(-1)!;
  const diagnostics = {
    samples: validSamples.length,
    averageFps:
      validSamples.reduce((sum, sample) => sum + sample.fps, 0) /
      validSamples.length,
    minFps: Math.min(...validSamples.map((sample) => sample.fps)),
    maxFrameMs: Math.max(...validSamples.map((sample) => sample.frameMs)),
    geometryDrift: lastSample.geometries - firstSample.geometries,
    ...(firstSample.heapMb !== undefined && lastSample.heapMb !== undefined
      ? { heapDriftMb: lastSample.heapMb - firstSample.heapMb }
      : {}),
  };
  console.info('Extended browser performance diagnostics', JSON.stringify(diagnostics));
  await test.info().attach('browser-session-performance', {
    body: `World switch geometries: ${startGeometries} -> ${endGeometries}\n${JSON.stringify(diagnostics, null, 2)}\n${endText}`,
    contentType: 'text/plain',
  });
});
