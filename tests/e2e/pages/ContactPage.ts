import type { Locator, Page, Response } from '@playwright/test';

import { site } from '../../../src/lib/site';
import { SitePage } from './SitePage';

/** `/contact`: email and social links. */
export class ContactPage extends SitePage {
	static readonly path = '/contact';
	readonly emailLink: Locator;

	constructor(page: Page) {
		super(page);
		this.emailLink = this.main.getByRole('link', { name: site.email });
	}

	async open(): Promise<Response | null> {
		return this.goto(ContactPage.path);
	}
}
