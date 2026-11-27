import { describe, expect, it } from 'vitest';

import { classifyLink, parseSrcset } from '../../tests/e2e/support/links';

// Build order step 8 (section 8): the link checker's pure logic, test-first. The crawler
// (tests/e2e/links.spec.ts) uses these to decide what to follow, what to fetch, and what
// to skip.

const origin = 'http://localhost:4322';
const onPage = `${origin}/projects`;

describe('classifyLink', () => {
	it('treats a root-relative href as internal, keeping path and fragment separate', () => {
		expect(classifyLink('/about#bio', onPage, origin)).toEqual({ kind: 'internal', path: '/about', hash: 'bio' });
	});

	it('resolves a relative href against the current page', () => {
		expect(classifyLink('how-this-site-is-tested', `${origin}/projects/`, origin)).toEqual({
			kind: 'internal',
			path: '/projects/how-this-site-is-tested',
			hash: '',
		});
	});

	it('treats a same-page fragment as internal to the current page', () => {
		expect(classifyLink('#main-content', onPage, origin)).toEqual({
			kind: 'internal',
			path: '/projects',
			hash: 'main-content',
		});
	});

	it('drops the query string from internal paths', () => {
		expect(classifyLink('/about?ref=nav', onPage, origin)).toEqual({ kind: 'internal', path: '/about', hash: '' });
	});

	it('treats an absolute URL on the same origin as internal', () => {
		expect(classifyLink(`${origin}/contact`, onPage, origin)).toEqual({
			kind: 'internal',
			path: '/contact',
			hash: '',
		});
	});

	it('treats other http(s) origins as external, without the fragment', () => {
		expect(classifyLink('https://github.com/someone#readme', onPage, origin)).toEqual({
			kind: 'external',
			url: 'https://github.com/someone',
		});
	});

	it.each(['mailto:someone@example.com', 'tel:+15555550100', 'javascript:void(0)', 'data:text/plain,hi'])(
		'skips non-navigable scheme %s',
		(href) => {
			expect(classifyLink(href, onPage, origin)).toMatchObject({ kind: 'skip' });
		},
	);

	it('skips an href that is not a valid URL', () => {
		expect(classifyLink('http://[broken', onPage, origin)).toMatchObject({ kind: 'skip' });
	});

	it('keeps a malformed percent-encoded fragment as-is instead of throwing', () => {
		expect(classifyLink('#100%-coverage', onPage, origin)).toEqual({
			kind: 'internal',
			path: '/projects',
			hash: '100%-coverage',
		});
	});

	it('skips an empty href', () => {
		expect(classifyLink('', onPage, origin)).toMatchObject({ kind: 'skip' });
	});
});

describe('parseSrcset', () => {
	it('returns each candidate URL without its descriptor', () => {
		expect(parseSrcset('/a-400.webp 400w, /a-800.webp 800w,/a-1200.webp 1200w')).toEqual([
			'/a-400.webp',
			'/a-800.webp',
			'/a-1200.webp',
		]);
	});

	it('handles density descriptors and a bare URL', () => {
		expect(parseSrcset('/icon.png, /icon@2x.png 2x')).toEqual(['/icon.png', '/icon@2x.png']);
	});

	it('returns nothing for an empty srcset', () => {
		expect(parseSrcset('  ')).toEqual([]);
	});
});
