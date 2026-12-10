import { allRoutes, caseStudies } from './data/routes';
import { expect, test } from './fixtures';
import { HomePage } from './pages';

// Build order step 7 (section 8): semantic structure, image dimensions, and reduced
// motion (section 5.3), on every route against the production build. Color contrast is
// covered by the axe suite (step 8) and Lighthouse.

for (const route of allRoutes) {
	test.describe(`structure of ${route}`, { tag: '@a11y' }, () => {
		test('has one banner, main, and contentinfo, a labeled primary nav, and a lang', async ({ sitePage }) => {
			await sitePage.goto(route);

			await expect(sitePage.header.banner).toHaveCount(1);
			await expect(sitePage.main).toHaveCount(1);
			await expect(sitePage.footer.contentinfo).toHaveCount(1);
			await expect(sitePage.header.primaryNav).toHaveCount(1);
			await expect(sitePage.html).toHaveAttribute('lang', 'en');
		});

		test('starts headings at h1 and never skips a level going down', async ({ sitePage }) => {
			await sitePage.goto(route);

			const levels = await sitePage.headingLevels();

			expect(levels[0]).toBe(1);
			for (let i = 1; i < levels.length; i++) {
				expect(levels[i] - levels[i - 1], `heading levels ${levels.join(' → ')}`).toBeLessThanOrEqual(1);
			}
		});

		test('gives every image alt text and explicit dimensions', async ({ sitePage }) => {
			await sitePage.goto(route);

			// Static page: the full set of images is present once navigation resolves.
			for (const image of await sitePage.allImages().all()) {
				await expect(image).toHaveAttribute('alt');
				await expect(image).toHaveAttribute('width', /^\d+$/);
				await expect(image).toHaveAttribute('height', /^\d+$/);
			}
		});
	});
}

test.describe('with reduced motion requested', { tag: '@a11y' }, () => {
	test.use({ reducedMotion: 'reduce' });

	test('the skip link appears without animating', async ({ sitePage }) => {
		await sitePage.goto(HomePage.path);

		await sitePage.pressTab();

		await expect(sitePage.skipLink).toBeFocused();
		// Effectively instant: compare numerically rather than one serialization ("1e-05s").
		await expect.poll(() => sitePage.skipLinkTransitionSeconds()).toBeLessThan(0.001);
	});
});

// Keeps the image checks above from passing vacuously: at least one page must render a
// cover through Astro's <Image> pipeline (today the QA Evidence Toolkit study's screenshot).
test('at least one case study has a cover, so the image checks exercise a real image', () => {
	expect(caseStudies.some((study) => study.coverAlt)).toBe(true);
});

for (const study of caseStudies.filter((s) => s.coverAlt)) {
	test(`${study.route} renders its cover as an optimized, described image`, async ({ caseStudyPage }) => {
		await caseStudyPage.open(study.route);
		const cover = caseStudyPage.cover(study.coverAlt!);

		await expect(cover).toBeVisible();
		await expect(cover).toHaveAttribute('srcset', /\.webp \d+w/);
		await expect(cover).toHaveAttribute('width', /^\d+$/);
		// Never stretched past the source image's own width (its `width` attribute), which
		// would blur small screenshots. Polled, since layout can settle after visibility.
		const intrinsicWidth = Number(await cover.getAttribute('width'));
		await expect
			.poll(async () => (await cover.boundingBox())?.width ?? Number.POSITIVE_INFINITY)
			.toBeLessThanOrEqual(intrinsicWidth);
		// Nor past the file the browser picked, which a wrong `sizes` makes too small.
		expect(await caseStudyPage.imageUpscaling(cover)).toBeLessThanOrEqual(0);
	});
}
