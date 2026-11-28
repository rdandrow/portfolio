import { describe, expect, it } from 'vitest';

import {
	coverageSummaryMarkdown,
	lighthouseSummaryMarkdown,
	type LhciManifestEntry,
} from '../../scripts/lib/ci-summary';

const run = (url: string, scores: Partial<Record<string, number | null>> = {}) =>
	({
		url,
		isRepresentativeRun: false,
		htmlPath: '/x.html',
		jsonPath: '/x.json',
		summary: { performance: 1, accessibility: 1, 'best-practices': 1, seo: 1, ...scores },
	}) as LhciManifestEntry;

describe('lighthouseSummaryMarkdown', () => {
	it('tabulates the median of each category per URL, as 0-100 scores, sorted by path', () => {
		const md = lighthouseSummaryMarkdown([
			run('http://localhost:4323/projects', { performance: 0.5, seo: 0.92 }),
			run('http://localhost:4323/projects', { performance: 0.97, seo: 0.99 }),
			run('http://localhost:4323/projects', { performance: 0.91, seo: 0.9 }),
			run('http://localhost:4323/'),
		]);

		expect(md).toBe(
			[
				'### Lighthouse (mobile, median of runs per page)',
				'',
				'| Page | Performance | Accessibility | Best practices | SEO |',
				'| --- | --- | --- | --- | --- |',
				'| `/` | 100 | 100 | 100 | 100 |',
				'| `/projects` | 91 | 100 | 100 | 92 |',
				'',
				'These are the medians the budgets are asserted on; see `lighthouserc.cjs`. `/404` is',
				'`noindex` by design, so its SEO category is not asserted (its individual SEO audits are).',
				'',
			].join('\n'),
		);
	});

	it('takes the median per category independently, not the scores of one run', () => {
		const md = lighthouseSummaryMarkdown([
			run('http://localhost:4323/', { performance: 0.93, seo: 0.9 }),
			run('http://localhost:4323/', { performance: 0.88, seo: 0.97 }),
			run('http://localhost:4323/', { performance: 0.91, seo: 0.95 }),
		]);

		expect(md).toContain('| `/` | 91 | 100 | 100 | 95 |');
	});

	it('averages the two middle runs for an even run count, as LHCI does', () => {
		const md = lighthouseSummaryMarkdown([
			run('http://localhost:4323/', { performance: 0.9 }),
			run('http://localhost:4323/', { performance: 0.95 }),
		]);

		expect(md).toContain('| `/` | 93 |');
	});

	it('rounds scores and ignores null runs, showing a dash when a category has no scores', () => {
		const md = lighthouseSummaryMarkdown([
			run('http://localhost:4323/about', { performance: 0.896, seo: null }),
			run('http://localhost:4323/about', { performance: null, seo: null }),
		]);

		expect(md).toContain('| `/about` | 90 | 100 | 100 | – |');
	});

	it('says so instead of printing an empty table when there are no runs', () => {
		expect(lighthouseSummaryMarkdown([])).toContain('No Lighthouse results found.');
	});
});

describe('coverageSummaryMarkdown', () => {
	it('reports the total percentage for each coverage metric', () => {
		const metric = (pct: number | 'Unknown') => ({ total: 10, covered: 9, skipped: 0, pct });
		const md = coverageSummaryMarkdown({
			total: { lines: metric(98.5), statements: metric(97), functions: metric(100), branches: metric(91.25) },
		});

		expect(md).toBe(
			[
				'### Unit test coverage (v8)',
				'',
				'| Lines | Statements | Functions | Branches |',
				'| --- | --- | --- | --- |',
				'| 98.5% | 97% | 100% | 91.25% |',
				'',
				'A guide, not a gate (section 6): no thresholds are enforced. Full report: the `coverage` artifact.',
				'',
			].join('\n'),
		);
	});

	it("shows istanbul's 'Unknown' (a metric with nothing to cover) without a percent sign", () => {
		const metric = (pct: number | 'Unknown') => ({ total: 0, covered: 0, skipped: 0, pct });
		const md = coverageSummaryMarkdown({
			total: { lines: metric(100), statements: metric(100), functions: metric(100), branches: metric('Unknown') },
		});

		expect(md).toContain('| 100% | 100% | 100% | Unknown |');
	});
});
