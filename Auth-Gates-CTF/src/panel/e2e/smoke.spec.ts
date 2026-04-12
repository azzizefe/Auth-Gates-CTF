import { test, expect } from '@playwright/test';

test('dashboard loads and shows title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Auth-Gates/);
  await expect(page.locator('h1')).toContainText(/Security Analyzer/i);
});

test('navigation to plugin intelligence works', async ({ page }) => {
  await page.goto('/');
  await page.click('button:has-text("Plugin Intelligence")');
  await expect(page.locator('h2')).toContainText(/Plugin Registry/i);
});
