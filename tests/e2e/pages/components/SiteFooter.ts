import type { Locator, Page } from '@playwright/test';

/** The site-wide footer (contentinfo landmark). */
export class SiteFooter {
	readonly contentinfo: Locator;
	/** The "© <year> <name>" line. Its year is the build's, so screenshots mask it. */
	readonly copyright: Locator;

	constructor(page: Page) {
		this.contentinfo = page.getByRole('contentinfo');
		this.copyright = this.contentinfo.getByText('©');
	}
}
