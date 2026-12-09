import type { Locator, Page } from '@playwright/test';

/**
 * Tags in `<head>`. They have no role or accessible name, so these are the one place in
 * the suite where CSS attribute selectors are the right locator.
 */
export class SeoHead {
	readonly page: Page;
	readonly description: Locator;
	readonly canonical: Locator;
	readonly robots: Locator;
	readonly twitterCard: Locator;
	readonly appleTouchIcon: Locator;
	readonly svgIcon: Locator;
	readonly jsonLd: Locator;

	constructor(page: Page) {
		this.page = page;
		this.description = page.locator('meta[name="description"]');
		this.canonical = page.locator('link[rel="canonical"]');
		this.robots = page.locator('meta[name="robots"]');
		this.twitterCard = page.locator('meta[name="twitter:card"]');
		this.appleTouchIcon = page.locator('link[rel="apple-touch-icon"]');
		this.svgIcon = page.locator('link[rel="icon"][type="image/svg+xml"]');
		this.jsonLd = page.locator('script[type="application/ld+json"]');
	}

	/** An Open Graph tag, e.g. `og('image:alt')` for `<meta property="og:image:alt">`. */
	og(property: string): Locator {
		return this.page.locator(`meta[property="og:${property}"]`);
	}

	async descriptionText(): Promise<string> {
		return (await this.description.getAttribute('content')) ?? '';
	}

	/** Path of the og:image URL, for fetching it from the local server. */
	async ogImagePath(): Promise<string> {
		const content = await this.og('image').getAttribute('content');
		if (!content) throw new Error('og:image is missing');
		return new URL(content).pathname;
	}

	/**
	 * The page's single JSON-LD block, parsed. Relies on the locator's auto-wait and
	 * strictness: a missing block times out, and a second one is a strict-mode error.
	 */
	async jsonLdData(): Promise<unknown> {
		return JSON.parse((await this.jsonLd.textContent()) ?? '');
	}
}
