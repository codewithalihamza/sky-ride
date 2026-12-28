import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const stage = process.argv[2] || 'after';
await fs.mkdir(`docs/screenshots/overhaul/${stage}`, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('http://127.0.0.1:4173/?perf=1');
await page.waitForTimeout(2200);
const shot = async (name) =>
  page.screenshot({ path: `docs/screenshots/overhaul/${stage}/${name}.png` });
await shot('home');
for (const [label, name] of [
  ['Riders', 'rider'],
  ['Garage', 'board'],
  ['Cloud Kingdom', 'world'],
  ['Settings', 'settings'],
]) {
  await page.getByRole('button', { name: new RegExp(label) }).click();
  await page.waitForTimeout(500);
  await shot(name);
  await page.locator('#back').click();
}
await page.getByRole('button', { name: /start ride/i }).click();
await page.waitForTimeout(1600);
await shot('gameplay');
if (stage === 'after') {
  await page.locator('.performance-overlay').evaluate((el) => {
    el.style.visibility = 'hidden';
  });
  await shot('gameplay-clean');
  await page.locator('.performance-overlay').evaluate((el) => {
    el.style.visibility = '';
  });
}
const samples = [];
for (let i = 0; i < 12; i++) {
  if (await page.locator('#restart').isVisible())
    await page.locator('#restart').click();
  await page.waitForTimeout(500);
  samples.push(
    await page.evaluate(
      () => document.querySelector('.performance-overlay')?.textContent,
    ),
  );
}
await fs.writeFile(
  `docs/screenshots/overhaul/${stage}/performance.json`,
  JSON.stringify(samples, null, 2),
);
if (await page.locator('#pause').isVisible()) {
  await page.locator('#pause').click();
  await page.locator('#end').click();
}
await shot('results');
if (stage === 'after') {
  await page.locator('#home').click();
  await page.getByRole('button', { name: /Settings/ }).click();
  await page
    .getByRole('combobox', { name: 'Control mode' })
    .selectOption('buttons');
  await page.getByRole('combobox', { name: 'Frame rate' }).selectOption('30');
  await page
    .getByRole('combobox', { name: 'Control mode' })
    .scrollIntoViewIfNeeded();
  await shot('controls-settings');
  await page.locator('#back').click();
  await page.locator('#start').click();
  await page.waitForTimeout(1800);
  await shot('buttons');
  const frameCapSample = await page
    .locator('.performance-overlay')
    .textContent();
  await fs.writeFile(
    'docs/screenshots/overhaul/after/frame-rate-30.json',
    JSON.stringify({ frameCapSample }, null, 2),
  );
}
await browser.close();
