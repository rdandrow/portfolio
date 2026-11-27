import { notFoundRoute, pageRoutes } from './data/routes';
import { expect, test } from './fixtures';
import { focusIndicatorProblems } from './support/focus';

// Section 6 keyboard and focus checks, on every route: the skip link works, tab order is
// logical, and focus is always visible (in light and dark mode, since the focus color
// changes with the accent).

const routes = [...pageRoutes, notFoundRoute];

test.describe('keyboard navigation', { tag: ['@a11y', '@keyboard'] }, () => {
	for (const route of routes) {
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

		test(`${route}: Tab visits every focusable element once, in DOM order, without a trap`, async ({
			sitePage,
		}) => {
			await sitePage.goto(route);
			// DOM order is the logical order here: no positive tabindex, no CSS reordering.
			expect(await sitePage.positiveTabindexCount()).toBe(0);
			const expected = await sitePage.tabbableElements();

			const visited: string[] = [];
			for (let i = 0; i < expected.length; i++) {
				await sitePage.pressTab();
				visited.push((await sitePage.focusState())?.id ?? '(nothing focused)');
			}

			expect(visited).toEqual(expected);
			// One more Tab leaves the page instead of cycling inside it.
			await sitePage.pressTab();
			expect(await sitePage.focusState()).toBeNull();
		});
	}
});

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`visible focus in ${colorScheme} mode`, { tag: ['@a11y', '@keyboard'] }, () => {
		test.use({ colorScheme });

		for (const route of routes) {
			test(`${route}: every Tab stop shows a focus indicator with ≥ 3:1 contrast`, async ({ sitePage }) => {
				await sitePage.goto(route);
				const stops = (await sitePage.tabbableElements()).length;

				const problems: string[] = [];
				for (let i = 0; i < stops; i++) {
					await sitePage.pressTab();
					problems.push(...focusIndicatorProblems(await sitePage.focusState()));
				}

				expect(problems).toEqual([]);
			});
		}
	});
}
