import { defineConfig, devices } from '@playwright/test';

// Tests run against the production build (`astro build` + `astro preview`), not the dev
// server, so they exercise exactly what ships: build-time output like the sitemap,
// robots.txt, and meta tags only exist there. A dedicated port keeps a stray dev server
// on 4321 from being silently reused instead.
const PORT = 4322;

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	// External link checks hit third-party sites, which are flaky, so they never run in
	// the normal (blocking) suite. `npm run test:links:external` opts in.
	grepInvert: process.env.LINKS_EXTERNAL ? undefined : /@external/,
	retries: process.env.CI ? 2 : 0,
	// The first retry records a trace, but a test that passes only on a retry fails the run:
	// a flaky test is a bug, and a green check it slipped through would hide it. Not for the
	// scheduled external link check (CI is set there too): third-party sites are flaky by
	// nature, and that run absorbs their noise with retries.
	failOnFlakyTests: !!process.env.CI && !process.env.LINKS_EXTERNAL,
	// One worker on hosted runners, per Playwright's CI guide (stability and
	// reproducibility over speed); locally, the default (half the cores).
	workers: process.env.CI ? 1 : undefined,
	// `open: 'never'` so a local failure doesn't launch a browser and block the terminal.
	// In CI, the github reporter also annotates failures on the PR's changed-files view; the
	// HTML report is uploaded as the `playwright-report` artifact (.github/workflows/ci.yml).
	reporter: process.env.CI
		? [['github'], ['list'], ['html', { open: 'never' }]]
		: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'firefox',
			use: { ...devices['Desktop Firefox'] },
		},
		{
			name: 'webkit',
			use: { ...devices['Desktop Safari'] },
		},
	],
	webServer: {
		// --ignore-lock keeps this foreground and one-off: Astro otherwise detects it's
		// being run by an agent and auto-backgrounds the server, which breaks Playwright's
		// webServer process lifecycle.
		command: `npm run build && npx astro preview --port ${PORT} --ignore-lock`,
		url: `http://localhost:${PORT}`,
		// Never reuse: a server already on 4322 is a build of unknown age, and reusing it would
		// skip `npm run build` and test stale output with no warning. If the port is busy,
		// Playwright fails fast instead (stop it: lsof -ti:4322 -sTCP:LISTEN | xargs kill).
		reuseExistingServer: false,
		timeout: 120_000,
	},
});
