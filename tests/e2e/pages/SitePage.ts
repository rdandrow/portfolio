import type { Locator, Page, Response } from '@playwright/test';

import type { FocusState } from '../support/focus';

import { SeoHead } from './components/SeoHead';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';

/**
 * Any page on the site: the shared layout (BaseLayout.astro) every page object builds on.
 * Use it directly for checks that loop over every route; use a specific page object
 * (HomePage, ProjectsPage, ...) for page-specific behavior.
 *
 * Page objects expose locators, actions, and read-only queries. Assertions live in specs.
 */
export class SitePage {
	readonly page: Page;
	readonly header: SiteHeader;
	readonly footer: SiteFooter;
	readonly seo: SeoHead;
	readonly main: Locator;
	readonly heading: Locator;
	readonly skipLink: Locator;
	readonly html: Locator;
	/** Whatever currently has focus inside `main` (empty when focus is elsewhere). */
	readonly focusedInMain: Locator;

	constructor(page: Page) {
		this.page = page;
		this.header = new SiteHeader(page);
		this.footer = new SiteFooter(page);
		this.seo = new SeoHead(page);
		this.main = page.getByRole('main');
		this.heading = this.main.getByRole('heading', { level: 1 });
		this.skipLink = page.getByRole('link', { name: 'Skip to content' });
		this.html = page.locator('html');
		this.focusedInMain = this.main.locator(':focus');
	}

	/** Navigates to `path` and returns the main document response (for status checks). */
	async goto(path: string): Promise<Response | null> {
		return this.page.goto(path);
	}

	/** Moves keyboard focus to the first focusable element: the skip link. */
	async focusSkipLink(): Promise<void> {
		await this.page.keyboard.press('Tab');
	}

	/**
	 * The skip link's longest computed transition duration, in seconds (handles lists
	 * like "0.2s, 0s" and any serialization, e.g. "1e-05s").
	 */
	async skipLinkTransitionSeconds(): Promise<number> {
		return this.skipLink.evaluate((el) =>
			Math.max(...getComputedStyle(el).transitionDuration.split(',').map((value) => parseFloat(value))),
		);
	}

	/** How far the page scrolls horizontally past the viewport, in CSS pixels (0 = no overflow). */
	async horizontalOverflow(): Promise<number> {
		return this.page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
		);
	}

	// ---- Keyboard ---------------------------------------------------------------------

	async pressTab(): Promise<void> {
		await this.page.keyboard.press('Tab');
	}

	/** Activates the focused element with Enter, as a keyboard user would. */
	async activateFocused(): Promise<void> {
		await this.page.keyboard.press('Enter');
	}

	/**
	 * Every keyboard-reachable element in DOM order (what Tab should visit, given no
	 * positive tabindex), described the same way as `focusState().id`.
	 */
	async tabbableElements(): Promise<string[]> {
		return this.page.evaluate(() => {
			const label = (el: Element) => {
				const href = el.getAttribute('href');
				const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ');
				return `${el.tagName.toLowerCase()}${href ? ` ${href}` : ''} "${text.slice(0, 60)}"`;
			};
			const selector = [
				'a[href]',
				'button:not([disabled])',
				'input:not([disabled]):not([type="hidden"])',
				'select:not([disabled])',
				'textarea:not([disabled])',
				'summary',
				'[contenteditable="true"]',
				'[tabindex]',
			].join(',');
			return [...document.querySelectorAll(selector)]
				.filter((el) => (el as HTMLElement).tabIndex >= 0 && !el.closest('[inert]'))
				.filter((el) => el.checkVisibility({ visibilityProperty: true }))
				.map(label);
		});
	}

	/** How many elements use a positive tabindex (which overrides the logical order). */
	async positiveTabindexCount(): Promise<number> {
		return this.page.evaluate(
			() => [...document.querySelectorAll('[tabindex]')].filter((el) => (el as HTMLElement).tabIndex > 0).length,
		);
	}

	/** What has focus and how its focus indicator is drawn; `null` if nothing does. */
	async focusState(): Promise<FocusState | null> {
		return this.page.evaluate(() => {
			const el = document.activeElement;
			if (!el || el === document.body) return null;

			const label = (node: Element) => {
				const href = node.getAttribute('href');
				const text = (node.getAttribute('aria-label') ?? node.textContent ?? '').trim().replace(/\s+/g, ' ');
				return `${node.tagName.toLowerCase()}${href ? ` ${href}` : ''} "${text.slice(0, 60)}"`;
			};
			// Any CSS color (including oklch) → sRGB via a 1px canvas; null if transparent.
			const toRgb = (css: string): [number, number, number] | null => {
				const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
				if (!ctx) return null;
				ctx.fillStyle = css;
				ctx.fillRect(0, 0, 1, 1);
				const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
				return a === 0 ? null : [r, g, b];
			};
			// The outline is drawn outside the element, so its backdrop is the nearest
			// ancestor with an opaque background.
			let backdrop: [number, number, number] | null = null;
			for (let node = el.parentElement; node && !backdrop; node = node.parentElement) {
				backdrop = toRgb(getComputedStyle(node).backgroundColor);
			}

			const style = getComputedStyle(el);
			return {
				id: label(el),
				outlineStyle: style.outlineStyle,
				outlineWidthPx: parseFloat(style.outlineWidth) || 0,
				outlineColor: toRgb(style.outlineColor),
				boxShadow: style.boxShadow,
				backdrop: backdrop ?? [255, 255, 255],
			};
		});
	}

	// ---- Links and assets (link checker) ---------------------------------------------

	/** Raw `href` of every link on the page. CSS: anchors without href aren't links. */
	async linkHrefs(): Promise<string[]> {
		return this.page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
	}

	/**
	 * URLs of everything the page loads or references besides links: images (src and
	 * srcset), icons, stylesheets, scripts. Raw srcset strings are returned whole; split
	 * them with `parseSrcset`.
	 */
	async assetReferences(): Promise<{ urls: string[]; srcsets: string[] }> {
		return this.page.evaluate(() => ({
			urls: [
				...[...document.querySelectorAll('img[src], script[src], source[src]')].map((el) => el.getAttribute('src') ?? ''),
				...[...document.querySelectorAll('link[href]')]
					// canonical points at the production domain, not this server.
					.filter((el) => el.getAttribute('rel') !== 'canonical')
					.map((el) => el.getAttribute('href') ?? ''),
			],
			srcsets: [...document.querySelectorAll('[srcset]')].map((el) => el.getAttribute('srcset') ?? ''),
		}));
	}

	async hasElementWithId(id: string): Promise<boolean> {
		return this.page.evaluate((target) => document.getElementById(target) !== null, id);
	}

	/** Heading levels inside `main`, in document order, e.g. `[1, 2, 3, 2]`. */
	async headingLevels(): Promise<number[]> {
		return this.main
			.getByRole('heading')
			.evaluateAll((headings) => headings.map((h) => Number(h.getAttribute('aria-level') ?? h.tagName[1])));
	}

	/**
	 * Every `<img>`, including decorative ones (`alt=""` removes them from the
	 * accessibility tree, so `getByRole('img')` would skip exactly the images whose
	 * markup we want to check).
	 */
	allImages(): Locator {
		return this.page.locator('img');
	}
}

