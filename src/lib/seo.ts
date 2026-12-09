import { normalizePathname } from './url';

// Pure SEO helpers (handoff sections 5.4 and 6). BaseLayout renders the result; unit
// tests in tests/unit/seo.test.ts pin the behavior.

export interface MetaImage {
	src: string;
	width: number;
	height: number;
	alt: string;
}

export interface MetaInput {
	site: URL;
	siteName: string;
	/** Used when `title` is omitted (the home page). */
	defaultTitle: string;
	/** Page title without the site-name suffix. Omit on the home page. */
	title?: string;
	description: string;
	/** The page's pathname, e.g. `Astro.url.pathname`. */
	path: string;
	defaultImage: MetaImage;
	image?: MetaImage;
	type?: 'website' | 'article';
	/** Exclude from search results; also drops the canonical URL (e.g. the 404 page). */
	noindex?: boolean;
}

export interface PageMeta {
	title: string;
	description: string;
	canonical?: string;
	noindex: boolean;
	openGraph: {
		title: string;
		description: string;
		url: string;
		type: 'website' | 'article';
		siteName: string;
		locale: string;
		image: { url: string; width: number; height: number; alt: string };
	};
	twitter: { card: 'summary_large_image' };
}

/**
 * Absolute URL for a page, matching how the site is served (`build.format: 'file'`,
 * `trailingSlash: 'never'`): no trailing slash except the root, no `.html`, no query
 * string or fragment.
 */
export function canonicalUrl(path: string, site: URL): string {
	return new URL(normalizePathname(new URL(path, site).pathname), site.origin).href;
}

export function buildMeta(input: MetaInput): PageMeta {
	if (input.title !== undefined && input.title.trim() === '') {
		throw new Error('buildMeta: page title must not be empty');
	}
	if (input.description.trim() === '') {
		throw new Error(`buildMeta: description must not be empty (page: ${input.path})`);
	}

	const title = input.title === undefined ? input.defaultTitle : `${input.title} — ${input.siteName}`;
	const url = canonicalUrl(input.path, input.site);
	const image = input.image ?? input.defaultImage;
	const noindex = input.noindex ?? false;

	return {
		title,
		description: input.description,
		canonical: noindex ? undefined : url,
		noindex,
		openGraph: {
			title,
			description: input.description,
			url,
			type: input.type ?? 'website',
			siteName: input.siteName,
			locale: 'en_US',
			image: {
				url: new URL(image.src, input.site).href,
				width: image.width,
				height: image.height,
				alt: image.alt,
			},
		},
		twitter: { card: 'summary_large_image' },
	};
}

export interface PersonInput {
	site: URL;
	name: string;
	jobTitle: string;
	/** Profile URLs that identify the same person (GitHub, LinkedIn). */
	sameAs: readonly string[];
}

/** schema.org `Person` for the home page (section 5.4, optional). */
export function buildPersonJsonLd(input: PersonInput): Record<string, unknown> {
	if (input.name.trim() === '') {
		throw new Error('buildPersonJsonLd: name must not be empty');
	}
	if (input.jobTitle.trim() === '') {
		throw new Error('buildPersonJsonLd: jobTitle must not be empty');
	}
	return {
		'@context': 'https://schema.org',
		'@type': 'Person',
		name: input.name,
		jobTitle: input.jobTitle,
		url: canonicalUrl('/', input.site),
		...(input.sameAs.length > 0 && { sameAs: [...input.sameAs] }),
	};
}

/**
 * JSON for an inline `<script type="application/ld+json">`. Every `<` becomes the JSON
 * escape `\u003c` (still valid JSON) so no value can close the script element early.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildRobotsTxt(site: URL): string {
	const sitemap = new URL('/sitemap-index.xml', site).href;
	return `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`;
}
