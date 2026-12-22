import { expect, test } from '@playwright/test';

test('Phase 2 HUD, activity execution, clock jump, and pause work cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('hud-day')).toHaveText(/DAY 1/);
  await expect(page.getByTestId('hud-money')).toHaveText(/500/);

  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(850);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(300);
  await page.keyboard.up('KeyA');

  await page.keyboard.press('KeyE');
  const modal = page.getByRole('dialog', { name: /Laptop/ });
  await expect(modal).toBeVisible({ timeout: 3000 });

  // Run Code Group Project (+90 mins -> 08:30 AM)
  await modal.getByRole('button', { name: 'Start' }).first().click();
  await expect(modal).toBeHidden();
  await expect(page.getByTestId('hud-time')).toHaveText(/08:3\d AM/);

  // Test Pause via Escape
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Pause Menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('dialog', { name: 'Pause Menu' })).toBeHidden();

  expect(errors).toEqual([]);
});
