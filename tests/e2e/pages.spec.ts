import { howBuiltSectionId, workflowSteps } from '../../src/lib/projects';
import { site } from '../../src/lib/site';
import { browserNames, featuredChecks, testSuite } from '../../src/lib/test-suite';
import {
	allRoutes,
	caseStudies,
	expectedListingOrder,
	howBuiltHref,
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
// here: /resume.pdf. It is the owner's real résumé (since 2026-12-12), built and checked by
// the publish-resume skill, and its text is not something these tests can read.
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

// Section 5.3: no external font or script requests.
test('loads both of its fonts, and everything else, from this site alone', async ({ sitePage, page, baseURL }) => {
	const requested: string[] = [];
	page.on('request', (request) => requested.push(request.url()));

	await sitePage.goto(HomePage.path);

	// Astro registers each family under a hashed name, e.g. "Martian Mono-1a2b3c".
	const families = (await sitePage.loadedFontFamilies()).join(' ');
	expect(families).toContain('Martian Mono');
	expect(families).toContain('Hanken Grotesk');
	expect(requested.filter((url) => !url.startsWith(baseURL!) && !url.startsWith('data:'))).toEqual([]);
});

test.describe('home page', () => {
	test('hero links to GitHub, LinkedIn, the résumé, and email', async ({ homePage }) => {
		await homePage.open();

		for (const label of ['GitHub', 'LinkedIn', 'Résumé (PDF)', 'Email'] as const) {
			await expect(homePage.heroLink(label)).toBeVisible();
		}
		await expect(homePage.heroLink('Résumé (PDF)')).toHaveAttribute('href', '/resume.pdf');
		// Not a mailto: link, which does nothing for a visitor with no mail app set up.
		await expect(homePage.heroLink('Email')).toHaveAttribute('href', '/contact');
	});

	test('shows a headshot', async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.headshot).toBeVisible();
	});

	test("lists some of this site's checks with the size of the suite", async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.checks).toHaveText(featuredChecks.map((check) => check.label));
		await expect(homePage.checksPanel).toContainText(`${testSuite.testsPerBrowser * browserNames.length} tests`);
	});

	test('says what I do in four focus areas, without repeating the project cards', async ({ homePage }) => {
		await homePage.open();

		await expect(homePage.focusAreas).toHaveCount(4);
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

	for (const study of caseStudies.filter((s) => s.coverAlt)) {
		test(`shows the ${study.title} screenshot on its card`, async ({ projectsPage }) => {
			await projectsPage.open();

			await expect(projectsPage.cardCover(study.title, study.coverAlt!)).toBeVisible();
		});
	}

	for (const study of caseStudies) {
		test(`shows the status of ${study.title} in plain words beside its title`, async ({ projectsPage }) => {
			await projectsPage.open();

			await expect(projectsPage.cardStatus(study.title)).toHaveText(study.statusLabel);
		});

		test(`lists only the topic tags of ${study.title} on its card, not its status`, async ({ projectsPage }) => {
			await projectsPage.open();

			await expect(projectsPage.cardTags(study.title)).toHaveText(study.tags);
		});

		test(`shows the first two key figures of ${study.title} on its card, if it has any`, async ({ projectsPage }) => {
			await projectsPage.open();

			await expect(projectsPage.cardFigures(study.title)).toHaveText(
				study.stats.slice(0, 2).map((stat) => `${stat.value} ${stat.label}`),
			);
		});
	}

	test('says once how every project is built, and links to the Agent Skills Kit study', async ({ projectsPage }) => {
		await projectsPage.open();

		await expect(projectsPage.howBuilt).toBeVisible();
		await expect(projectsPage.howBuiltKitLink).toHaveAttribute('href', '/projects/agent-skills-kit');
	});

	test('lists the workflow every project follows, and links down to the full account', async ({
		projectsPage,
		page,
	}) => {
		await projectsPage.open();

		// Each step also shows its number, so the text is checked by containment.
		await expect(projectsPage.workflowSteps).toHaveCount(workflowSteps.length);
		await expect(projectsPage.workflowSteps).toContainText([...workflowSteps]);

		// Below the cards, so off screen until the link moves the page to it.
		await expect(projectsPage.howBuilt).not.toBeInViewport();

		await projectsPage.openHowBuiltFromWorkflow();

		await expect(page).toHaveURL(new RegExp(`#${howBuiltSectionId}$`));
		await expect(projectsPage.howBuilt).toBeInViewport();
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
});

test.describe('case studies', () => {
	// Guards the loops below: with no study carrying them, they would check nothing.
	test('at least one case study has key figures and an updated date', () => {
		expect(caseStudies.some((study) => study.stats.length > 0)).toBe(true);
		expect(caseStudies.some((study) => study.figuresDateTexts.length > 0)).toBe(true);
	});

	// One test per study whatever its frontmatter holds, so adding or removing a field never
	// changes how many tests there are (the home page shows that count).
	for (const study of caseStudies) {
		test(`${study.route} shows its role, status in plain words, date, and any updated date`, async ({
			caseStudyPage,
		}) => {
			await caseStudyPage.open(study.route);

			await expect(caseStudyPage.details).toHaveText(study.detailsText);
		});

		test(`${study.route} lists its key figures and dates them, if it has any`, async ({ caseStudyPage }) => {
			await caseStudyPage.open(study.route);

			await expect(caseStudyPage.figureValues).toHaveText(study.stats.map((stat) => stat.value));
			await expect(caseStudyPage.figureLabels).toHaveText(study.stats.map((stat) => stat.label));
			await expect(caseStudyPage.figuresDate).toHaveText(study.figuresDateTexts);
			await expect(caseStudyPage.figures).toHaveCount(study.stats.length > 0 ? 1 : 0);
		});
	}

	for (const study of caseStudies) {
		test(`${study.route} links to how the projects are built`, async ({ caseStudyPage }) => {
			await caseStudyPage.open(study.route);

			await expect(caseStudyPage.howBuiltLink).toHaveAttribute('href', howBuiltHref);
		});
	}

	test('links back to the index', async ({ caseStudyPage, page }) => {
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

	test('copies the email address and says so', async ({ contactPage }) => {
		await contactPage.page.clock.install();
		await contactPage.stubClipboard({ works: true });
		await contactPage.open();

		await contactPage.copyButton.click();

		await expect(contactPage.copyStatus).toHaveText('Copied');
		expect(await contactPage.copiedText()).toEqual([site.email]);

		// The message clears, so copying again announces it again.
		await contactPage.page.clock.runFor(5_000);
		await expect(contactPage.copyStatus).toBeEmpty();
	});

	test('selects the address for copying by hand when the browser refuses', async ({ contactPage }) => {
		await contactPage.stubClipboard({ works: false });
		await contactPage.open();

		await contactPage.copyButton.click();

		await expect(contactPage.copyStatus).toHaveText(/is selected/);
		// A phone has no keyboard, so no key combination in the message.
		await expect(contactPage.copyStatus).not.toHaveText(/Ctrl|⌘/);
		expect((await contactPage.selectedText()).trim()).toBe(site.email);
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
