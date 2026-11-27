import type { Locator, Page, Response } from '@playwright/test';

import { notFoundRoute } from '../data/routes';
import { SitePage } from './SitePage';

/** The 404 page, served for any unknown path. */
export class NotFoundPage extends SitePage {
	readonly backHomeLink: Locator;

	constructor(page: Page) {
		super(page);
		this.backHomeLink = this.main.getByRole('link', { name: 'Back to home' });
	}

	async open(path = notFoundRoute): Promise<Response | null> {
		return this.goto(path);
	}
}
