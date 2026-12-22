import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 1 movement & interaction prototype works in BedroomScene', async ({ page }) => {
  const errors: string[] = [];
  const failedRequests: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('requestfailed', (req) => failedRequests.push(req.url()));

  await startNewGameFromMenu(page);
  const canvas = page.locator('#phaser-container canvas');

  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1050);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(320);
  await page.keyboard.up('KeyA');

  await expect(page.getByTestId('interact-prompt')).toContainText('Laptop', { timeout: 5000 });

  await page.keyboard.press('KeyE');
  await expect(page.getByText('Laptop — Group Project & Digital Work')).toBeVisible({
    timeout: 3000,
  });

  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
