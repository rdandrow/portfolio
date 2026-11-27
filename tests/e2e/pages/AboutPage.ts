import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/about`: bio, skills, and the résumé download. */
export class AboutPage extends SitePage {
	static readonly path = '/about';
	readonly resumeLink: Locator;

	constructor(page: Page) {
		super(page);
		this.resumeLink = this.main.getByRole('link', { name: 'Download résumé (PDF)' });
	}

	async open(): Promise<Response | null> {
		return this.goto(AboutPage.path);
	}
}
