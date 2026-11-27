import type { Locator, Page } from '@playwright/test';

export type NavLabel = 'Home' | 'Projects' | 'About' | 'Contact';

/** The site-wide header (banner landmark) and primary navigation. */
export class SiteHeader {
	readonly page: Page;
	readonly banner: Locator;
	readonly primaryNav: Locator;

	constructor(page: Page) {
		this.page = page;
		this.banner = page.getByRole('banner');
		this.primaryNav = page.getByRole('navigation', { name: 'Primary' });
	}

	navLink(label: NavLabel): Locator {
		return this.primaryNav.getByRole('link', { name: label, exact: true });
	}

	async navigateTo(label: NavLabel): Promise<void> {
		await this.navLink(label).click();
	}
}
