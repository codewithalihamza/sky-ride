import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const directory = 'docs/screenshots/rendering/after';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const metrics = {};
const cases = [
  ['cloud', 0, 'auto'],
  ['neon', 1, 'high'],
  ['river', 2, 'high'],
  ['river-low', 2, 'low'],
];

try {
  for (const [label, environment, quality] of cases) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (event) => {
      if (event.type() === 'error') errors.push(event.text());
    });
    await page.addInitScript(() => {
      localStorage.setItem(
        'CapacitorStorage.sky-ride-profile-v1',
        JSON.stringify({ coins: 1000, unlockedEnvironments: [0, 1, 2] }),
      );
    });
    await page.goto('http://127.0.0.1:4173/?perf=1');
    const overlay = page.locator('.performance-overlay');
    const capture = async (name) => {
      await overlay.evaluate((element) => {
        element.style.visibility = 'hidden';
      });
      await page.screenshot({ path: `${directory}/${name}.png` });
      await overlay.evaluate((element) => {
        element.style.visibility = '';
      });
    };

    await page.getByRole('button', { name: /Settings/ }).click();
    await page
      .getByRole('combobox', { name: 'Graphics quality' })
      .selectOption(quality);
    await page.locator('#back').click();
    if (environment) {
      await page.getByRole('button', { name: /Cloud Kingdom/ }).click();
      await page.locator(`[data-choice="${environment}"]`).click();
      await page.locator('#equip-item').click();
      await page.locator('#back').click();
    } else {
      await page.getByRole('button', { name: /Riders/ }).click();
      await page.waitForTimeout(900);
      await capture('rider');
      await page.locator('#back').click();
    }

    await page.getByRole('button', { name: /START RIDE/ }).click();
    await page.waitForFunction(
      () =>
        Number.parseInt(
          document.querySelector('#distance')?.textContent ?? '',
          10,
        ) >= 22,
    );
    await capture(label);
    const samples = [];
    for (let sample = 0; sample < 8; sample++) {
      await page.waitForTimeout(515);
      samples.push(await overlay.textContent());
    }
    metrics[label] = { quality, samples, errors };
    await page.close();
  }
} finally {
  await browser.close();
}
await writeFile(`${directory}/metrics.json`, JSON.stringify(metrics, null, 2));
if (Object.values(metrics).some(({ errors }) => errors.length))
  process.exitCode = 1;
