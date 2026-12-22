import { expect, test } from '@playwright/test';

test('Phase 0 smoke test: Phaser canvas mounts without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });

  await page.goto('/');
  const canvas = page.locator('#phaser-container canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });

  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect((box?.width ?? 0) > 100).toBe(true);
  expect((box?.height ?? 0) > 100).toBe(true);
  expect(errors).toEqual([]);
});
