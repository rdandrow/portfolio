// Lighthouse CI (build order step 9; budgets from handoff section 6).
//
//   npm run lhci   → builds the site, serves dist/ with `astro preview`, runs Lighthouse
//                    3× per URL, asserts the budgets below on the median, and writes
//                    reports to .lighthouseci/
//
// Budgets (mobile): performance ≥ 0.90; accessibility, best practices, SEO ≥ 0.95.
// Change a budget only with a written reason here, in the PR, and in docs/TESTING.md
// (created in build order step 11).

const { execFileSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');

const PORT = 4323; // distinct from dev (4321) and the Playwright preview (4322)
const origin = `http://localhost:${PORT}`;
const dist = path.join(__dirname, 'dist');

/** `<loc>` values in a sitemap XML file. */
const locs = (file) => [...readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

// Every published page, read from the built sitemap (sitemap-index.xml → child
// sitemaps) rather than re-derived from src/. That's the real published set, including
// case studies in subfolders, and tests/e2e/seo.spec.ts already asserts it matches
// every route. `npm run lhci` builds first.
const sitemapIndex = path.join(dist, 'sitemap-index.xml');
if (!existsSync(sitemapIndex)) {
	throw new Error(`lighthouserc: ${sitemapIndex} not found. Run \`npm run build\` first (npm run lhci does).`);
}
const pageRoutes = locs(sitemapIndex)
	.flatMap((sitemap) => locs(path.join(dist, new URL(sitemap).pathname)))
	.map((url) => new URL(url).pathname)
	.sort();

// Lighthouse refuses to audit a page served with a 404 status, so the 404 page is
// audited at /404, where `astro preview` serves the same 404.html with a 200. Accepted
// limitation: the real 404 *response* (status, noindex, axe, keyboard) is covered by the
// Playwright suite (pages, seo, a11y, keyboard specs) instead.
const notFoundRoute = '/404';

// LHCI only *warns* when the server's ready pattern never appears, then audits
// whatever is already listening on the port. If an old preview were still on 4323,
// the run would score a stale build. Fail fast instead: probe both loopback addresses
// (a server may be on IPv4 or IPv6 only), and treat any accepted connection as "in use".
const portProbe = `
	const net = require('node:net');
	let pending = 2, inUse = false;
	for (const host of ['127.0.0.1', '::1']) {
		const socket = net.connect({ port: ${PORT}, host });
		socket.once('connect', () => { inUse = true; socket.destroy(); done(); });
		socket.once('error', done);
	}
	function done() { if (--pending === 0) process.exit(inUse ? 1 : 0); }
`;
try {
	execFileSync(process.execPath, ['-e', portProbe], { stdio: 'ignore', timeout: 5000 });
} catch {
	throw new Error(
		`lighthouserc: port ${PORT} is already in use, so Lighthouse would audit a stale server. ` +
			`Stop it first: lsof -ti:${PORT} -sTCP:LISTEN | xargs kill`,
	);
}

// Same Chromium the Playwright suite uses, so local runs and CI audit with one browser.
// CHROME_PATH overrides it.
const chromePath = process.env.CHROME_PATH || require('@playwright/test').chromium.executablePath();
if (!existsSync(chromePath)) {
	throw new Error(
		`lighthouserc: Chromium not found at ${chromePath}. Run \`npx playwright install chromium\` (or set CHROME_PATH).`,
	);
}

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
			// Match the exact port: if 4323 is taken, astro preview silently moves to another port
			// and still prints "ready", and LHCI would audit whatever is already on 4323.
			startServerReadyPattern: `localhost:${PORT}/`,
			numberOfRuns: 3,
			chromePath,
			settings: {
				// Lighthouse's default form factor is mobile (with simulated throttling),
				// which is what section 6 budgets. Pin light mode so scores don't depend on
				// the machine's OS setting; dark-mode contrast is gated by tests/e2e/a11y.spec.ts.
				// --no-sandbox only on GitHub Actions runners, whose Ubuntu images restrict the user
				// namespaces Chrome's sandbox needs (LHCI's documented CI setup). Keyed off
				// GITHUB_ACTIONS, not CI, so `CI=1 npm run lhci` locally keeps the sandbox on.
				chromeFlags: `--headless=new --blink-settings=preferredColorScheme=1${process.env.GITHUB_ACTIONS ? ' --no-sandbox' : ''}`,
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
			// Reports stay local, or become the `lighthouse-report` CI artifact. Not
			// temporary-public-storage, which publishes them to a public URL.
			target: 'filesystem',
			outputDir: '.lighthouseci/reports',
		},
	},
};
