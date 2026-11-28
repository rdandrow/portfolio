/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
	test: {
		include: ['tests/unit/**/*.test.ts'],
		// Pin a timezone west of UTC so date-handling bugs (UTC-midnight frontmatter dates
		// rendering as the previous day) fail on every machine, not just some.
		env: { TZ: 'America/Los_Angeles' },
		// `npm run test:coverage`. Section 6: coverage is a guide, not a gate, so there
		// are no thresholds; CI (step 10) publishes the report as an artifact.
		coverage: {
			provider: 'v8',
			// Site logic, plus the pure helpers behind the e2e suite (also unit-tested).
			include: [
				'src/lib/**/*.ts',
				'tests/e2e/support/links.ts',
				'tests/e2e/support/color.ts',
				'tests/e2e/support/focus.ts',
				// CI job-summary formatting (scripts/ci-summary.ts is the untested I/O wrapper).
				'scripts/lib/**/*.ts',
			],
			// Placeholder data with no logic; covering it would only inflate the numbers.
			exclude: ['src/lib/site.ts'],
			reporter: ['text', 'html', 'lcov', 'json-summary'],
			reportsDirectory: 'coverage',
			// Still write the report when a test fails, so CI's coverage artifact and summary
			// exist on exactly the runs where someone is looking.
			reportOnFailure: true,
		},
	},
});
