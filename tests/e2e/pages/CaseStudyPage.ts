import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/projects/<slug>`: a case study rendered from Markdown. */
export class CaseStudyPage extends SitePage {
	readonly article: Locator;
	readonly backToProjectsLink: Locator;

	constructor(page: Page) {
		super(page);
		this.article = this.main.getByRole('article');
		this.backToProjectsLink = this.main.getByRole('link', { name: 'Back to projects' });
	}

	/** Opens a case study by its route (`CaseStudyData.route` from data/routes.ts). */
	async open(route: string): Promise<Response | null> {
		return this.goto(route);
	}

	/**
	 * The cover image, found by its alt text so screenshots in the Markdown body can't
	 * make the locator ambiguous.
	 */
	cover(alt: string): Locator {
		return this.article.getByRole('img', { name: alt, exact: true });
	}
}
