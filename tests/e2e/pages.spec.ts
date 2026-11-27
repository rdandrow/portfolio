import { expect, test } from '@playwright/test';

import { caseStudyRoutes, notFoundRoute } from './routes';

// Page behavior tests written before each page exists (outside-in TDD, build order step 4,
// section 8): every route in section 5.1 returns 200, has the expected title, and exactly
// one h1.

test.describe('home page', () => {
	test('responds with 200, a title, and exactly one h1', async ({ page }) => {
		const response = await page.goto('/');
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(/.+/);
		await expect(page.locator('main h1')).toHaveCount(1);
	});

	// Section 5.1 / 12: the first screen links to GitHub, LinkedIn, the résumé, and email.
	test('hero links to GitHub, LinkedIn, the résumé, and email', async ({ page }) => {
		await page.goto('/');
		const main = page.locator('main');
		await expect(main.getByRole('link', { name: 'GitHub' })).toBeVisible();
		await expect(main.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
		await expect(main.locator('a[href="/resume.pdf"]')).toBeVisible();
		await expect(main.locator('a[href^="mailto:"]')).toBeVisible();
	});

	test('lists featured projects that link to their case studies', async ({ page }) => {
		await page.goto('/');
		const featured = page.getByRole('region', { name: 'Featured projects' });
		const links = featured.locator('a[href^="/projects/"]');
		await expect(links.first()).toBeVisible();
		expect(await links.count()).toBeLessThanOrEqual(3);
	});
});

test.describe('projects index', () => {
	test('responds with 200, a title, and exactly one h1', async ({ page }) => {
		const response = await page.goto('/projects');
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(/.+/);
		await expect(page.locator('main h1')).toHaveCount(1);
	});

	test('links to a case study page', async ({ page }) => {
		await page.goto('/projects');
		const firstCaseStudyLink = page.locator('a[href^="/projects/"]').first();
		await expect(firstCaseStudyLink).toBeVisible();
		await firstCaseStudyLink.click();
		await expect(page.locator('main h1')).toHaveCount(1);
	});
});

test.describe('case study pages', () => {
	for (const route of caseStudyRoutes) {
		test(`${route} responds with 200, a title, and exactly one h1`, async ({ page }) => {
			const response = await page.goto(route);
			expect(response?.status()).toBe(200);
			await expect(page).toHaveTitle(/.+/);
			await expect(page.locator('main h1')).toHaveCount(1);
		});
	}
});

test.describe('about page', () => {
	test('responds with 200, a title, and exactly one h1', async ({ page }) => {
		const response = await page.goto('/about');
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(/.+/);
		await expect(page.locator('main h1')).toHaveCount(1);
	});

	test('links to the resume download', async ({ page }) => {
		await page.goto('/about');
		await expect(page.locator('a[href="/resume.pdf"]')).toHaveCount(1);
	});
});

test.describe('contact page', () => {
	test('responds with 200, a title, and exactly one h1', async ({ page }) => {
		const response = await page.goto('/contact');
		expect(response?.status()).toBe(200);
		await expect(page).toHaveTitle(/.+/);
		await expect(page.locator('main h1')).toHaveCount(1);
	});

	test('has a visible mailto link', async ({ page }) => {
		await page.goto('/contact');
		await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
	});
});

test.describe('404 page', () => {
	test('unknown routes show the 404 page with a link home', async ({ page }) => {
		const response = await page.goto(notFoundRoute);
		expect(response?.status()).toBe(404);
		await expect(page.locator('main h1')).toHaveCount(1);
		await expect(page.locator('a[href="/"]').first()).toBeVisible();
	});
});

test.describe('primary navigation', () => {
	test('links to every top-level page', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('link', { name: 'Projects' }).click();
		expect(new URL(page.url()).pathname).toBe('/projects');

		await page.getByRole('link', { name: 'About' }).click();
		expect(new URL(page.url()).pathname).toBe('/about');

		await page.getByRole('link', { name: 'Contact' }).click();
		expect(new URL(page.url()).pathname).toBe('/contact');
	});
});
