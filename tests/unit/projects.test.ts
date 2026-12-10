import { describe, expect, it } from 'vitest';

import { filterByStatus, filterByTag, sortByDate, sortForListing } from '../../src/lib/projects';
import type { ProjectEntry } from '../../src/lib/projects';

// Build order step 5 (section 8): write failing Vitest tests first for the project
// helpers (sorting by date, filtering by tag and status) before
// implementing them.

function makeEntry(overrides: Partial<ProjectEntry['data']> & { id?: string }): ProjectEntry {
	const { id = 'entry', ...data } = overrides;
	return {
		id,
		data: {
			title: id,
			summary: 'Summary',
			date: new Date('2026-01-01'),
			role: 'QA Automation Engineer',
			tags: [],
			status: 'concept',
			...data,
		},
	};
}

describe('sortByDate', () => {
	it('orders entries from most to least recent without mutating the input', () => {
		const oldest = makeEntry({ id: 'oldest', date: new Date('2024-01-01') });
		const newest = makeEntry({ id: 'newest', date: new Date('2026-06-01') });
		const middle = makeEntry({ id: 'middle', date: new Date('2025-01-01') });
		const entries = [oldest, newest, middle];

		const sorted = sortByDate(entries);

		expect(sorted.map((entry) => entry.id)).toEqual(['newest', 'middle', 'oldest']);
		expect(entries.map((entry) => entry.id)).toEqual(['oldest', 'newest', 'middle']);
	});
});

describe('filterByTag', () => {
	it('keeps only entries that include the given tag', () => {
		const withTag = makeEntry({ id: 'with-tag', tags: ['playwright', 'ci'] });
		const withoutTag = makeEntry({ id: 'without-tag', tags: ['accessibility'] });

		expect(filterByTag([withTag, withoutTag], 'playwright')).toEqual([withTag]);
	});
});

describe('filterByStatus', () => {
	it('keeps only entries matching the given status', () => {
		const shipped = makeEntry({ id: 'shipped', status: 'shipped' });
		const concept = makeEntry({ id: 'concept', status: 'concept' });

		expect(filterByStatus([shipped, concept], 'shipped')).toEqual([shipped]);
	});
});

describe('sortForListing', () => {
	it('puts ordered entries first, lowest order first, then the rest newest first', () => {
		const pinnedSecond = makeEntry({ id: 'pinned-second', order: 2, date: new Date('2026-06-01') });
		const pinnedFirst = makeEntry({ id: 'pinned-first', order: 1, date: new Date('2024-01-01') });
		const newest = makeEntry({ id: 'newest', date: new Date('2026-12-01') });
		const oldest = makeEntry({ id: 'oldest', date: new Date('2023-01-01') });
		const entries = [oldest, pinnedSecond, newest, pinnedFirst];

		const sorted = sortForListing(entries);

		expect(sorted.map((entry) => entry.id)).toEqual(['pinned-first', 'pinned-second', 'newest', 'oldest']);
		expect(entries.map((entry) => entry.id)).toEqual(['oldest', 'pinned-second', 'newest', 'pinned-first']);
	});

	it('breaks a tie in order by date, newest first', () => {
		const older = makeEntry({ id: 'older', order: 1, date: new Date('2024-01-01') });
		const newer = makeEntry({ id: 'newer', order: 1, date: new Date('2026-01-01') });

		expect(sortForListing([older, newer]).map((entry) => entry.id)).toEqual(['newer', 'older']);
	});
});
