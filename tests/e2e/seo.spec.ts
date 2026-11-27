import { expect, test } from '@playwright/test';

import { site } from '../../src/lib/site';
import { caseStudies, notFoundRoute, pageRoutes } from './routes';

// Build order step 6 (section 8), done when "the built output contains correct meta tags
// and a sitemap". These run against `astro preview` of the production build.

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Exact titles for fixed pages; case study titles come from frontmatter, so check the
// site-name suffix (the unique-titles test below catches duplicates).
const staticTitles: Record<string, string> = {
	'/': `${site.name} — ${site.role}`,
	'/projects': `Projects — ${site.name}`,
	'/about': `About — ${site.name}`,
	'/contact': `Contact — ${site.name}`,
};
const routes = pageRoutes.map((path) => ({
	path,
	title: staticTitles[path] ?? new RegExp(`^.+ — ${escape(site.name)}$`),
}));

const absolute = (path: string) => new URL(path, site.url).href.replace(/(?<=.)\/$/, '');

for (const route of routes) {
	test.describe(`meta tags on ${route.path}`, () => {
		test('has the expected title, a description, and a canonical URL', async ({ page }) => {
			await page.goto(route.path);
			await expect(page).toHaveTitle(route.title);
			await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
			await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
				'href',
				route.path === '/' ? `${site.url}/` : absolute(route.path),
			);
			await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
		});

		test('has Open Graph and Twitter card tags with an absolute image URL', async ({ page }) => {
			await page.goto(route.path);
			const og = (property: string) => page.locator(`meta[property="og:${property}"]`);
			await expect(og('title')).toHaveAttribute('content', route.title);
			await expect(og('description')).toHaveAttribute('content', /\S/);
			await expect(og('type')).toHaveAttribute('content', /^(website|article)$/);
			await expect(og('url')).toHaveAttribute('content', await page.locator('link[rel="canonical"]').getAttribute('href') ?? '');
			await expect(og('image')).toHaveAttribute('content', new RegExp(`^${site.url}/`));
			await expect(og('image:alt')).toHaveAttribute('content', /\S/);
			await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
		});
	});
}

test('every page has a unique title and description', async ({ page }) => {
	const titles = new Set<string>();
	const descriptions = new Set<string>();
	for (const route of routes) {
		await page.goto(route.path);
		titles.add(await page.title());
		descriptions.add((await page.locator('meta[name="description"]').getAttribute('content')) ?? '');
	}
	expect(titles.size).toBe(routes.length);
	expect(descriptions.size).toBe(routes.length);
});

test('the 404 page is noindex and has no canonical URL', async ({ page }) => {
	await page.goto(notFoundRoute);
	await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
	await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test('the Open Graph image is served as a 1200x630 PNG', async ({ page, request }) => {
	await page.goto('/');
	const imageUrl = new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!);
	const response = await request.get(imageUrl.pathname);
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('image/png');
	await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
	await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
});

for (const study of caseStudies.filter((s) => s.hasCover)) {
	test(`${study.route} shares its cover as the Open Graph image`, async ({ page, request }) => {
		await page.goto(study.route);
		const og = (property: string) => page.locator(`meta[property="og:${property}"]`);
		const imageUrl = new URL((await og('image').getAttribute('content'))!);
		expect(imageUrl.pathname).not.toBe('/og-default.png');
		const response = await request.get(imageUrl.pathname);
		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('image/jpeg');
		await expect(og('image:width')).toHaveAttribute('content', /^\d+$/);
		await expect(og('image:alt')).toHaveAttribute(
			'content',
			(await page.locator('main article img').first().getAttribute('alt'))!,
		);
	});
}

test('the sitemap lists every indexable route and not the 404 page', async ({ request }) => {
	const index = await request.get('/sitemap-index.xml');
	expect(index.status()).toBe(200);
	const sitemapUrl = new URL((await index.text()).match(/<loc>([^<]+)<\/loc>/)![1]);

	const sitemap = await (await request.get(sitemapUrl.pathname)).text();
	const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
	for (const route of routes) {
		expect(locs).toContain(route.path === '/' ? `${site.url}/` : absolute(route.path));
	}
	expect(locs.some((loc) => loc.includes('404'))).toBe(false);
});

test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
	const response = await request.get('/robots.txt');
	expect(response.status()).toBe(200);
	expect(response.headers()['content-type']).toContain('text/plain');
	expect(await response.text()).toContain(`Sitemap: ${site.url}/sitemap-index.xml`);
});

test('the favicon set is served', async ({ page, request }) => {
	await page.goto('/');
	for (const selector of ['link[rel="icon"][type="image/svg+xml"]', 'link[rel="apple-touch-icon"]']) {
		const href = await page.locator(selector).getAttribute('href');
		expect(href, selector).toBeTruthy();
		expect((await request.get(href!)).status(), href!).toBe(200);
	}
	expect((await request.get('/favicon.ico')).status()).toBe(200);
});
