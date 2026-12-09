import {
	allRoutes,
	caseStudies,
	expectedListingOrder,
	pageRoutes,
	pageTitles,
	testingCaseStudyRoute,
} from './data/routes';
import { expect, test } from './fixtures';
import { HomePage } from './pages';

// Smoke and page-behavior tests (section 6; build order step 4): every route returns 200
// with the expected title and exactly one h1, navigation works, unknown routes show the
// 404 page, and /resume.pdf is a PDF.

// Content placeholders (portfolio-conventions) must never ship in a page. Checks the whole
// document, so a placeholder in a meta description or an HTML comment counts. Not covered
// here: /resume.pdf and site.url, which stay placeholders until the owner supplies them
// (launch checklist, build order step 14).
const PLACEHOLDER = /TODO\(user\)|\[Your [^\]]+\]/;

test.describe('every page', () => {
	for (const route of allRoutes) {
		test(`${route} ships no unfilled content placeholder`, async ({ sitePage }) => {
			await sitePage.goto(route);

			expect(await sitePage.documentSource()).not.toMatch(PLACEHOLDER);
		});
	}

	for (const route of pageRoutes) {
		test(`${route} responds 200 with its title and exactly one h1`, async ({ sitePage, page }) => {
			const response = await sitePage.goto(route);

			expect(response?.status()).toBe(200);
			await expect(page).toHaveTitle(pageTitles[route]);
			await expect(sitePage.heading).toHaveCount(1);
		});
	}
});

// Section 6: "the mobile viewport has no horizontal overflow". 320px is the WCAG reflow width.
test.describe('at a 320px-wide mobile viewport', () => {
	test.use({ viewport: { width: 320, height: 640 } });

	for (const route of allRoutes) {
		test(`${route} has no horizontal overflow`, async ({ sitePage }) => {
			await sitePage.goto(route);

			await expect.poll(() => sitePage.horizontalOverflow()).toBe(0);
		});
	}
});

test.describe('home page', () => {
	test('hero links to GitHub, LinkedIn, the résumé, and email', async ({ homePage }) => {
		await homePage.open();

		for (const label of ['GitHub', 'LinkedIn', 'Résumé (PDF)', 'Email'] as const) {
			await expect(homePage.heroLink(label)).toBeVisible();
		}
		await expect(homePage.heroLink('Résumé (PDF)')).toHaveAttribute('href', '/resume.pdf');
		await expect(homePage.heroLink('Email')).toHaveAttribute('href', /^mailto:/);
	});

	test('says what I do in three focus areas, without repeating the project cards', async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.focusAreas).toHaveCount(3);
		await expect(homePage.projectCards).toHaveCount(0);
	});

	test('points to how this site is tested and to all projects', async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.testingCaseStudyLink).toHaveAttribute('href', testingCaseStudyRoute);
		await expect(homePage.allProjectsLink).toHaveAttribute('href', '/projects');
	});
});

test.describe('projects index', () => {
	test('lists every case study in listing order (pinned first, then newest first)', async ({ projectsPage }) => {
		await projectsPage.open();

		await expect(projectsPage.projectCards).toHaveCount(caseStudies.length);
		await expect(projectsPage.projectTitleLinks).toHaveText(expectedListingOrder.map((study) => study.title));
	});

	test('opens a case study from its card', async ({ projectsPage, caseStudyPage, page }) => {
		const [study] = caseStudies;
		await projectsPage.open();

		await projectsPage.openProject(study.title);

		await expect(page).toHaveURL(study.route);
		await expect(caseStudyPage.heading).toHaveText(study.title);
	});

	test('opens a case study from anywhere on its card, not just the title', async ({ projectsPage, page }) => {
		for (const study of caseStudies) {
			await projectsPage.open();

			await projectsPage.clickProjectCard(study.title);

			await expect(page).toHaveURL(study.route);
		}
	});

	test('case study links back to the index', async ({ caseStudyPage, page }) => {
		await caseStudyPage.open(caseStudies[0].route);

		await caseStudyPage.backToProjectsLink.click();

		await expect(page).toHaveURL('/projects');
	});
});

test.describe('about page', () => {
	test('links to the résumé download', async ({ aboutPage }) => {
		await aboutPage.open();

		await expect(aboutPage.resumeLink).toHaveAttribute('href', '/resume.pdf');
	});

	test('/resume.pdf is served as a PDF', async ({ siteFiles }) => {
		const response = await siteFiles.get('/resume.pdf');

		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('application/pdf');
	});
});

test.describe('contact page', () => {
	test('shows a visible email link', async ({ contactPage }) => {
		await contactPage.open();

		await expect(contactPage.emailLink).toBeVisible();
		await expect(contactPage.emailLink).toHaveAttribute('href', /^mailto:/);
	});
});

test.describe('404 page', () => {
	test('unknown routes respond 404 with one h1 and a working link home', async ({ notFoundPage, page }) => {
		const response = await notFoundPage.open();

		expect(response?.status()).toBe(404);
		await expect(notFoundPage.heading).toHaveCount(1);

		await notFoundPage.backHomeLink.click();

		await expect(page).toHaveURL(HomePage.path);
	});
});

test.describe('primary navigation', () => {
	test('reaches every top-level page', async ({ homePage, page }) => {
		await homePage.open();

		await homePage.header.navigateTo('Projects');
		await expect(page).toHaveURL('/projects');

		await homePage.header.navigateTo('About');
		await expect(page).toHaveURL('/about');

		await homePage.header.navigateTo('Contact');
		await expect(page).toHaveURL('/contact');

		await homePage.header.navigateTo('Home');
		await expect(page).toHaveURL('/');
	});

	test('marks the current page with aria-current', async ({ sitePage }) => {
		await sitePage.goto('/about');

		await expect(sitePage.header.navLink('About')).toHaveAttribute('aria-current', 'page');
		await expect(sitePage.header.navLink('Projects')).not.toHaveAttribute('aria-current');
	});
});
