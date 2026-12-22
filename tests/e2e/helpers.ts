import { expect, type Page } from '@playwright/test';

export async function startNewGameFromMenu(
  page: Page,
  mode: '3-Day Story' | '1-Day Demo' = '3-Day Story'
) {
  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  const menu = page.getByRole('region', { name: 'Main Menu' });
  await expect(menu).toBeVisible({ timeout: 10000 });
  if (mode === '1-Day Demo') {
    await menu.getByRole('button', { name: '1-Day Demo' }).click();
  }
  await menu.getByRole('button', { name: 'New Game' }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(200);
}
