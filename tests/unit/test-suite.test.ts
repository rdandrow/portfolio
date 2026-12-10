import { execFileSync } from 'node:child_process';

import { beforeAll, describe, expect, it } from 'vitest';

import { featuredChecks, summarizeSuite, testSuite, type ListReport } from '../../src/lib/test-suite';

// The home page shows how many browser tests check this site and names a few of them.
// These tests hold those claims to the real suite, so they can't go stale.

function spec(title: string, ...projectNames: string[]) {
	return { title, tests: projectNames.map((projectName) => ({ projectName })) };
}

describe('summarizeSuite', () => {
	it('counts one browser’s tests across nested suites and lists every title', () => {
		const report: ListReport = {
			suites: [
				{
					specs: [spec('a', 'chromium', 'firefox', 'webkit')],
					suites: [{ specs: [spec('b', 'chromium', 'firefox', 'webkit')] }],
				},
			],
		};

		expect(summarizeSuite(report)).toEqual({ testsPerBrowser: 2, titles: ['a', 'b'] });
	});

	it('counts specs listed separately for each browser once', () => {
		const report: ListReport = {
			suites: [{ specs: [spec('a', 'chromium'), spec('a', 'firefox'), spec('a', 'webkit')] }],
		};

		expect(summarizeSuite(report)).toEqual({ testsPerBrowser: 1, titles: ['a'] });
	});

	it('ignores the visual project, which exists only on CI', () => {
		const report: ListReport = {
			suites: [{ specs: [spec('a', 'chromium', 'firefox', 'webkit'), spec('screenshot', 'visual')] }],
		};

		expect(summarizeSuite(report)).toEqual({ testsPerBrowser: 1, titles: ['a'] });
	});

	it('refuses a suite that differs between browsers, since the page states one number', () => {
		const report: ListReport = { suites: [{ specs: [spec('a', 'chromium', 'firefox')] }] };

		expect(() => summarizeSuite(report)).toThrow(/webkit/);
	});
});

describe('what the home page says about the suite', () => {
	let actual: ReturnType<typeof summarizeSuite>;

	beforeAll(() => {
		const output = execFileSync('npx', ['playwright', 'test', '--list', '--reporter=json'], {
			encoding: 'utf8',
			maxBuffer: 64 * 1024 * 1024,
		});
		actual = summarizeSuite(JSON.parse(output) as ListReport);
	}, 60_000);

	it('has the current test count (if not: npm run generate:test-count)', () => {
		expect(testSuite.testsPerBrowser).toBe(actual.testsPerBrowser);
	});

	it.each(featuredChecks)('names a check that exists: $label', ({ testTitle }) => {
		expect(actual.titles).toContain(testTitle);
	});
});
