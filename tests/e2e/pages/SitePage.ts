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

	/**
	 * The skip link's longest computed transition duration, in seconds (handles lists
	 * like "0.2s, 0s" and any serialization, e.g. "1e-05s").
	 */
	async skipLinkTransitionSeconds(): Promise<number> {
		return this.skipLink.evaluate((el) =>
			Math.max(
				...getComputedStyle(el)
					.transitionDuration.split(',')
					.map((value) => parseFloat(value)),
			),
		);
	}

	/**
	 * Font families that have finished loading from a font file, e.g. `["Martian Mono"]`.
	 * Waits for fonts in use, so it's empty only when the page really uses none.
	 */
	async loadedFontFamilies(): Promise<string[]> {
		return this.page.evaluate(async () => {
			await document.fonts.ready;
			return [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
		});
	}

	/** The page's full HTML as served and rendered: head, visible text, and comments. */
	async documentSource(): Promise<string> {
		return this.page.content();
	}

	/** How far the page scrolls horizontally past the viewport, in CSS pixels (0 = no overflow). */
	async horizontalOverflow(): Promise<number> {
		return this.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	}

	// ---- Keyboard ---------------------------------------------------------------------

	/**
	 * Moves focus forward one stop, as a keyboard user would. WebKit on macOS follows
	 * Safari's default, where Tab skips links unless "Press Tab to highlight each item"
	 * is on; Option+Tab reaches them, the way a Safari keyboard user moves through
	 * links. Linux WebKit (CI) and the other engines reach links with plain Tab. Assumes a
	 * local browser (the OS check is the runner's), launched normally (a persistent context
	 * has no `browser()`, so it would get plain Tab).
	 */
	async pressTab(): Promise<void> {
		const webkitOnMac =
			this.page.context().browser()?.browserType().name() === 'webkit' && process.platform === 'darwin';
		await this.page.keyboard.press(webkitOnMac ? 'Alt+Tab' : 'Tab');
	}

	/** Activates the focused element with Enter, as a keyboard user would. */
	async activateFocused(): Promise<void> {
		await this.page.keyboard.press('Enter');
	}

	/**
	 * Elements Tab must reach: links, form controls, and anything with tabindex ≥ 0 that
	 * is visible and not inert. A floor, not the full list: browsers also stop on scroll
	 * containers, media controls, and iframes, so specs check every one of these is
	 * visited, not that nothing else is.
	 */
	async expectedTabStops(): Promise<{ domIndex: number; id: string }[]> {
		return this.page.evaluate(() => {
			// Labels are for failure messages only; tests compare `domIndex`.
			const label = (el: Element) => {
				const href = el.getAttribute('href');
				const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().replace(/\s+/g, ' ');
				return `${el.tagName.toLowerCase()}${href ? ` ${href}` : ''} "${text.slice(0, 60)}"`;
			};
			const all = [...document.querySelectorAll('*')];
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
				.map((el) => ({ domIndex: all.indexOf(el), id: label(el) }));
		});
	}

	/** How many elements use a positive tabindex (which overrides the logical order). */
	async positiveTabindexCount(): Promise<number> {
		return this.page.evaluate(
			() => [...document.querySelectorAll('[tabindex]')].filter((el) => (el as HTMLElement).tabIndex > 0).length,
		);
	}

	/**
	 * Presses Tab from the top of the page until focus leaves it, recording every stop.
	 * Reaching `maxStops` without leaving means a keyboard trap (`leftPage: false`).
	 * Each stop carries the element's resting outline/box-shadow, captured before any
	 * focus, so a test can tell whether focus visibly changed anything.
	 */
	async tabThroughPage(maxStops = 200): Promise<{ stops: FocusState[]; leftPage: boolean }> {
		const resting = await this.page.evaluate(() =>
			[...document.querySelectorAll('*')].map((el) => {
				const style = getComputedStyle(el);
				return {
					outlineSignature: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
					boxShadow: style.boxShadow,
				};
			}),
		);
		const stops: FocusState[] = [];
		for (let i = 0; i < maxStops; i++) {
			await this.pressTab();
			const snapshot = await this.focusSnapshot();
			if (!snapshot) return { stops, leftPage: true };
			stops.push({ ...snapshot, resting: resting[snapshot.domIndex] });
		}
		return { stops, leftPage: false };
	}

	/** What has focus and how its focus indicator is drawn; `null` if nothing does. */
	async focusSnapshot(): Promise<Omit<FocusState, 'resting'> | null> {
		return this.page.evaluate(() => {
			const el = document.activeElement;
			if (!el || el === document.body) return null;

			// Labels are for failure messages only; tests compare `domIndex`.
			const label = (node: Element) => {
				const href = node.getAttribute('href');
				const text = (node.getAttribute('aria-label') ?? node.textContent ?? '').trim().replace(/\s+/g, ' ');
				return `${node.tagName.toLowerCase()}${href ? ` ${href}` : ''} "${text.slice(0, 60)}"`;
			};
			// Any CSS color (including oklch) → sRGB + alpha via a 1px canvas.
			const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			const toRgba = (css: string): [number, number, number, number] | null => {
				if (!ctx) return null;
				ctx.clearRect(0, 0, 1, 1);
				ctx.fillStyle = css;
				ctx.fillRect(0, 0, 1, 1);
				const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
				return [r, g, b, a / 255];
			};
			// The outline is drawn outside the element, against its ancestors' backgrounds:
			// collect them nearest first until one is opaque (semi-transparent ones blend).
			const backdropLayers: [number, number, number, number][] = [];
			for (let node = el.parentElement; node; node = node.parentElement) {
				const layer = toRgba(getComputedStyle(node).backgroundColor);
				if (!layer || layer[3] === 0) continue;
				backdropLayers.push(layer);
				if (layer[3] >= 1) break;
			}

			const style = getComputedStyle(el);
			return {
				id: label(el),
				domIndex: [...document.querySelectorAll('*')].indexOf(el),
				outline: {
					style: style.outlineStyle,
					widthPx: parseFloat(style.outlineWidth) || 0,
					color: toRgba(style.outlineColor),
					signature: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
				},
				boxShadow: style.boxShadow,
				backdropLayers,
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
				...[...document.querySelectorAll('img[src], script[src], source[src]')].map(
					(el) => el.getAttribute('src') ?? '',
				),
				...[...document.querySelectorAll('link[href]')]
					// canonical points at the production domain, not this server.
					.filter((el) => el.getAttribute('rel') !== 'canonical')
					.map((el) => el.getAttribute('href') ?? ''),
			],
			srcsets: [...document.querySelectorAll('[srcset]')].map((el) => el.getAttribute('srcset') ?? ''),
		}));
	}

	/** Every element id on the page: the targets `#fragment` links can point at. */
	async elementIds(): Promise<string[]> {
		return this.page.evaluate(() => [...document.querySelectorAll('[id]')].map((el) => el.id));
	}

	/** Heading levels inside `main`, in document order, e.g. `[1, 2, 3, 2]`. */
	async headingLevels(): Promise<number[]> {
		return this.main
			.getByRole('heading')
			.evaluateAll((headings) => headings.map((h) => Number(h.getAttribute('aria-level') ?? h.tagName[1])));
	}

	/**
	 * How far an image is stretched past the file the browser chose from its `srcset`, in
	 * device pixels (0 or less = sharp). `naturalWidth` can't tell: with a `srcset` it's
	 * adjusted by `sizes`, so the chosen file is loaded again by itself and measured.
	 */
	async imageUpscaling(image: Locator): Promise<number> {
		return image.evaluate(async (el: HTMLImageElement) => {
			await el.decode();
			const file = new Image();
			file.src = el.currentSrc;
			await file.decode();
			return el.getBoundingClientRect().width * devicePixelRatio - file.naturalWidth;
		});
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
