// Markdown for the GitHub Actions job summary (build order step 10), so a reviewer sees
// Lighthouse scores and coverage on the run page without downloading artifacts.
// Pure functions; scripts/ci-summary.ts does the file I/O.

/** One entry of `.lighthouseci/reports/manifest.json` (LHCI filesystem upload target). */
export interface LhciManifestEntry {
	url: string;
	/** LHCI marks the median run for each URL as representative. */
	isRepresentativeRun: boolean;
	htmlPath: string;
	jsonPath: string;
	summary: Record<string, number | null | undefined>;
}

/** The categories budgeted in lighthouserc.cjs, in display order. */
const CATEGORIES = [
	['performance', 'Performance'],
	['accessibility', 'Accessibility'],
	['best-practices', 'Best practices'],
	['seo', 'SEO'],
] as const;

const score = (value: number | null | undefined) => (typeof value === 'number' ? String(Math.round(value * 100)) : '–');

const row = (cells: string[]) => `| ${cells.join(' | ')} |`;

export function lighthouseSummaryMarkdown(manifest: LhciManifestEntry[]): string {
	const heading = '### Lighthouse (mobile, representative run per page)';
	const runs = manifest
		.filter((entry) => entry.isRepresentativeRun)
		.map((entry) => ({ path: new URL(entry.url).pathname, summary: entry.summary }))
		.sort((a, b) => a.path.localeCompare(b.path));

	if (runs.length === 0) return `${heading}\n\nNo Lighthouse results found.\n`;

	return [
		heading,
		'',
		row(['Page', ...CATEGORIES.map(([, label]) => label)]),
		row(['Page', ...CATEGORIES].map(() => '---')),
		...runs.map(({ path, summary }) => row([`\`${path}\``, ...CATEGORIES.map(([key]) => score(summary[key]))])),
		'',
		'Budgets are asserted on the median of each category across runs; see `lighthouserc.cjs`. `/404` is',
		'`noindex` by design, so its SEO category is not asserted (its individual SEO audits are).',
		'',
	].join('\n');
}

interface CoverageMetric {
	total: number;
	covered: number;
	skipped: number;
	pct: number;
}

/** The `total` block of Vitest's `json-summary` coverage reporter (coverage/coverage-summary.json). */
export interface CoverageSummary {
	total: Record<'lines' | 'statements' | 'functions' | 'branches', CoverageMetric>;
}

export function coverageSummaryMarkdown({ total }: CoverageSummary): string {
	const metrics = ['lines', 'statements', 'functions', 'branches'] as const;
	return [
		'### Unit test coverage (v8)',
		'',
		row(['Lines', 'Statements', 'Functions', 'Branches']),
		row(metrics.map(() => '---')),
		row(metrics.map((metric) => `${total[metric].pct}%`)),
		'',
		'A guide, not a gate (section 6): no thresholds are enforced. Full report: the `coverage` artifact.',
		'',
	].join('\n');
}
