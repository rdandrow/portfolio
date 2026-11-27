import { caseStudies, maxFeaturedOnHome, pageRoutes, pageTitles } from './data/routes';
import { expect, test } from './fixtures';
import { HomePage } from './pages';

// Smoke and page-behavior tests (section 6; build order step 4): every route returns 200
// with the expected title and exactly one h1, navigation works, unknown routes show the
// 404 page, and /resume.pdf is a PDF.

test.describe('every page', () => {
	for (const route of pageRoutes) {
		test(`${route} responds 200 with its title and exactly one h1`, async ({ sitePage, page }) => {
			const response = await sitePage.goto(route);

			expect(response?.status()).toBe(200);
			await expect(page).toHaveTitle(pageTitles[route]);
			await expect(sitePage.heading).toHaveCount(1);
		});
	}
});

test.describe('home page', () => {
	test('hero links to GitHub, LinkedIn, the résumé, and email', async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.heroLink('GitHub')).toBeVisible();
		await expect(homePage.heroLink('LinkedIn')).toBeVisible();
		await expect(homePage.heroLink('Résumé (PDF)')).toHaveAttribute('href', '/resume.pdf');
		await expect(homePage.heroLink('Email')).toHaveAttribute('href', /^mailto:/);
	});

	test('lists the newest featured case studies, up to three', async ({ homePage }) => {
		const featured = caseStudies.filter((study) => study.featured);
		await homePage.open();

		await expect(homePage.featuredProjects).toHaveCount(Math.min(featured.length, maxFeaturedOnHome));
		await expect(homePage.featuredProjects.first()).toBeVisible();
	});
});

test.describe('projects index', () => {
	test('lists every case study', async ({ projectsPage }) => {
		await projectsPage.open();

		await expect(projectsPage.projectCards).toHaveCount(caseStudies.length);
		for (const study of caseStudies) {
			await expect(projectsPage.projectLink(study.title)).toBeVisible();
		}
	});

	test('opens a case study from its card', async ({ projectsPage, caseStudyPage, page }) => {
		const [study] = caseStudies;
		await projectsPage.open();

		await projectsPage.openProject(study.title);

		await expect(page).toHaveURL(study.route);
		await expect(caseStudyPage.heading).toHaveText(study.title);
	});

	test('case study links back to the index', async ({ caseStudyPage, page }) => {
		await caseStudyPage.open(caseStudies[0].slug);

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
