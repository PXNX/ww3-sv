import { expect, test } from '@playwright/test';

/** A sideways phone, the shape most of the games are played in */
const PHONE = { width: 667, height: 375 };

test.describe('sideways phone', () => {
	for (const path of ['/', '/settings', '/shop', '/changelog', '/telemetry']) {
		test(`${path} fits the width`, async ({ page }) => {
			await page.setViewportSize(PHONE);
			await page.goto(path);
			await expect(page.locator('main')).toBeVisible();
			// The page must never scroll sideways: a classic phone layout bug
			const overflow = await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth
			);
			expect(overflow, `${path} overflows sideways`).toBeLessThanOrEqual(0);
		});
	}
});

test('the home roster leads into a game', async ({ page }) => {
	await page.goto('/');
	const card = page.locator('a[href="/play/steelarena"]').first();
	await expect(card).toBeVisible();
	await card.click();
	await expect(page).toHaveURL(/\/play\/steelarena/);
	await expect(page.locator('canvas')).toBeVisible();
});

test('Steel Arena starts a battle and shows its console', async ({ page }) => {
	await page.goto('/play/steelarena');
	await page
		.getByRole('button', { name: /all vs all|blue vs red/i })
		.first()
		.click();
	await expect(page.locator('canvas')).toBeVisible();
	await expect(page.getByRole('progressbar', { name: /hull/i })).toBeVisible();
	await expect(page.getByRole('button', { name: /pause/i })).toBeVisible();
});

test('Pop the Bubble starts and hands you the joystick', async ({ page }) => {
	await page.goto('/play/popthebubble');
	await page.getByRole('button', { name: /float/i }).click();
	await expect(page.locator('canvas')).toBeVisible();
	await expect(page.getByRole('group', { name: /joystick/i })).toBeVisible();
});

test('a running game can be paused and left', async ({ page }) => {
	await page.goto('/play/popthebubble');
	await page.getByRole('button', { name: /float/i }).click();
	await page.getByRole('button', { name: /^pause$/i }).click();
	await expect(page.getByRole('button', { name: /resume/i }).first()).toBeVisible();
});
