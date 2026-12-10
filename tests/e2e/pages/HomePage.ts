import type { Locator, Page, Response } from '@playwright/test';

import { site } from '../../../src/lib/site';
import { SitePage } from './SitePage';

export type HeroLinkLabel = 'GitHub' | 'LinkedIn' | 'Résumé (PDF)' | 'Email';

/** `/`: hero with contact links, what I do, and a pointer to how this site is tested. */
export class HomePage extends SitePage {
	static readonly path = '/';
	readonly focusAreas: Locator;
	/** Case study cards anywhere on the page (the projects index has these; home shouldn't). */
	readonly projectCards: Locator;
	readonly testingCaseStudyLink: Locator;
	readonly allProjectsLink: Locator;
	readonly headshot: Locator;
	/** The hero panel listing some of this site's checks. */
	readonly checksPanel: Locator;
	readonly checks: Locator;

	constructor(page: Page) {
		super(page);
		this.focusAreas = page.getByRole('region', { name: 'What I do' }).getByRole('heading', { level: 3 });
		this.projectCards = this.main.getByRole('article');
		this.testingCaseStudyLink = this.main.getByRole('link', { name: 'How this site is tested', exact: true });
		this.allProjectsLink = this.main.getByRole('link', { name: 'All projects', exact: true });
		this.headshot = this.main.getByRole('img', { name: site.name, exact: true });
		this.checksPanel = page.getByRole('region', { name: "This site's checks" });
		this.checks = this.checksPanel.getByRole('listitem');
	}

	async open(): Promise<Response | null> {
		return this.goto(HomePage.path);
	}

	heroLink(label: HeroLinkLabel): Locator {
		return this.main.getByRole('link', { name: label, exact: true });
	}
}
