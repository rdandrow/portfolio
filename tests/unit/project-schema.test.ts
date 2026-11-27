import { describe, expect, it } from 'vitest';

import { projectSchema } from '../../src/lib/project-schema';

// Build order step 5 (section 8): write failing Vitest tests first for the case study
// content schema (section 5.2) before defining it — invalid frontmatter is rejected and
// valid entries load.

const validEntry = {
	title: 'How This Site Is Tested',
	summary: 'The risk-based test strategy behind this site.',
	date: '2026-11-23',
	role: 'QA Automation Engineer',
	tags: ['playwright', 'accessibility', 'ci'],
	status: 'in-progress',
	featured: true,
};

describe('project schema', () => {
	it('accepts a valid case study entry', () => {
		const result = projectSchema.safeParse(validEntry);
		expect(result.success).toBe(true);
	});

	it('accepts optional links and a cover image', () => {
		const result = projectSchema.safeParse({
			...validEntry,
			links: { repo: 'https://github.com/example/example', demo: 'https://example.com' },
			cover: '/images/how-this-site-is-tested.png',
		});
		expect(result.success).toBe(true);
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

	it('rejects a non-boolean featured flag', () => {
		const result = projectSchema.safeParse({ ...validEntry, featured: 'yes' });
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
});
