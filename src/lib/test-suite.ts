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
		label: 'No serious or critical accessibility violations',
		testTitle: '/ has no serious or critical violations',
	},
	{
		label: 'Every Tab stop visibly changes',
		testTitle: '/: every Tab stop visibly changes, with ≥ 3:1 outline contrast',
	},
	{
		label: 'The skip link is the first Tab stop',
		testTitle: '/: the skip link is the first Tab stop and moves focus to the main content',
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
		label: 'Every page has a unique title',
		testTitle: 'every page has a unique title and description',
	},
	{
		label: 'A case study opens from its card',
		testTitle: 'opens a case study from its card',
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
