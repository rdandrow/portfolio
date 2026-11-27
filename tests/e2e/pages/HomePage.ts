import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

export type HeroLinkLabel = 'GitHub' | 'LinkedIn' | 'Résumé (PDF)' | 'Email';

/** `/`: hero with contact links, plus featured case studies. */
export class HomePage extends SitePage {
	static readonly path = '/';
	readonly featuredSection: Locator;
	readonly featuredProjects: Locator;
	/** Title headings of the featured cards, in page order. */
	readonly featuredProjectTitles: Locator;

	constructor(page: Page) {
		super(page);
		this.featuredSection = page.getByRole('region', { name: 'Featured projects' });
		this.featuredProjects = this.featuredSection.getByRole('article');
		this.featuredProjectTitles = this.featuredProjects.getByRole('heading');
	}

	async open(): Promise<Response | null> {
		return this.goto(HomePage.path);
	}

	heroLink(label: HeroLinkLabel): Locator {
		return this.main.getByRole('link', { name: label, exact: true });
	}
}
