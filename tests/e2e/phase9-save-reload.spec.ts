import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 9 Save Game and Continue after full browser reload restores exact state', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await startNewGameFromMenu(page);
  const canvas = page.locator('#phaser-container canvas');

  // Walk to Laptop and run Code Group Project (+90m -> 08:30 AM)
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
  await modal.getByRole('button', { name: 'Start' }).first().click();

  // Dismiss morning intro if triggered
  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  if (await intro.isVisible().catch(() => false)) {
    await intro.getByRole('button', { name: /Check deadlines on the move/ }).click();
    await expect(intro).toBeHidden();
  }

  // Pause & Save Game
  await page.keyboard.press('Escape');
  const pauseMenu = page.getByRole('dialog', { name: 'Pause Menu' });
  await expect(pauseMenu).toBeVisible();
  await pauseMenu.getByRole('button', { name: 'Save Game' }).click();
  await expect(pauseMenu).toBeHidden();

  // Reload page completely and Continue Saved Run from Main Menu
  await page.reload();
  const menu = page.getByRole('region', { name: 'Main Menu' });
  await expect(menu).toBeVisible({ timeout: 15000 });
  const continueBtn = menu.getByRole('button', { name: 'Continue Saved Run' });
  await expect(continueBtn).toBeVisible();
  await continueBtn.click();

  await expect(menu).toBeHidden();
  await expect(page.getByTestId('hud-time')).toHaveText(/08:3\d AM/);

  expect(errors).toEqual([]);
});
