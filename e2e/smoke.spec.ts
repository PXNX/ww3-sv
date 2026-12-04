import { expect, test } from '@playwright/test';

test('home page loads', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('body')).toBeVisible();
});

test('flamingo route loads', async ({ page }) => {
	await page.goto('/play/flamingo');
	await expect(page.locator('canvas')).toBeVisible();
});
