import { expect, test } from '@playwright/test';

// Build order step 7 (section 8): semantic structure, image dimensions, and reduced
// motion (section 5.3), checked on every route against the production build. Color
// contrast is covered by the axe suite (step 8) and Lighthouse.

const routes = [
	'/',
	'/projects',
	'/projects/how-this-site-is-tested',
	'/about',
	'/contact',
	'/this-route-does-not-exist',
];

for (const route of routes) {
	test.describe(`structure of ${route}`, () => {
		test('has one banner, one main, one contentinfo, and a labeled primary nav', async ({ page }) => {
			await page.goto(route);
			await expect(page.getByRole('banner')).toHaveCount(1);
			await expect(page.getByRole('main')).toHaveCount(1);
			await expect(page.getByRole('contentinfo')).toHaveCount(1);
			await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
			await expect(page.locator('html')).toHaveAttribute('lang', 'en');
		});

		test('starts headings at h1 and never skips a level going down', async ({ page }) => {
			await page.goto(route);
			const levels = await page
				.locator('main :is(h1, h2, h3, h4, h5, h6)')
				.evaluateAll((headings) => headings.map((h) => Number(h.tagName[1])));
			expect(levels[0]).toBe(1);
			for (let i = 1; i < levels.length; i++) {
				expect(levels[i] - levels[i - 1], `heading levels ${levels.join(' → ')}`).toBeLessThanOrEqual(1);
			}
		});

		test('gives every image alt text and explicit dimensions', async ({ page }) => {
			await page.goto(route);
			const images = await page.locator('img').evaluateAll((imgs) =>
				imgs.map((img) => ({
					src: img.getAttribute('src'),
					alt: img.getAttribute('alt'),
					width: img.getAttribute('width'),
					height: img.getAttribute('height'),
				})),
			);
			for (const image of images) {
				expect(image.alt, `alt on ${image.src}`).not.toBeNull();
				expect(image.width, `width on ${image.src}`).toMatch(/^\d+$/);
				expect(image.height, `height on ${image.src}`).toMatch(/^\d+$/);
			}
		});
	});
}

test.describe('with reduced motion requested', () => {
	test.use({ reducedMotion: 'reduce' });

	test('the skip link appears without animating', async ({ page }) => {
		await page.goto('/');
		await page.keyboard.press('Tab');
		const skipLink = page.getByRole('link', { name: 'Skip to content' });
		await expect(skipLink).toBeFocused();
		const durationMs = await skipLink.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration) * 1000);
		expect(durationMs).toBeLessThan(1);
	});
});

test('declares support for both light and dark color schemes', async ({ page }) => {
	await page.goto('/');
	const colorScheme = await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
	expect(colorScheme).toBe('light dark');
});
