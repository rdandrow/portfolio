import { readdirSync, readFileSync } from 'node:fs';

// Single list of the site's routes for every e2e suite. Case studies are read from the
// content folder, so a new Markdown file is covered automatically.

const contentDir = new URL('../../src/content/projects/', import.meta.url);

export const caseStudies = readdirSync(contentDir)
	.filter((file) => file.endsWith('.md'))
	.sort()
	.map((file) => {
		const frontmatter = readFileSync(new URL(file, contentDir), 'utf8').split(/^---$/m)[1] ?? '';
		return {
			route: `/projects/${file.replace(/\.md$/, '')}`,
			hasCover: /^cover:/m.test(frontmatter),
		};
	});

export const caseStudyRoutes = caseStudies.map((study) => study.route);

export const staticRoutes = ['/', '/projects', '/about', '/contact'];

/** Every indexable page. */
export const pageRoutes = [...staticRoutes, ...caseStudyRoutes];

/** Any path that doesn't exist, which serves the 404 page. */
export const notFoundRoute = '/this-route-does-not-exist';
