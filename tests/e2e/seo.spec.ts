import { site, socialLinks } from '../../src/lib/site';
import { allRoutes, canonicalFor, caseStudies, pageRoutes, pageTitles } from './data/routes';
import { expect, test } from './fixtures';
import { HomePage } from './pages';

// Build order step 6 (section 8), done when "the built output contains correct meta tags
// and a sitemap". Runs against `astro preview` of the production build.

for (const route of pageRoutes) {
	test.describe(`meta tags on ${route}`, () => {
		test('has its title, a description, and a canonical URL, and is indexable', async ({ sitePage, page }) => {
			await sitePage.goto(route);

			await expect(page).toHaveTitle(pageTitles[route]);
			await expect(sitePage.seo.description).toHaveAttribute('content', /\S/);
			await expect(sitePage.seo.canonical).toHaveAttribute('href', canonicalFor(route));
			await expect(sitePage.seo.robots).toHaveCount(0);
		});

		test('has Open Graph and Twitter card tags with an absolute image URL', async ({ sitePage }) => {
			await sitePage.goto(route);
			const { seo } = sitePage;

			await expect(seo.og('title')).toHaveAttribute('content', pageTitles[route]);
			await expect(seo.og('description')).toHaveAttribute('content', /\S/);
			await expect(seo.og('type')).toHaveAttribute('content', /^(website|article)$/);
			await expect(seo.og('url')).toHaveAttribute('content', canonicalFor(route));
			await expect(seo.og('image')).toHaveAttribute('content', new RegExp(`^${site.url}/`));
			await expect(seo.og('image:alt')).toHaveAttribute('content', /\S/);
			await expect(seo.twitterCard).toHaveAttribute('content', 'summary_large_image');
		});
	});
}

test('every page has a unique title and description', async ({ sitePage, page }) => {
	const titles = new Set<string>();
	const descriptions = new Set<string>();

	for (const route of pageRoutes) {
		await sitePage.goto(route);
		titles.add(await page.title());
		descriptions.add(await sitePage.seo.descriptionText());
	}

	expect(titles.size).toBe(pageRoutes.length);
	expect(descriptions.size).toBe(pageRoutes.length);
});

test('the 404 page is noindex and has no canonical URL', async ({ notFoundPage }) => {
	await notFoundPage.open();

	await expect(notFoundPage.seo.robots).toHaveAttribute('content', 'noindex');
	await expect(notFoundPage.seo.canonical).toHaveCount(0);
});

test('the default Open Graph image is served as a 1200x630 PNG', async ({ homePage, siteFiles }) => {
	await homePage.open();

	await expect(homePage.seo.og('image:width')).toHaveAttribute('content', '1200');
	await expect(homePage.seo.og('image:height')).toHaveAttribute('content', '630');
	const image = await siteFiles.get(await homePage.seo.ogImagePath());
	expect(image.status()).toBe(200);
	expect(image.headers()['content-type']).toContain('image/png');
});

for (const study of caseStudies.filter((s) => s.coverAlt)) {
	test(`${study.route} shares its cover as the Open Graph image`, async ({ caseStudyPage, siteFiles }) => {
		await caseStudyPage.open(study.route);

		await expect(caseStudyPage.seo.og('image')).not.toHaveAttribute('content', /\/og-default\.png$/);
		await expect(caseStudyPage.seo.og('image:width')).toHaveAttribute('content', /^\d+$/);
		await expect(caseStudyPage.seo.og('image:alt')).toHaveAttribute('content', study.coverAlt!);
		const image = await siteFiles.get(await caseStudyPage.seo.ogImagePath());
		expect(image.status()).toBe(200);
		expect(image.headers()['content-type']).toContain('image/jpeg');
	});
}

test('the sitemap lists every indexable route and not the 404 page', async ({ siteFiles }) => {
	const urls = await siteFiles.sitemapUrls();

	expect(urls.toSorted()).toEqual(pageRoutes.map(canonicalFor).toSorted());
});

test('robots.txt allows crawling and points to the sitemap', async ({ siteFiles }) => {
	const response = await siteFiles.get('/robots.txt');

	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('text/plain');
	expect(await response.text()).toContain(`Sitemap: ${site.url}/sitemap-index.xml`);
});

test('the favicon set is served', async ({ sitePage, siteFiles }) => {
	await sitePage.goto(HomePage.path);

	const icons = [
		{ link: sitePage.seo.svgIcon, href: '/favicon.svg' },
		{ link: sitePage.seo.appleTouchIcon, href: '/apple-touch-icon.png' },
	];
	for (const { link, href } of icons) {
		await expect(link).toHaveAttribute('href', href);
		expect((await siteFiles.get(href)).status(), href).toBe(200);
	}
	expect((await siteFiles.get('/favicon.ico')).status()).toBe(200);
});

// Section 5.4 (optional): JSON-LD `Person` markup on the home page, built from site.ts.
test('the home page describes its owner as a schema.org Person', async ({ homePage }) => {
	await homePage.open();

	await expect(homePage.seo.jsonLd).toHaveCount(1);
	await expect
		.poll(() => homePage.seo.jsonLdData())
		.toEqual({
			'@context': 'https://schema.org',
			'@type': 'Person',
			name: site.name,
			jobTitle: site.role,
			url: canonicalFor('/'),
			sameAs: socialLinks.map((link) => link.href),
		});
});

for (const route of allRoutes.filter((r) => r !== '/')) {
	test(`${route} has no JSON-LD (Person markup is home-only)`, async ({ sitePage }) => {
		await sitePage.goto(route);
		await expect(sitePage.seo.jsonLd).toHaveCount(0);
	});
}
