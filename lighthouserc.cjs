// Lighthouse CI (build order step 9; budgets from handoff section 6).
//
//   npm run lhci   → builds the site, serves dist/ with `astro preview`, runs Lighthouse
//                    3× per URL, asserts the budgets below on the median, and writes
//                    reports to .lighthouseci/
//
// Budgets (mobile): performance ≥ 0.90; accessibility, best practices, SEO ≥ 0.95.
// Change a budget only with a written reason here, in the PR, and in docs/TESTING.md.

const { readdirSync } = require('node:fs');

const PORT = 4323; // distinct from dev (4321) and the Playwright preview (4322)
const origin = `http://localhost:${PORT}`;

// Every page, derived from the source so new case studies are audited automatically.
const caseStudyRoutes = readdirSync('src/content/projects')
	.filter((file) => file.endsWith('.md'))
	.sort()
	.map((file) => `/projects/${file.replace(/\.md$/, '')}`);
const pageRoutes = ['/', '/projects', '/about', '/contact', ...caseStudyRoutes];
// Lighthouse refuses to audit a page served with a 404 status, so the 404 page is
// audited at /404, where `astro preview` serves the same 404.html with a 200.
const notFoundRoute = '/404';

// Same Chromium the Playwright suite uses (installed by `npx playwright install`), so
// local runs and CI audit with one browser. CHROME_PATH overrides it.
const chromePath = process.env.CHROME_PATH || require('@playwright/test').chromium.executablePath();

/** Assert on the median of the runs, not the best one (section 6: limit variance). */
const median = (level, options) => [level, { ...options, aggregationMethod: 'median' }];

const categoryBudgets = {
	'categories:performance': median('error', { minScore: 0.9 }),
	'categories:accessibility': median('error', { minScore: 0.95 }),
	'categories:best-practices': median('error', { minScore: 0.95 }),
	'categories:seo': median('error', { minScore: 0.95 }),
	// Tightening, not relaxing: a WCAG AA text-contrast failure on its own only drops the
	// accessibility category to exactly 0.95, which the budget above allows (measured in
	// step 9 with the pre-step-7 accent, 4.39:1 on white). Contrast is never acceptable to
	// regress, so the audit itself is an error. (tests/e2e/a11y.spec.ts gates it too, in
	// both color schemes.)
	'color-contrast': 'error',
	// Tightening: a console error only costs ~0.04 of best practices (measured: 0.96 with
	// one error, still within budget). This is a static site with no JavaScript of its
	// own, so any console error means something is broken.
	'errors-in-console': 'error',
};

// Core Web Vitals as early-warning signals (non-failing); the category scores above are
// the gate. Thresholds are the "good" boundaries for each metric.
const vitalsWarnings = {
	'largest-contentful-paint': median('warn', { maxNumericValue: 2500 }),
	'cumulative-layout-shift': median('warn', { maxNumericValue: 0.1 }),
	'total-blocking-time': median('warn', { maxNumericValue: 200 }),
};

module.exports = {
	ci: {
		collect: {
			url: [...pageRoutes, notFoundRoute].map((route) => `${origin}${route}`),
			startServerCommand: `npx astro preview --port ${PORT} --ignore-lock`,
			startServerReadyPattern: 'ready',
			numberOfRuns: 3,
			chromePath,
			settings: {
				// Lighthouse's default form factor is mobile (with simulated throttling),
				// which is what section 6 budgets. Pin light mode so scores don't depend on
				// the machine's OS setting; dark-mode contrast is gated by tests/e2e/a11y.spec.ts.
				chromeFlags: '--headless=new --blink-settings=preferredColorScheme=1',
			},
		},
		assert: {
			assertMatrix: [
				{
					matchingUrlPattern: `^${origin}(?!${notFoundRoute}$).*`,
					assertions: { ...categoryBudgets, ...vitalsWarnings },
				},
				{
					// Written reason for the one exception: the 404 page is deliberately
					// `noindex` (step 6), which fails Lighthouse's "is-crawlable" audit and
					// caps the SEO category at ~0.63 by design. The SEO category is not
					// asserted here; the SEO audits that still apply to it are asserted
					// individually.
					matchingUrlPattern: `^${origin}${notFoundRoute}$`,
					assertions: {
						...categoryBudgets,
						...vitalsWarnings,
						'categories:seo': 'off',
						'document-title': 'error',
						'meta-description': 'error',
						'link-text': 'error',
						'crawlable-anchors': 'error',
					},
				},
			],
		},
		upload: {
			// Reports stay local (and become a CI artifact in step 10). Not
			// temporary-public-storage, which publishes them to a public URL.
			target: 'filesystem',
			outputDir: '.lighthouseci/reports',
		},
	},
};
