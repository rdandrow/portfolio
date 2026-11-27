import type { Locator, Page } from '@playwright/test';

/** The site-wide footer (contentinfo landmark). */
export class SiteFooter {
	readonly page: Page;
	readonly contentinfo: Locator;

	constructor(page: Page) {
		this.page = page;
		this.contentinfo = page.getByRole('contentinfo');
	}
}
