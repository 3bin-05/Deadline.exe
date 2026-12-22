import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 3 Task Journal opens via Tab and HUD pill, and 1-Day Demo switches cleanly', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await startNewGameFromMenu(page);
  await expect(page.getByTestId('hud-next-deadline')).toBeVisible();

  await page.keyboard.press('Tab');
  const journal = page.getByRole('dialog', { name: 'Task Journal' });
  await expect(journal).toBeVisible();
  await expect(journal.getByText('Software Group Project')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(journal).toBeHidden();

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New 1-Day Demo Run' }).click();
  await expect(page.getByTestId('hud-next-deadline')).toContainText('Lab Assignment #4');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('dialog', { name: 'Task Journal' })).toContainText(
    'Group Project Sprint'
  );

  expect(errors).toEqual([]);
});
