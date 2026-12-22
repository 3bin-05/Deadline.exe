import { expect, test } from '@playwright/test';

test('Phase 7 Main Menu, Controls, Credits, and Settings Accessibility controls work', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  const menu = page.getByRole('region', { name: 'Main Menu' });
  await expect(menu).toBeVisible({ timeout: 15000 });
  await expect(menu.getByRole('img', { name: 'DEADLINE.EXE' })).toBeVisible();

  await menu.getByRole('button', { name: 'Controls' }).click();
  await expect(menu.getByText(/How to Survive the Week/)).toBeVisible();
  await menu.getByRole('button', { name: 'Back' }).click();

  await menu.getByRole('button', { name: 'Credits' }).click();
  await expect(menu.getByRole('heading', { name: 'Credits & Attribution' })).toBeVisible();
  await menu.getByRole('button', { name: 'Back' }).click();

  await menu.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await settings.getByRole('button', { name: 'high' }).click();
  await settings.getByLabel('High-Contrast HUD').check();
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(settings).toBeHidden();

  expect(errors).toEqual([]);
});
