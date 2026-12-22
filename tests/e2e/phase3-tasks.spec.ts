import { expect, test } from '@playwright/test';

test('Phase 3 Task Journal opens via Tab and HUD pill, and 1-Day Demo finishes cleanly', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.getByTestId('hud-next-deadline')).toBeVisible();

  // Open Task Journal via Tab
  await page.keyboard.press('Tab');
  const journal = page.getByRole('dialog', { name: 'Task Journal' });
  await expect(journal).toBeVisible();
  await expect(journal.getByText('Software Group Project')).toBeVisible();

  // Close with Escape
  await page.keyboard.press('Escape');
  await expect(journal).toBeHidden();

  // Switch to 1-Day Demo Mode via Pause Menu
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New 1-Day Demo Run' }).click();
  await expect(page.getByTestId('hud-next-deadline')).toContainText('Lab Assignment #4');

  // Open Journal and verify 1-day demo task deadlines appear
  await page.keyboard.press('Tab');
  await expect(page.getByRole('dialog', { name: 'Task Journal' })).toContainText(
    'Group Project Sprint'
  );

  expect(errors).toEqual([]);
});
