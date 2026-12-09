import { describe, expect, it } from 'vitest';

import { buildMeta, buildPersonJsonLd, buildRobotsTxt, canonicalUrl, serializeJsonLd } from '../../src/lib/seo';

// Build order step 6 (section 8): the SEO meta builder is a pure function that returns
// each page's title, description, canonical URL, and Open Graph fields — written
// test-first.

const site = new URL('https://example.com');

const base = {
	site,
	siteName: 'Jane Doe',
	defaultTitle: 'Jane Doe — QA Automation Engineer',
	description: 'A page description.',
	path: '/about',
	defaultImage: { src: '/og-default.png', width: 1200, height: 630, alt: 'Jane Doe — QA Automation Engineer' },
};

describe('canonicalUrl', () => {
	it('resolves a path against the site origin', () => {
		expect(canonicalUrl('/about', site)).toBe('https://example.com/about');
	});

	it('strips a trailing slash so it matches the served URL', () => {
		expect(canonicalUrl('/projects/', site)).toBe('https://example.com/projects');
	});

	it('keeps the root as a single slash', () => {
		expect(canonicalUrl('/', site)).toBe('https://example.com/');
	});

	it('drops any query string or fragment', () => {
		expect(canonicalUrl('/about?utm_source=x#bio', site)).toBe('https://example.com/about');
	});

	it('strips a .html extension left over from the file build format', () => {
		expect(canonicalUrl('/about.html', site)).toBe('https://example.com/about');
	});
});

describe('buildMeta', () => {
	it('suffixes the page title with the site name', () => {
		expect(buildMeta({ ...base, title: 'About' }).title).toBe('About — Jane Doe');
	});

	it('uses the default title when the page has none (home page)', () => {
		expect(buildMeta({ ...base, path: '/' }).title).toBe('Jane Doe — QA Automation Engineer');
	});

	it('returns the description and an absolute canonical URL', () => {
		const meta = buildMeta({ ...base, title: 'About' });
		expect(meta.description).toBe('A page description.');
		expect(meta.canonical).toBe('https://example.com/about');
	});

	it('fills Open Graph fields from the page, with an absolute default image', () => {
		const { openGraph } = buildMeta({ ...base, title: 'About' });
		expect(openGraph).toEqual({
			title: 'About — Jane Doe',
			description: 'A page description.',
			url: 'https://example.com/about',
			type: 'website',
			siteName: 'Jane Doe',
			locale: 'en_US',
			image: {
				url: 'https://example.com/og-default.png',
				width: 1200,
				height: 630,
				alt: 'Jane Doe — QA Automation Engineer',
			},
		});
	});

	it('uses the article type when asked (case studies)', () => {
		expect(buildMeta({ ...base, title: 'Case', type: 'article' }).openGraph.type).toBe('article');
	});

	it('uses a large-image Twitter card', () => {
		expect(buildMeta({ ...base, title: 'About' }).twitter.card).toBe('summary_large_image');
	});

	it('marks noindex pages and omits their canonical URL (404)', () => {
		const meta = buildMeta({ ...base, title: 'Page not found', noindex: true });
		expect(meta.noindex).toBe(true);
		expect(meta.canonical).toBeUndefined();
	});

	it('indexes pages by default', () => {
		expect(buildMeta({ ...base, title: 'About' }).noindex).toBe(false);
	});

	it('rejects an empty description so no page ships without one', () => {
		expect(() => buildMeta({ ...base, title: 'About', description: '  ' })).toThrow(/description/);
	});

	it('rejects an empty title', () => {
		expect(() => buildMeta({ ...base, title: '' })).toThrow(/title/);
	});
});

describe('buildRobotsTxt', () => {
	it('allows all crawlers and points to the absolute sitemap index', () => {
		expect(buildRobotsTxt(site)).toBe('User-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap-index.xml\n');
	});
});

// Section 5.4 (optional): JSON-LD `Person` markup on the home page.
describe('buildPersonJsonLd', () => {
	const person = {
		site,
		name: 'Jane Doe',
		jobTitle: 'QA Automation Engineer',
		sameAs: ['https://github.com/janedoe', 'https://www.linkedin.com/in/janedoe/'],
	};

	it('describes the site owner as a schema.org Person at the canonical home URL', () => {
		expect(buildPersonJsonLd(person)).toEqual({
			'@context': 'https://schema.org',
			'@type': 'Person',
			name: 'Jane Doe',
			jobTitle: 'QA Automation Engineer',
			url: 'https://example.com/',
			sameAs: ['https://github.com/janedoe', 'https://www.linkedin.com/in/janedoe/'],
		});
	});

	it('omits sameAs when there are no profiles', () => {
		expect(buildPersonJsonLd({ ...person, sameAs: [] })).not.toHaveProperty('sameAs');
	});

	it('rejects an empty name', () => {
		expect(() => buildPersonJsonLd({ ...person, name: ' ' })).toThrow(/name/);
	});

	it('rejects an empty job title', () => {
		expect(() => buildPersonJsonLd({ ...person, jobTitle: '' })).toThrow(/jobTitle/);
	});
});

describe('serializeJsonLd', () => {
	it('round-trips as JSON', () => {
		const data = { '@type': 'Person', name: 'Jane Doe' };
		expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
	});

	it('escapes < so a value cannot close the script element', () => {
		const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
		expect(out).not.toContain('<');
		expect(JSON.parse(out)).toEqual({ name: '</script><script>alert(1)</script>' });
	});
});
