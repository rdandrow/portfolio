import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/projects`: one card per case study. */
export class ProjectsPage extends SitePage {
	static readonly path = '/projects';
	readonly projectCards: Locator;
	/** Title links of the cards, in page order (each card's heading is a link). */
	readonly projectTitleLinks: Locator;

	constructor(page: Page) {
		super(page);
		this.projectCards = this.main.getByRole('article');
		this.projectTitleLinks = this.projectCards.getByRole('heading').getByRole('link');
	}

	async open(): Promise<Response | null> {
		return this.goto(ProjectsPage.path);
	}

	/** The title link of the card for `title`. */
	projectLink(title: string): Locator {
		return this.projectCards.getByRole('heading').getByRole('link', { name: title, exact: true });
	}

	async openProject(title: string): Promise<void> {
		await this.projectLink(title).click();
	}
}
