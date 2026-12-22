import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 1 movement & diegetic Book/Laptop activity interfaces work in BedroomScene', async ({
  page,
}) => {
  const errors: string[] = [];
  const failedRequests: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('requestfailed', (req) => failedRequests.push(req.url()));

  await startNewGameFromMenu(page);
  const canvas = page.locator('#phaser-container canvas');

  // Walk to Laptop -> verify laptop interface theme
  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1050);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(320);
  await page.keyboard.up('KeyA');

  await expect(page.getByTestId('interact-prompt')).toContainText('Laptop', { timeout: 5000 });
  await page.keyboard.press('KeyE');
  const laptopModal = page.getByRole('dialog', { name: 'Laptop — Group Project & Digital Work' });
  await expect(laptopModal).toBeVisible({ timeout: 3000 });
  await expect(laptopModal).toHaveAttribute('data-modal-theme', 'laptop');
  await page.keyboard.press('Escape');
  await expect(laptopModal).toBeHidden();

  // Walk left to Study Desk -> verify book interface theme
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(550);
  await page.keyboard.up('KeyA');
  await expect(page.getByTestId('interact-prompt')).toContainText('Study Desk', { timeout: 5000 });
  await page.keyboard.press('KeyE');
  const bookModal = page.getByRole('dialog', { name: 'Study Desk — Academics' });
  await expect(bookModal).toBeVisible({ timeout: 3000 });
  await expect(bookModal).toHaveAttribute('data-modal-theme', 'book');

  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
