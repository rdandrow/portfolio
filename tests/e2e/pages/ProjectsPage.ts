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

	/** The card for `title` (an `article`), found by its title link. */
	projectCard(title: string): Locator {
		// `has` matches relative to each card, so the inner locator starts from the page.
		return this.projectCards.filter({
			has: this.page.getByRole('heading').getByRole('link', { name: title, exact: true }),
		});
	}

	/** The screenshot on the card for `title`, found by its alt text. */
	cardCover(title: string, alt: string): Locator {
		return this.projectCard(title).getByRole('img', { name: alt, exact: true });
	}

	/**
	 * Clicks the middle of the card (its summary and tags), not the title: the whole card
	 * is the click target. A real click, so it lands on whatever covers that point.
	 */
	async clickProjectCard(title: string): Promise<void> {
		await this.projectCard(title).click();
	}
}
