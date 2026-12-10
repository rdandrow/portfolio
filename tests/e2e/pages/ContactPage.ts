import type { Locator, Page, Response } from '@playwright/test';

import { site } from '../../../src/lib/site';
import { SitePage } from './SitePage';

/** `/contact`: email and social links. */
export class ContactPage extends SitePage {
	static readonly path = '/contact';
	readonly emailLink: Locator;
	readonly copyButton: Locator;
	/** Announces whether the copy worked (a live region). */
	readonly copyStatus: Locator;

	constructor(page: Page) {
		super(page);
		this.emailLink = this.main.getByRole('link', { name: site.email });
		this.copyButton = this.main.getByRole('button', { name: 'Copy address' });
		this.copyStatus = this.main.getByRole('status');
	}

	async open(): Promise<Response | null> {
		return this.goto(ContactPage.path);
	}

	/**
	 * Replaces the clipboard before the page loads, since only Chromium lets a test grant
	 * real clipboard access. `works: false` refuses the write, as a browser may.
	 */
	async stubClipboard({ works }: { works: boolean }): Promise<void> {
		await this.page.addInitScript((accept) => {
			const copied: string[] = [];
			Object.assign(window, { copiedText: copied });
			Object.defineProperty(navigator, 'clipboard', {
				value: {
					writeText: async (text: string) => {
						if (!accept) throw new DOMException('Refused', 'NotAllowedError');
						copied.push(text);
					},
				},
			});
		}, works);
	}

	/** Everything written to the stubbed clipboard. */
	async copiedText(): Promise<string[]> {
		return this.page.evaluate(() => (window as unknown as { copiedText: string[] }).copiedText);
	}

	/** The text the visitor has selected on the page. */
	async selectedText(): Promise<string> {
		return this.page.evaluate(() => String(getSelection()));
	}
}
