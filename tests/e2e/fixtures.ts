import { test as base } from '@playwright/test';

import {
	AboutPage,
	CaseStudyPage,
	ContactPage,
	HomePage,
	NotFoundPage,
	ProjectsPage,
	SitePage,
} from './pages';
import { AccessibilityScanner } from './support/AccessibilityScanner';
import { SiteFiles } from './support/SiteFiles';

// Every spec imports `test` and `expect` from here, never from '@playwright/test', so
// page objects arrive as fixtures: `test('...', async ({ homePage }) => { ... })`.
// Fixtures are lazy: a test only constructs the page objects it asks for.

interface Fixtures {
	sitePage: SitePage;
	homePage: HomePage;
	projectsPage: ProjectsPage;
	caseStudyPage: CaseStudyPage;
	aboutPage: AboutPage;
	contactPage: ContactPage;
	notFoundPage: NotFoundPage;
	siteFiles: SiteFiles;
	accessibility: AccessibilityScanner;
}

export const test = base.extend<Fixtures>({
	sitePage: async ({ page }, use) => use(new SitePage(page)),
	homePage: async ({ page }, use) => use(new HomePage(page)),
	projectsPage: async ({ page }, use) => use(new ProjectsPage(page)),
	caseStudyPage: async ({ page }, use) => use(new CaseStudyPage(page)),
	aboutPage: async ({ page }, use) => use(new AboutPage(page)),
	contactPage: async ({ page }, use) => use(new ContactPage(page)),
	notFoundPage: async ({ page }, use) => use(new NotFoundPage(page)),
	siteFiles: async ({ request }, use) => use(new SiteFiles(request)),
	accessibility: async ({ page }, use, testInfo) => use(new AccessibilityScanner(page, testInfo)),
});

export { expect } from '@playwright/test';
