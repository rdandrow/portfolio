import { expect, test } from '@playwright/test';

import { caseStudies, notFoundRoute, pageRoutes } from './routes';

// Build order step 7 (section 8): semantic structure, image dimensions, and reduced
// motion (section 5.3), checked on every route against the production build. Color
// contrast is covered by the axe suite (step 8) and Lighthouse.

const routes = [...pageRoutes, notFoundRoute];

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

// Keeps the image checks above from passing vacuously: at least one page must render a
// cover through Astro's <Image> pipeline. TODO(user): when the placeholder case study is
// removed, give a real case study a cover (or delete this test deliberately).
test('at least one case study has a cover, so the image checks exercise a real image', () => {
	expect(caseStudies.some((study) => study.hasCover)).toBe(true);
});

for (const study of caseStudies.filter((s) => s.hasCover)) {
	test(`${study.route} renders its cover as an optimized, described image`, async ({ page }) => {
		await page.goto(study.route);
		const cover = page.locator('main article img').first();
		await expect(cover).toBeVisible();
		await expect(cover).toHaveAttribute('alt', /\S/);
		await expect(cover).toHaveAttribute('srcset', /\.webp \d+w/);
		// Never stretched past the source image's own width (the `width` attribute), which
		// would blur small screenshots.
		const { intrinsic, rendered } = await cover.evaluate((img: HTMLImageElement) => ({
			intrinsic: Number(img.getAttribute('width')),
			rendered: img.getBoundingClientRect().width,
		}));
		expect(rendered).toBeLessThanOrEqual(intrinsic);
	});
}
