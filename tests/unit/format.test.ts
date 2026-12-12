import { describe, expect, it } from 'vitest';

import { formatDate, initials, statusLabel, toIsoDate } from '../../src/lib/format';
import { projectStatuses } from '../../src/lib/project-schema';

// Section 6: small utilities (date formatting) are written test-first.
// Frontmatter dates like `2026-11-23` parse as UTC midnight, so formatting in the
// build machine's local timezone would show the previous day west of UTC.

describe('formatDate', () => {
	it('formats a date as a readable US-English string', () => {
		expect(formatDate(new Date('2026-11-23'))).toBe('November 23, 2026');
	});

	it('does not shift the day for UTC-midnight frontmatter dates', () => {
		expect(formatDate(new Date('2026-01-01'))).toBe('January 1, 2026');
	});
});

describe('toIsoDate', () => {
	it('returns a YYYY-MM-DD string for a <time datetime> attribute', () => {
		expect(toIsoDate(new Date('2026-11-23'))).toBe('2026-11-23');
	});
});

describe('initials', () => {
	it('takes the first letter of each word, capitalized', () => {
		expect(initials('ada lovelace')).toBe('AL');
	});

	it('ignores extra spaces', () => {
		expect(initials('  Ada   Lovelace ')).toBe('AL');
	});
});

// Frontmatter stores a status as an identifier; pages show it in a reader's words.
describe('statusLabel', () => {
	it.each([
		['shipped', 'Shipped'],
		['in-progress', 'In progress'],
		['concept', 'Concept'],
	] as const)('shows %s as "%s"', (status, label) => {
		expect(statusLabel(status)).toBe(label);
	});

	it('has wording for every status the schema allows', () => {
		for (const status of projectStatuses) {
			expect(statusLabel(status)).toMatch(/^[A-Z][a-z]+( [a-z]+)*$/);
		}
	});
});
