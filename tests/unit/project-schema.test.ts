import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';

import { createProjectSchema } from '../../src/lib/project-schema';

// Astro supplies a real `image()` helper (which resolves and validates the file) when it
// loads the collection; outside Astro a string stands in for the image reference.
const projectSchema = createProjectSchema(() => z.string());

// Build order step 5 (section 8): write failing Vitest tests first for the case study
// content schema (section 5.2) before defining it — invalid frontmatter is rejected and
// valid entries load.

const validEntry = {
	title: 'How this site is tested',
	summary: 'The risk-based test strategy behind this site.',
	date: '2026-11-23',
	role: 'QA Automation Engineer',
	tags: ['playwright', 'accessibility', 'ci'],
	status: 'in-progress',
};

describe('project schema', () => {
	it('accepts a valid case study entry', () => {
		const result = projectSchema.safeParse(validEntry);
		expect(result.success).toBe(true);
	});

	it('accepts optional links and a cover image with alt text', () => {
		const result = projectSchema.safeParse({
			...validEntry,
			links: { repo: 'https://github.com/example/example', demo: 'https://example.com' },
			cover: { src: './cover.png', alt: 'Test report dashboard showing 28 passing checks' },
		});
		expect(result.success).toBe(true);
	});

	// Section 5.3 / 7: images need descriptive alt text.
	it('rejects a cover image without alt text', () => {
		const result = projectSchema.safeParse({ ...validEntry, cover: { src: './cover.png' } });
		expect(result.success).toBe(false);
	});

	it('rejects a cover image with blank alt text', () => {
		const result = projectSchema.safeParse({
			...validEntry,
			cover: { src: './cover.png', alt: '   ' },
		});
		expect(result.success).toBe(false);
	});

	it('rejects a bare string cover (must be an object with alt text)', () => {
		const result = projectSchema.safeParse({ ...validEntry, cover: './cover.png' });
		expect(result.success).toBe(false);
	});

	it('rejects an entry missing required fields', () => {
		const result = projectSchema.safeParse({ title: 'Missing everything else' });
		expect(result.success).toBe(false);
	});

	it('rejects a status outside the allowed enum', () => {
		const result = projectSchema.safeParse({ ...validEntry, status: 'done' });
		expect(result.success).toBe(false);
	});

	it('rejects tags that are not an array of strings', () => {
		const result = projectSchema.safeParse({ ...validEntry, tags: 'playwright' });
		expect(result.success).toBe(false);
	});

	it('accepts an optional listing order (a positive whole number)', () => {
		const result = projectSchema.safeParse({ ...validEntry, order: 1 });
		expect(result.success).toBe(true);
		expect(result.data?.order).toBe(1);
	});

	it.each([0, -1, 1.5, '1'])('rejects a listing order of %j', (order) => {
		const result = projectSchema.safeParse({ ...validEntry, order });
		expect(result.success).toBe(false);
	});

	it('rejects links that are not http(s) URLs', () => {
		const result = projectSchema.safeParse({
			...validEntry,
			links: { repo: 'javascript:alert(1)' },
		});
		expect(result.success).toBe(false);
	});

	it('rejects an unparseable date', () => {
		const result = projectSchema.safeParse({ ...validEntry, date: 'not-a-date' });
		expect(result.success).toBe(false);
	});

	// The page header shows when a study's facts were last checked, and its key figures, so
	// the prose doesn't repeat counts that go stale.
	it('accepts the date the study was last updated', () => {
		const result = projectSchema.safeParse({ ...validEntry, updated: '2026-12-12' });
		expect(result.success).toBe(true);
		expect(result.data?.updated).toEqual(new Date('2026-12-12'));
	});

	it('accepts an update on the day the study is dated', () => {
		const result = projectSchema.safeParse({ ...validEntry, updated: validEntry.date });
		expect(result.success).toBe(true);
	});

	it('compares calendar days, so an update on the same day as a timed date is accepted', () => {
		const result = projectSchema.safeParse({
			...validEntry,
			date: '2026-12-12T09:00:00Z',
			updated: '2026-12-12',
		});
		expect(result.success).toBe(true);
	});

	it('rejects an update dated before the study itself', () => {
		const result = projectSchema.safeParse({ ...validEntry, updated: '2026-11-22' });
		expect(result.success).toBe(false);
	});

	it('rejects an unparseable updated date', () => {
		const result = projectSchema.safeParse({ ...validEntry, updated: 'last week' });
		expect(result.success).toBe(false);
	});

	it('accepts up to four key figures, each a value and a label', () => {
		const stats = [
			{ value: '832', label: 'unit and component tests' },
			{ value: '58', label: 'end-to-end tests' },
			{ value: '16', label: 'desktop-app tests' },
			{ value: '99%', label: 'statement coverage' },
		];
		const result = projectSchema.safeParse({ ...validEntry, stats });
		expect(result.success).toBe(true);
		expect(result.data?.stats).toEqual(stats);
	});

	it('rejects a fifth key figure', () => {
		const stats = Array.from({ length: 5 }, (_, index) => ({ value: String(index), label: 'tests' }));
		const result = projectSchema.safeParse({ ...validEntry, stats });
		expect(result.success).toBe(false);
	});

	it.each([
		{ value: '', label: 'tests' },
		{ value: '832', label: '   ' },
		{ value: 832, label: 'tests' },
		{ label: 'tests' },
	])('rejects the key figure %j', (stat) => {
		const result = projectSchema.safeParse({ ...validEntry, stats: [stat] });
		expect(result.success).toBe(false);
	});
});
