import { notFoundRoute, staticRoutes } from './data/routes';
import { expect, test } from './fixtures';

// Section 6 (optional): screenshot snapshots of key pages, updated only intentionally.
// Runs only in the Linux `visual` project (playwright.config.ts), whose baselines CI
// owns: refresh them with the "Visual baselines" workflow, never from macOS. Case
// studies are left out: their content changes often, and structure.spec.ts checks
// their images.

const viewports = {
	desktop: { width: 1280, height: 800 },
	phone: { width: 390, height: 844 },
} as const;

const routes = [...staticRoutes, notFoundRoute];

function snapshotName(route: string): string {
	if (route === '/') return 'home';
	if (route === notFoundRoute) return 'not-found';
	return route.slice(1).replaceAll('/', '-');
}

for (const colorScheme of ['light', 'dark'] as const) {
	for (const [size, viewport] of Object.entries(viewports)) {
		test.describe(`${colorScheme}, ${size}`, { tag: '@visual' }, () => {
			test.use({ colorScheme, viewport });

			for (const route of routes) {
				test(`${route} matches its screenshot`, async ({ sitePage, page }) => {
					await sitePage.goto(route);
					await expect(page).toHaveScreenshot(`${snapshotName(route)}-${colorScheme}-${size}.png`, {
						fullPage: true,
						mask: [sitePage.footer.copyright],
					});
				});
			}
		});
	}
}
