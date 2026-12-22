import { expect, test } from '@playwright/test';

test('Phase 1 movement & interaction prototype works in BedroomScene', async ({ page }) => {
  const errors: string[] = [];
  const failedRequests: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('requestfailed', (req) => failedRequests.push(req.url()));

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 10000 });

  // Focus page/canvas and walk toward the Laptop desk (up and slightly left)
  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(850);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(300);
  await page.keyboard.up('KeyA');

  // Expect contextual interact prompt to appear
  await expect(page.getByText('Laptop')).toBeVisible({ timeout: 5000 });

  // Press E to interact
  await page.keyboard.press('KeyE');
  await expect(page.getByText(/Laptop: Project coding/)).toBeVisible({ timeout: 3000 });

  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
