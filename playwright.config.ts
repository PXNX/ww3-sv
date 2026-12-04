import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './e2e',
	timeout: 30_000,
	use: {
		baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3021',
		headless: true
	},
	webServer: process.env.PLAYWRIGHT_BASE_URL
		? undefined
		: {
				command: 'bun run dev -- --port 3021',
				url: 'http://localhost:3021',
				reuseExistingServer: true,
				timeout: 120_000
			}
});
