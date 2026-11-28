// Markdown for the GitHub Actions job summary (build order step 10), so a reviewer sees
// Lighthouse scores and coverage on the run page without downloading artifacts.
// Pure functions; scripts/ci-summary.ts does the file I/O.

/** One entry of `.lighthouseci/reports/manifest.json` (LHCI filesystem upload target). */
export interface LhciManifestEntry {
	url: string;
	/**
	 * LHCI's pick of one run per URL by median FCP and TTI. Not used here: the budgets are
	 * asserted on each category's own median, which can come from different runs.
	 */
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

const score = (value: number | undefined) => (value === undefined ? '–' : String(Math.round(value * 100)));

/** Median as LHCI's `aggregationMethod: 'median'` computes it (mean of the middle two when even). */
function median(values: number[]): number | undefined {
	if (values.length === 0) return undefined;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor((sorted.length - 1) / 2);
	return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid]! + sorted[mid + 1]!) / 2;
}

const row = (cells: string[]) => `| ${cells.join(' | ')} |`;

export function lighthouseSummaryMarkdown(manifest: LhciManifestEntry[]): string {
	const heading = '### Lighthouse (mobile, median of runs per page)';
	const runsByPath = Map.groupBy(manifest, (entry) => new URL(entry.url).pathname);
	const pages = [...runsByPath]
		.map(([path, runs]) => ({
			path,
			scores: CATEGORIES.map(([key]) =>
				median(runs.map((run) => run.summary[key]).filter((value) => typeof value === 'number')),
			),
		}))
		.sort((a, b) => a.path.localeCompare(b.path));

	if (pages.length === 0) return `${heading}\n\nNo Lighthouse results found.\n`;

	return [
		heading,
		'',
		row(['Page', ...CATEGORIES.map(([, label]) => label)]),
		row(['Page', ...CATEGORIES].map(() => '---')),
		...pages.map(({ path, scores }) => row([`\`${path}\``, ...scores.map(score)])),
		'',
		'These are the medians the budgets are asserted on; see `lighthouserc.cjs`. `/404` is',
		'`noindex` by design, so its SEO category is not asserted (its individual SEO audits are).',
		'',
	].join('\n');
}

interface CoverageMetric {
	total: number;
	covered: number;
	skipped: number;
	/** istanbul writes 'Unknown' when a metric has nothing to cover (total 0). */
	pct: number | 'Unknown';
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
		row(metrics.map((metric) => (typeof total[metric].pct === 'number' ? `${total[metric].pct}%` : total[metric].pct))),
		'',
		'A guide, not a gate (section 6): no thresholds are enforced. Full report: the `coverage` artifact.',
		'',
	].join('\n');
}
