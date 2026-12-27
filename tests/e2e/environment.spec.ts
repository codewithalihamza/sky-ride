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
    await expect(page.locator('canvas')).toBeVisible();
    await page.waitForTimeout(1600);
    await page.screenshot({
      path: `docs/screenshots/${viewport.name}-preview.png`,
    });
    expect(errors).toEqual([]);
    await page.close();
  }
});
