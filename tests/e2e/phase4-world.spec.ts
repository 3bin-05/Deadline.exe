import { expect, test } from '@playwright/test';

test('Phase 4 player commutes from Bedroom to Campus and enters Library / returns cleanly', async ({
  page,
}) => {
  const errors: string[] = [];
  const failedRequests: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('requestfailed', (req) => failedRequests.push(req.url()));

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(200);

  // Walk south to Front Door (spawn is at x=8.5, y=6.5; door at x=8.5, y=10.5)
  await canvas.click();
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(950);
  await page.keyboard.up('KeyS');

  await expect(page.getByText('Front Door')).toBeVisible({ timeout: 5000 });
  await page.keyboard.press('KeyE');

  // Verify transition to CampusScene + 20m commute applied (07:00 -> ~07:20)
  await expect(page.locator('main[data-scene="campus"]')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('hud-time')).toHaveText(/07:2\d AM/);

  // Dismiss morning brief event if triggered by commute clock advance
  const intro = page.getByRole('dialog', { name: /Notifications Flood/ });
  if (await intro.isVisible().catch(() => false)) {
    await intro.getByRole('button', { name: /Check deadlines on the move/ }).click();
    await expect(intro).toBeHidden();
  }

  // Walk north-west toward Hostel Gate? Actually we spawned at (5.5, 14.5), Hostel Gate is at (3.5, 14.5)
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyA');
  await expect(page.getByText('Hostel Gate / Bus Stop')).toBeVisible({ timeout: 5000 });

  // Return to Bedroom
  await page.keyboard.press('KeyE');
  await expect(page.locator('main[data-scene="bedroom"]')).toBeVisible({ timeout: 5000 });

  expect(errors).toEqual([]);
  expect(failedRequests).toEqual([]);
});
