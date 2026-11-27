import type { Locator, Page } from '@playwright/test';

/** The site-wide footer (contentinfo landmark). */
export class SiteFooter {
	readonly contentinfo: Locator;

	constructor(page: Page) {
		this.contentinfo = page.getByRole('contentinfo');
	}
}
