import { expect, test } from '@playwright/test';

test('Phase 5 Smartphone alerts, Focus Mode, and Team delegation work cleanly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });

  // Open Smartphone with F
  await page.keyboard.press('KeyF');
  const phone = page.getByRole('dialog', { name: 'Smartphone' });
  await expect(phone).toBeVisible();
  await expect(phone.getByText(/Prof. Nair/)).toBeVisible();

  // Switch to Focus tab and toggle Focus Mode ON
  await phone.getByRole('button', { name: 'Focus' }).click();
  await phone.getByRole('button', { name: 'Enable Focus Mode' }).click();
  await expect(phone.getByText('FOCUS ON')).toBeVisible();

  // Switch to Team tab and delegate a module to Arjun (+15m clock jump)
  await phone.getByRole('button', { name: 'Team' }).click();
  await phone.getByRole('button', { name: /Delegate Project Module/ }).click();
  await expect(phone).toBeHidden();
  await expect(page.getByText(/Coordinated with Arjun/)).toBeVisible();

  expect(errors).toEqual([]);
});
