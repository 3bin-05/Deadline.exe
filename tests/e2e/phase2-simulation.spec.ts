import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 2 HUD, activity execution, clock jump, and pause work cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await startNewGameFromMenu(page);
  const canvas = page.locator('#phaser-container canvas');
  await expect(page.getByTestId('hud-day')).toHaveText(/DAY 1/);
  await expect(page.getByTestId('hud-money')).toHaveText(/500/);

  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1050);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(320);
  await page.keyboard.up('KeyA');

  await page.keyboard.press('KeyE');
  const modal = page.getByRole('dialog', { name: /Laptop/ });
  await expect(modal).toBeVisible({ timeout: 3000 });

  // Run Code Group Project (+90 mins -> 08:30 AM)
  await modal.getByRole('button', { name: 'Start' }).first().click();
  await expect(modal).toBeHidden();

  // Dismiss morning brief event triggered during the 90m time skip
  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  if (await intro.isVisible().catch(() => false)) {
    await intro.getByRole('button', { name: /Check deadlines on the move/ }).click();
    await expect(intro).toBeHidden();
  }

  await expect(page.getByTestId('hud-time')).toHaveText(/08:3\d AM/);

  // Test Pause via Escape
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Pause Menu' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('dialog', { name: 'Pause Menu' })).toBeHidden();

  expect(errors).toEqual([]);
});
