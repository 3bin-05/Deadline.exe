import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 5 Keypad Phone alerts, backlight, Focus Mode, and Team delegation work cleanly', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await startNewGameFromMenu(page);

  await page.keyboard.press('KeyF');
  const phone = page.getByRole('dialog', { name: 'Smartphone' });
  await expect(phone).toBeVisible();
  await expect(phone.getByText('DEADLINE 3310')).toBeVisible();
  await expect(phone.getByText(/Prof. Nair/)).toBeVisible();

  // Test physical keypad '*' backlight toggle
  await phone.getByRole('button', { name: /\* LGHT/ }).click();
  await expect(phone.getByText('KEY:*')).toBeVisible();

  // Switch to Focus tab via keypad '4' button
  await phone.getByRole('button', { name: /4 FOCS/ }).click();
  await phone.getByRole('button', { name: 'Enable Focus Mode' }).click();
  await expect(phone.getByText('FOCUS ON')).toBeVisible();

  // Switch to Team tab via green Call button and delegate a module
  await phone.getByLabel('Call teammate').click();
  await phone.getByRole('button', { name: /Delegate Project Module/ }).click();
  await expect(phone).toBeHidden();
  await expect(page.getByText(/Coordinated with Arjun/)).toBeVisible();

  expect(errors).toEqual([]);
});
