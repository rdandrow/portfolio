import type { Locator, Page, Response } from '@playwright/test';

import { SitePage } from './SitePage';

/** `/projects/<slug>`: a case study rendered from Markdown. */
export class CaseStudyPage extends SitePage {
	readonly article: Locator;
	readonly backToProjectsLink: Locator;
	/** The line above the title: role, status, date, and the date last updated. */
	readonly details: Locator;
	/** The key figures under the summary. Absent when the study has none. */
	readonly figures: Locator;
	/** Each figure's value ("832"), in page order. */
	readonly figureValues: Locator;
	/** Each figure's label ("unit and component tests"), in page order. */
	readonly figureLabels: Locator;
	/** The "Figures as of ..." line under the figures. Absent without figures or an updated date. */
	readonly figuresDate: Locator;
	/** The link from a study to the projects page's account of how they're all built. */
	readonly howBuiltLink: Locator;

	constructor(page: Page) {
		super(page);
		this.article = this.main.getByRole('article');
		this.backToProjectsLink = this.main.getByRole('link', { name: 'Back to projects' });
		// A line of plain text with no role or name of its own, so it has a test id.
		this.details = this.article.getByTestId('study-details');
		this.figures = this.article.getByRole('region', { name: 'Key figures' });
		this.figureValues = this.figures.getByRole('definition');
		this.figureLabels = this.figures.getByRole('term');
		this.figuresDate = this.figures.getByText(/^Figures as of /);
		this.howBuiltLink = this.article.getByRole('link', { name: 'how these projects are built' });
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
