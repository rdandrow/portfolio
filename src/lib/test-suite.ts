import testSuiteData from '../data/test-suite.json' with { type: 'json' };

// Facts about this site's own browser tests, shown in the home page hero. The count is
// written by `npm run generate:test-count`, and tests/unit/test-suite.test.ts fails when
// it, or a check named below, no longer matches the real suite.

/** The browsers every test runs in on every pull request (playwright.config.ts projects). */
export const browserNames = ['Chromium', 'Firefox', 'WebKit'] as const;

export const testSuite: { testsPerBrowser: number } = testSuiteData;

/** A readable label for the hero, and the exact title of the test behind it. */
export const featuredChecks = [
	{
		label: 'Tab reaches every control once, in order',
		testTitle: '/: Tab moves forward through the page, reaches every control once, and leaves',
	},
	{
		label: 'Every Tab stop visibly changes',
		testTitle: '/: every Tab stop visibly changes, with ≥ 3:1 outline contrast',
	},
	{
		label: 'No serious or critical axe violations, light and dark',
		testTitle: '/ has no serious or critical violations',
	},
	{
		label: 'Every internal link resolves',
		testTitle: 'every internal link, #fragment, and asset resolves, starting from the home page',
	},
	{
		label: 'No sideways scrolling on a phone',
		testTitle: '/ has no horizontal overflow',
	},
	{
		label: 'Email copy has a fallback when blocked',
		testTitle: 'selects the address for copying by hand when the browser refuses',
	},
	{
		label: 'Zero third-party requests: no trackers or outside fonts',
		testTitle: 'loads both of its fonts, and everything else, from this site alone',
	},
] as const;

interface ListedSuite {
	specs?: { title: string; tests: { projectName: string }[] }[];
	suites?: ListedSuite[];
}

/** The parts of `playwright test --list --reporter=json` output used here. */
export interface ListReport {
	suites: ListedSuite[];
}

/**
 * Counts the tests each browser runs. Throws when the browsers differ, because the page
 * states one number for all three. Other projects (CI's `visual` one) don't count.
 */
export function summarizeSuite(report: ListReport): { testsPerBrowser: number; titles: string[] } {
	const counts = new Map<string, number>(browserNames.map((name) => [name.toLowerCase(), 0]));
	const titles = new Set<string>();

	const visit = (suite: ListedSuite) => {
		for (const spec of suite.specs ?? []) {
			for (const { projectName } of spec.tests) {
				const count = counts.get(projectName);
				if (count === undefined) continue;
				counts.set(projectName, count + 1);
				titles.add(spec.title);
			}
		}
		suite.suites?.forEach(visit);
	};
	report.suites.forEach(visit);

	const [testsPerBrowser] = counts.values();
	if ([...counts.values()].some((count) => count !== testsPerBrowser)) {
		throw new Error(`Browsers run different numbers of tests: ${JSON.stringify(Object.fromEntries(counts))}`);
	}
	return { testsPerBrowser, titles: [...titles] };
}
