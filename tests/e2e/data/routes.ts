import { readdirSync, readFileSync } from 'node:fs';

import { parse as parseYaml } from 'yaml';

import { canonicalUrl } from '../../../src/lib/seo';
import { site } from '../../../src/lib/site';

// Test data: the site's routes and expected page facts, derived from the source of truth
// (src/lib/site.ts and src/content/projects/) so a new page or case study is covered
// automatically and specs never hardcode copy.

const contentDir = new URL('../../../src/content/projects/', import.meta.url);

export interface CaseStudyData {
	slug: string;
	route: string;
	title: string;
	date: Date;
	featured: boolean;
	coverAlt?: string;
}

interface Frontmatter {
	title?: unknown;
	date?: unknown;
	featured?: unknown;
	cover?: { alt?: unknown };
}

/** Parses a Markdown file's YAML frontmatter with a real YAML parser (quotes, escapes, block scalars, flow maps). */
function readFrontmatter(file: string): Frontmatter {
	const source = readFileSync(new URL(file, contentDir), 'utf8');
	const block = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
	if (block === undefined) throw new Error(`${file}: no frontmatter block`);
	return (parseYaml(block) ?? {}) as Frontmatter;
}

export const caseStudies: CaseStudyData[] = readdirSync(contentDir)
	.filter((file) => file.endsWith('.md'))
	.sort()
	.map((file) => {
		const data = readFrontmatter(file);
		const slug = file.replace(/\.md$/, '');
		return {
			slug,
			route: `/projects/${slug}`,
			title: String(data.title ?? slug),
			// Same coercion as the content schema (`z.coerce.date()`).
			date: new Date(data.date as string | number | Date),
			featured: data.featured === true,
			coverAlt: typeof data.cover?.alt === 'string' ? data.cover.alt.trim() : undefined,
		};
	});

export const caseStudyRoutes = caseStudies.map((study) => study.route);

/** The home page shows at most this many featured case studies (src/pages/index.astro). */
export const maxFeaturedOnHome = 3;

/** Case studies the home page should list as featured, newest first. */
export const expectedFeatured = caseStudies
	.filter((study) => study.featured)
	.toSorted((a, b) => b.date.getTime() - a.date.getTime())
	.slice(0, maxFeaturedOnHome);

/** Expected `<title>` for every indexable page. */
export const pageTitles: Record<string, string> = {
	'/': `${site.name} — ${site.role}`,
	'/projects': `Projects — ${site.name}`,
	'/about': `About — ${site.name}`,
	'/contact': `Contact — ${site.name}`,
	...Object.fromEntries(caseStudies.map((study) => [study.route, `${study.title} — ${site.name}`])),
};

export const staticRoutes = ['/', '/projects', '/about', '/contact'];

/** Every indexable page. */
export const pageRoutes = [...staticRoutes, ...caseStudyRoutes];

/** Any path that doesn't exist, which serves the 404 page. */
export const notFoundRoute = '/this-route-does-not-exist';

/** Every page a visitor can land on: indexable pages plus the 404 page. */
export const allRoutes = [...pageRoutes, notFoundRoute];

/** Absolute canonical URL for a route, using the site's own helper (src/lib/seo.ts). */
export function canonicalFor(route: string): string {
	return canonicalUrl(route, new URL(site.url));
}
