import { expect, test } from '@playwright/test';
import { startNewGameFromMenu } from './helpers';

test('Phase 10 mobile touch controls and 1-Day Demo campaign completion + restart work', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  // Mobile landscape viewport check + touch controls
  await page.setViewportSize({ width: 844, height: 390 });
  await startNewGameFromMenu(page, '1-Day Demo');

  const touchToggle = page.getByRole('button', { name: /Touch:/ });
  if ((await touchToggle.textContent())?.includes('OFF')) {
    await touchToggle.click();
  }
  await expect(page.getByLabel('Mobile touch controls')).toBeVisible();

  // Open Phone via touch button and close
  await page.getByLabel('Mobile touch controls').getByLabel('Open phone').click();
  await expect(page.getByRole('dialog', { name: 'Smartphone' })).toBeVisible();
  await page.getByLabel('Close phone').click();

  // Complete a desk study session, then fast-forward via Sleep (8h) + Study to verify EndGame flow
  const canvas = page.locator('#phaser-container canvas');
  await canvas.click();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1050);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyA');

  // Sleep twice (8h + 8h = 16h from 07:00 -> 23:00, passing 22:00 Day 1 Demo finale!)
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(750);
  await page.keyboard.up('KeyA');

  // Trigger Bed or Desk interaction; if not Bed, step to Bed at (2.5, 3.5)
  const prompt = page.getByTestId('interact-prompt');
  await expect(prompt).toBeVisible({ timeout: 5000 });
  const text = (await prompt.textContent()) ?? '';
  if (!text.includes('Bed')) {
    await page.keyboard.down('KeyA');
    await page.waitForTimeout(650);
    await page.keyboard.up('KeyA');
  }
  await expect(prompt).toContainText('Bed', { timeout: 5000 });

  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('KeyE');
    const bedModal = page.getByRole('dialog', { name: /Bed/ });
    await expect(bedModal).toBeVisible({ timeout: 3000 });
    await bedModal.getByRole('button', { name: 'Start' }).nth(1).click(); // Full Night's Sleep (8h)
  }

  // Day 1 Demo finale at 22:00 should conclude campaign cleanly
  const endModal = page.getByRole('dialog', { name: 'Campaign Complete' });
  await expect(endModal).toBeVisible({ timeout: 5000 });
  await expect(endModal.getByText(/Campaign Ending Unlocked/)).toBeVisible();

  // Play Again resets cleanly
  await endModal.getByRole('button', { name: 'Play Again' }).click();
  await expect(endModal).toBeHidden();
  await expect(page.getByTestId('hud-day')).toHaveText(/DAY 1/);

  expect(errors).toEqual([]);
});
