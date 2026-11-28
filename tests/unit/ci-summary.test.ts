import { describe, expect, it } from 'vitest';

import {
	coverageSummaryMarkdown,
	lighthouseSummaryMarkdown,
	type LhciManifestEntry,
} from '../../scripts/lib/ci-summary';

const run = (url: string, isRepresentativeRun: boolean, scores: Partial<Record<string, number | null>>) =>
	({
		url,
		isRepresentativeRun,
		htmlPath: '/x.html',
		jsonPath: '/x.json',
		summary: { performance: 1, accessibility: 1, 'best-practices': 1, seo: 1, ...scores },
	}) as LhciManifestEntry;

describe('lighthouseSummaryMarkdown', () => {
	it('tabulates only the representative run for each URL, as 0-100 scores, sorted by path', () => {
		const md = lighthouseSummaryMarkdown([
			run('http://localhost:4323/projects', false, { performance: 0.5 }),
			run('http://localhost:4323/projects', true, { performance: 0.97, seo: 0.92 }),
			run('http://localhost:4323/', true, {}),
		]);

		expect(md).toBe(
			[
				'### Lighthouse (mobile, representative run per page)',
				'',
				'| Page | Performance | Accessibility | Best practices | SEO |',
				'| --- | --- | --- | --- | --- |',
				'| `/` | 100 | 100 | 100 | 100 |',
				'| `/projects` | 97 | 100 | 100 | 92 |',
				'',
				'Budgets are asserted on the median of each category across runs; see `lighthouserc.cjs`. `/404` is',
				'`noindex` by design, so its SEO category is not asserted (its individual SEO audits are).',
				'',
			].join('\n'),
		);
	});

	it('rounds scores and shows a missing or null category as a dash', () => {
		const md = lighthouseSummaryMarkdown([run('http://localhost:4323/about', true, { performance: 0.896, seo: null })]);

		expect(md).toContain('| `/about` | 90 | 100 | 100 | – |');
	});

	it('says so instead of printing an empty table when there are no runs', () => {
		expect(lighthouseSummaryMarkdown([])).toContain('No Lighthouse results found.');
		expect(lighthouseSummaryMarkdown([run('http://localhost:4323/', false, {})])).toContain(
			'No Lighthouse results found.',
		);
	});
});

describe('coverageSummaryMarkdown', () => {
	it('reports the total percentage for each coverage metric', () => {
		const metric = (pct: number) => ({ total: 10, covered: 9, skipped: 0, pct });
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
});
