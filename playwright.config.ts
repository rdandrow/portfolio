import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	reporter: 'html',
	use: {
		baseURL: 'http://localhost:4321',
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
	],
	webServer: {
		// --ignore-lock keeps this foreground and one-off: Astro otherwise detects it's
		// being run by an agent and auto-backgrounds the dev server, which breaks
		// Playwright's webServer process lifecycle (see astro/dist/cli/dev/index.js).
		command: 'npm run dev -- --ignore-lock',
		url: 'http://localhost:4321',
		reuseExistingServer: !process.env.CI,
	},
});
