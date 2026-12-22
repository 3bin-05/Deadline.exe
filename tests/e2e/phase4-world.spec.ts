import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 4 player commutes from Bedroom to Campus and returns cleanly', async ({ page }) => {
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
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(950);
  await page.keyboard.up('KeyS');

  await expect(page.getByTestId('interact-prompt')).toContainText('Front Door', { timeout: 5000 });
  await page.keyboard.press('KeyE');

  await expect(page.locator('main[data-scene="campus"]')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('hud-time')).toHaveText(/07:2\d AM/);

  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  if (await intro.isVisible().catch(() => false)) {
    await intro.getByRole('button', { name: /Check deadlines on the move/ }).click();
    await expect(intro).toBeHidden();
  }

  await page.keyboard.down('KeyA');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyA');
  await expect(page.getByTestId('interact-prompt')).toContainText('Hostel Gate / Bus Stop', {
    timeout: 5000,
  });

  await page.keyboard.press('KeyE');
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 5000 });

  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
