import { notFoundRoute, pageRoutes } from './data/routes';
import { expect, test } from './fixtures';

// Section 6: an axe scan (via @axe-core/playwright) of every route, in light and dark
// modes, failing on serious or critical violations. Minor/moderate violations are
// reported as annotations, and the full results are attached to each test.

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`axe in ${colorScheme} mode`, { tag: '@a11y' }, () => {
		test.use({ colorScheme });

		for (const route of [...pageRoutes, notFoundRoute]) {
			test(`${route} has no serious or critical violations`, async ({ sitePage, accessibility }, testInfo) => {
				await sitePage.goto(route);

				const report = await accessibility.scan();

				for (const line of report.advisory) {
					testInfo.annotations.push({ type: 'axe (minor/moderate)', description: line });
				}
				expect(report.blocking).toEqual([]);
			});
		}
	});
}
