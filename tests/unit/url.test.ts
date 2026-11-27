import { describe, expect, it } from 'vitest';

import { isCurrentPage, normalizePathname } from '../../src/lib/url';

// With `build.format: 'file'`, Astro.url.pathname is `/about.html` at build time but
// `/about` in dev, so comparisons must normalize first (regression: the header lost
// aria-current in production builds).

describe('normalizePathname', () => {
	it.each([
		['/about.html', '/about'],
		['/about/', '/about'],
		['/about', '/about'],
		['/index.html', '/'],
		['/projects/index.html', '/projects'],
		['/', '/'],
		['', '/'],
	])('%s → %s', (input, expected) => {
		expect(normalizePathname(input)).toBe(expected);
	});
});

describe('isCurrentPage', () => {
	it('matches a build-time .html pathname to its link', () => {
		expect(isCurrentPage('/about.html', '/about')).toBe(true);
	});

	it('matches the home page in dev and build forms', () => {
		expect(isCurrentPage('/', '/')).toBe(true);
		expect(isCurrentPage('/index.html', '/')).toBe(true);
	});

	it('does not treat a child page as the section page', () => {
		expect(isCurrentPage('/projects/some-study.html', '/projects')).toBe(false);
	});

	it('does not match a different page', () => {
		expect(isCurrentPage('/contact.html', '/about')).toBe(false);
	});
});
