import { expect, test } from '@playwright/test';

// Trivial check that the Playwright runner and dev webServer work end to end,
// per build order step 2 (section 8), before any feature code is written.
test('home page responds', async ({ page }) => {
	const response = await page.goto('/');
	expect(response?.status()).toBe(200);
});
