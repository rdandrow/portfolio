import type { Locator, Page, Response } from '@playwright/test';

import { SeoHead } from './components/SeoHead';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';

/**
 * Any page on the site: the shared layout (BaseLayout.astro) every page object builds on.
 * Use it directly for checks that loop over every route; use a specific page object
 * (HomePage, ProjectsPage, ...) for page-specific behavior.
 *
 * Page objects expose locators, actions, and read-only queries. Assertions live in specs.
 */
export class SitePage {
	readonly page: Page;
	readonly header: SiteHeader;
	readonly footer: SiteFooter;
	readonly seo: SeoHead;
	readonly main: Locator;
	readonly heading: Locator;
	readonly skipLink: Locator;
	readonly html: Locator;

	constructor(page: Page) {
		this.page = page;
		this.header = new SiteHeader(page);
		this.footer = new SiteFooter(page);
		this.seo = new SeoHead(page);
		this.main = page.getByRole('main');
		this.heading = this.main.getByRole('heading', { level: 1 });
		this.skipLink = page.getByRole('link', { name: 'Skip to content' });
		this.html = page.locator('html');
	}

	/** Navigates to `path` and returns the main document response (for status checks). */
	async goto(path: string): Promise<Response | null> {
		return this.page.goto(path);
	}

	/** Moves keyboard focus to the first focusable element: the skip link. */
	async focusSkipLink(): Promise<void> {
		await this.page.keyboard.press('Tab');
	}

	/**
	 * The skip link's longest computed transition duration, in seconds (handles lists
	 * like "0.2s, 0s" and any serialization, e.g. "1e-05s").
	 */
	async skipLinkTransitionSeconds(): Promise<number> {
		return this.skipLink.evaluate((el) =>
			Math.max(...getComputedStyle(el).transitionDuration.split(',').map((value) => parseFloat(value))),
		);
	}

	/** How far the page scrolls horizontally past the viewport, in CSS pixels (0 = no overflow). */
	async horizontalOverflow(): Promise<number> {
		return this.page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		);
	}

	/** Heading levels inside `main`, in document order, e.g. `[1, 2, 3, 2]`. */
	async headingLevels(): Promise<number[]> {
		return this.main
			.getByRole('heading')
			.evaluateAll((headings) => headings.map((h) => Number(h.getAttribute('aria-level') ?? h.tagName[1])));
	}

	/**
	 * Every `<img>`, including decorative ones (`alt=""` removes them from the
	 * accessibility tree, so `getByRole('img')` would skip exactly the images whose
	 * markup we want to check).
	 */
	allImages(): Locator {
		return this.page.locator('img');
	}
}
