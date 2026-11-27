import { notFoundRoute, pageRoutes } from './data/routes';
import { expect, test } from './fixtures';
import { crawlSite } from './support/crawl';

// Section 6 link checks. Internal links block the build; external links run on a
// schedule and never block (external sites are flaky): `npm run test:links:external`.

test.describe('internal links', { tag: '@links' }, () => {
	test('every internal link, #fragment, and asset resolves, starting from the home page', async ({
		sitePage,
		siteFiles,
		baseURL,
	}) => {
		const origin = new URL(baseURL!).origin;

		// The 404 page isn't linked from anywhere, so it's a second starting point.
		const { broken } = await crawlSite(sitePage, siteFiles, origin, ['/', notFoundRoute]);

		expect(broken).toEqual([]);
	});

	test('every page is reachable by following links from the home page (no orphans)', async ({
		sitePage,
		siteFiles,
		baseURL,
	}) => {
		const { pages } = await crawlSite(sitePage, siteFiles, new URL(baseURL!).origin, ['/']);

		expect(pageRoutes.filter((route) => !pages.has(route))).toEqual([]);
	});
});

test.describe('external links', { tag: ['@links', '@external'] }, () => {
	test('every external link responds', async ({ sitePage, siteFiles, baseURL }, testInfo) => {
		test.setTimeout(120_000);
		const { external } = await crawlSite(sitePage, siteFiles, new URL(baseURL!).origin, ['/', notFoundRoute]);

		const failures: string[] = [];
		for (const [url, linkedFrom] of external) {
			const { verdict, detail } = await siteFiles.checkExternal(url);
			const line = `${url} (${detail}) linked from ${[...linkedFrom].join(', ')}`;
			testInfo.annotations.push({ type: `external link: ${verdict}`, description: line });
			if (verdict === 'broken') failures.push(line);
		}

		expect(failures).toEqual([]);
	});
});
