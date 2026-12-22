import { expect, test } from '@playwright/test';

test('Phase 6 NPCs appear on Campus and dialogue interactions work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(200);

  // Commute to Campus (advances clock +20m, which triggers the 07:10 AM morning intro event)
  await canvas.click();
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(950);
  await page.keyboard.up('KeyS');
  await page.keyboard.press('KeyE');
  await expect(page.locator('main[data-scene="campus"]')).toBeVisible({ timeout: 5000 });

  // Resolve the morning intro event modal cleanly
  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  await expect(intro).toBeVisible({ timeout: 4000 });
  await intro.getByRole('button', { name: /Map out priorities first/ }).click();
  await expect(intro).toBeHidden();

  // Walk from Hostel spawn (5.5, 14.5) right to central walkway (12.5, 14.5) then north to Arjun (~12..15, 8..9)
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
