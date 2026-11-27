import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/projects/<slug>`: a case study rendered from Markdown. */
export class CaseStudyPage extends SitePage {
	readonly article: Locator;
	readonly cover: Locator;
	readonly backToProjectsLink: Locator;

	constructor(page: Page) {
		super(page);
		this.article = this.main.getByRole('article');
		this.cover = this.article.getByRole('img');
		this.backToProjectsLink = this.main.getByRole('link', { name: 'Back to projects' });
	}

	async open(slug: string): Promise<Response | null> {
		return this.goto(`/projects/${slug}`);
	}
}
