import { allRoutes } from './data/routes';
import { expect, test } from './fixtures';
import { focusIndicatorProblems } from './support/focus';

// Section 6 keyboard and focus checks, on every route: the skip link works, tab order is
// logical, and focus is always visible (in light and dark mode, since the focus color
// changes with the accent). Tab order is observed from the browser rather than
// predicted, so scroll containers, media, and iframes are handled however each engine
// handles them. The Tab key itself is per-engine: see `SitePage.pressTab()`.

test.describe('keyboard navigation', { tag: ['@a11y', '@keyboard'] }, () => {
	for (const route of allRoutes) {
		test(`${route}: the skip link is the first Tab stop and moves focus to the main content`, async ({
			sitePage,
			page,
		}) => {
			await sitePage.goto(route);

			await sitePage.pressTab();
			await expect(sitePage.skipLink).toBeFocused();
			await expect(sitePage.skipLink).toBeInViewport();

			await sitePage.activateFocused();
			await expect(page).toHaveURL(/#main-content$/);
			await expect(sitePage.main).toBeFocused();

			// The next Tab continues from the main content, skipping the header navigation.
			await sitePage.pressTab();
			await expect(sitePage.focusedInMain).toHaveCount(1);
		});

		test(`${route}: Tab moves forward through the page, reaches every control once, and leaves`, async ({
			sitePage,
		}) => {
			await sitePage.goto(route);
			// DOM order is the logical order here: no positive tabindex, no CSS reordering.
			expect(await sitePage.positiveTabindexCount()).toBe(0);
			const required = await sitePage.expectedTabStops();

			const { stops, leftPage } = await sitePage.tabThroughPage();

			const order = stops.map((stop) => stop.domIndex);
			const path = stops.map((stop) => stop.id).join(' → ');
			expect(order, `Tab order: ${path}`).toEqual(order.toSorted((a, b) => a - b));
			expect(new Set(order).size, `each stop once: ${path}`).toBe(order.length);
			const visited = new Set(order);
			expect(required.filter((stop) => !visited.has(stop.domIndex)).map((stop) => stop.id)).toEqual([]);
			expect(leftPage, 'focus leaves the page (no keyboard trap)').toBe(true);
		});
	}
});

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`visible focus in ${colorScheme} mode`, { tag: ['@a11y', '@keyboard'] }, () => {
		test.use({ colorScheme });

		for (const route of allRoutes) {
			test(`${route}: every Tab stop visibly changes, with ≥ 3:1 outline contrast`, async ({ sitePage }) => {
				await sitePage.goto(route);

				const { stops } = await sitePage.tabThroughPage();

				expect(stops.length, 'the page has Tab stops to check').toBeGreaterThan(0);
				expect(stops.flatMap(focusIndicatorProblems)).toEqual([]);
			});
		}
	});
}
