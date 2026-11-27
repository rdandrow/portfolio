import { readdirSync, readFileSync } from 'node:fs';

import { site } from '../../../src/lib/site';

// Test data: the site's routes and expected page facts, derived from the source of truth
// (src/lib/site.ts and src/content/projects/) so a new page or case study is covered
// automatically and specs never hardcode copy.

const contentDir = new URL('../../../src/content/projects/', import.meta.url);

/** Reads one top-level scalar from a frontmatter block (enough for our flat fields). */
function frontmatterValue(frontmatter: string, key: string): string | undefined {
	const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
	return match?.[1].trim().replace(/^(["'])(.*)\1$/, '$2');
}

export interface CaseStudyData {
	slug: string;
	route: string;
	title: string;
	featured: boolean;
	coverAlt?: string;
}

export const caseStudies: CaseStudyData[] = readdirSync(contentDir)
	.filter((file) => file.endsWith('.md'))
	.sort()
	.map((file) => {
		const frontmatter = readFileSync(new URL(file, contentDir), 'utf8').split(/^---$/m)[1] ?? '';
		const slug = file.replace(/\.md$/, '');
		const coverBlock = frontmatter.match(/^cover:\n((?:[ \t]+.+\n?)+)/m)?.[1];
		return {
			slug,
			route: `/projects/${slug}`,
			title: frontmatterValue(frontmatter, 'title') ?? slug,
			featured: frontmatterValue(frontmatter, 'featured') === 'true',
			coverAlt: coverBlock ? frontmatterValue(coverBlock.replace(/^[ \t]+/gm, ''), 'alt') : undefined,
		};
	});

export const caseStudyRoutes = caseStudies.map((study) => study.route);

/** The home page shows at most this many featured case studies (src/pages/index.astro). */
export const maxFeaturedOnHome = 3;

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

/** Absolute canonical URL for a route, matching the site's no-trailing-slash format. */
export function canonicalFor(route: string): string {
	return route === '/' ? `${site.url}/` : `${site.url}${route}`;
}
