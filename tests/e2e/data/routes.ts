import { readdirSync, readFileSync } from 'node:fs';

import { parse as parseYaml } from 'yaml';

import { formatDate, statusLabel } from '../../../src/lib/format';
import type { ProjectStatus } from '../../../src/lib/project-schema';
import { howBuiltSectionId } from '../../../src/lib/projects';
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
	order?: number;
	coverAlt?: string;
	tags: string[];
	/** The status as pages show it ("In progress"), from the site's own helper. */
	statusLabel: string;
	/** The line above the title, as the page shows it: role, status, start date, and any updated date. */
	detailsText: string;
	/** `["Figures as of December 12, 2026."]` when the study has figures and an updated date, else empty. */
	figuresDateTexts: string[];
	/** Key figures, in frontmatter order. Empty when the study has none. */
	stats: { value: string; label: string }[];
}

interface Frontmatter {
	title?: unknown;
	date?: unknown;
	order?: unknown;
	cover?: { alt?: unknown };
	tags?: unknown;
	status?: unknown;
	role?: unknown;
	updated?: unknown;
	stats?: unknown;
}

function readStats(stats: unknown): CaseStudyData['stats'] {
	if (!Array.isArray(stats)) return [];
	return stats.map((stat: { value?: unknown; label?: unknown }) => ({
		value: String(stat.value).trim(),
		label: String(stat.label).trim(),
	}));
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
		const updated = data.updated === undefined ? undefined : new Date(data.updated as string | number | Date);
		const stats = readStats(data.stats);
		return {
			slug,
			route: `/projects/${slug}`,
			title: String(data.title ?? slug),
			// Same coercion as the content schema (`z.coerce.date()`).
			date: new Date(data.date as string | number | Date),
			order: typeof data.order === 'number' ? data.order : undefined,
			coverAlt: typeof data.cover?.alt === 'string' ? data.cover.alt.trim() : undefined,
			tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
			statusLabel: statusLabel(data.status as ProjectStatus),
			detailsText: [
				String(data.role),
				statusLabel(data.status as ProjectStatus),
				`Started ${formatDate(new Date(data.date as string | number | Date))}`,
				...(updated ? [`Updated ${formatDate(updated)}`] : []),
			].join(' · '),
			figuresDateTexts: updated && stats.length > 0 ? [`Figures as of ${formatDate(updated)}.`] : [],
			stats,
		};
	});

export const caseStudyRoutes = caseStudies.map((study) => study.route);

/**
 * The projects index order: studies with an `order` first (lowest first), then the rest,
 * newest first; a tie in `order` is also newest first.
 */
export const expectedListingOrder = caseStudies.toSorted(
	(a, b) =>
		(a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) || b.date.getTime() - a.date.getTime(),
);

/** Where every case study points for how the projects are built: a section of the projects page. */
export const howBuiltHref = `/projects#${howBuiltSectionId}`;

/** The case study the home page highlights: how this site is tested. */
export const testingCaseStudyRoute = '/projects/how-this-site-is-tested';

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
