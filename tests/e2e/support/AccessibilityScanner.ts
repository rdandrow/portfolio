import AxeBuilder from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';

// Types derived from @axe-core/playwright rather than imported from its transitive
// axe-core dependency.
type AxeResults = Awaited<ReturnType<AxeBuilder['analyze']>>;
type Result = AxeResults['violations'][number];

/** WCAG 2.0–2.2 A/AA rules plus axe best practices. */
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

/** Section 6: serious and critical violations fail the build; others are reported. */
const blockingImpacts = new Set(['serious', 'critical']);

export interface AccessibilityReport {
	/** One line per serious/critical violation, for a readable failure diff. */
	blocking: string[];
	/** One line per minor/moderate violation (reported, not failing). */
	advisory: string[];
	results: AxeResults;
}

/** Runs axe-core against the current page. */
export class AccessibilityScanner {
	readonly page: Page;
	readonly testInfo: TestInfo;

	constructor(page: Page, testInfo: TestInfo) {
		this.page = page;
		this.testInfo = testInfo;
	}

	/** Scans the page and attaches the full axe results to the test report. */
	async scan(): Promise<AccessibilityReport> {
		const results = await new AxeBuilder({ page: this.page }).withTags(tags).analyze();
		await this.testInfo.attach('axe-results.json', {
			body: JSON.stringify(results, null, 2),
			contentType: 'application/json',
		});

		const describe = (violation: Result) =>
			`${violation.id} [${violation.impact}] ${violation.help}: ${violation.nodes
				.map((node) => node.target.join(' '))
				.join(', ')}`;
		const isBlocking = (violation: Result) => blockingImpacts.has(violation.impact ?? '');

		return {
			blocking: results.violations.filter(isBlocking).map(describe),
			advisory: results.violations.filter((v) => !isBlocking(v)).map(describe),
			results,
		};
	}
}
