import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 6 NPCs appear on Campus and dialogue interactions work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await startNewGameFromMenu(page);
  const canvas = page.locator('#phaser-container canvas');

  await canvas.click();
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(950);
  await page.keyboard.up('KeyS');
  await page.keyboard.press('KeyE');
  await expect(page.locator('main[data-scene="campus"]')).toBeVisible({ timeout: 5000 });

  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  await expect(intro).toBeVisible({ timeout: 4000 });
  await intro.getByRole('button', { name: /Map out priorities first/ }).click();
  await expect(intro).toBeHidden();

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(1750);
  await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1450);
  await page.keyboard.up('KeyW');

  const prompt = page.getByTestId('interact-prompt');
  const foundImmediately = await prompt
    .filter({ hasText: 'Arjun' })
    .isVisible()
    .catch(() => false);
  if (!foundImmediately) {
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(600);
    await page.keyboard.up('KeyD');
  }

  await expect(prompt).toContainText('Arjun', { timeout: 5000 });
  await page.keyboard.press('KeyE');

  const dlg = page.getByRole('dialog', { name: 'Dialogue with Arjun' });
  await expect(dlg).toBeVisible({ timeout: 3000 });
  await dlg.getByRole('button', { name: /Pair-debug/ }).click();
  await expect(dlg.getByRole('button', { name: 'Continue' })).toBeVisible();
  await dlg.getByRole('button', { name: 'Continue' }).click();
  await expect(dlg).toBeHidden();

  expect(errors).toEqual([]);
});
