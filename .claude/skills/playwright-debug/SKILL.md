---
name: playwright-debug
description: Diagnose failing or flaky Playwright e2e tests in this repo — read the failure, reproduce one test, use traces and the HTML report, check for flakiness with --repeat-each, and fix the root cause without adding hard waits or retries. Use when npm run test:e2e fails, a test passes intermittently, or a locator times out.
---

The suite runs against the **production build** (`astro build` + `astro preview` on
:4322, see `playwright.config.ts`), not the dev server. A server left on 4322 now fails fast
instead of being reused.

## 1. Read the failure first

```sh
npx playwright test --reporter=line 2>&1 | tail -60
```

- Note the assertion, the expected vs. received values, and the locator in the
  `waiting for …` call log.
- `toHaveCount(0)` / timeout on a locator usually means the selector no longer matches
  the markup. Check the built HTML directly: `grep -o '<a [^>]*>' dist/about.html`.
  Remember `build.format: 'file'`: pages are `dist/about.html`, not
  `dist/about/index.html`.
- `strict mode violation: … resolved to N elements` means the locator is ambiguous.
  Scope it (`this.main.getByRole`) or add `exact: true`; don't reach for `.first()`.

## 2. Reproduce just that test

```sh
npx playwright test tests/e2e/pages.spec.ts:42           # by line
npx playwright test -g "opens a case study"              # by title
lsof -ti:4322 -sTCP:LISTEN | xargs -r kill               # free the port if a server lingers
```

`reuseExistingServer` is off everywhere: if anything is still serving 4322, Playwright
refuses to start ("http://localhost:4322 is already used") rather than test stale
output. Kill it with the command above.

## 3. Look at what the browser saw

```sh
npx playwright test <file>:<line> --trace on             # trace for this run only
npx playwright show-trace test-results/<test-dir>/trace.zip
npx playwright show-report                               # HTML report (never auto-opens here)
```

Config records traces `on-first-retry` (CI retries twice). Don't set `trace: 'on'` in
config, because it's slow. The trace's DOM snapshots and the action log beat
screenshots. `--debug` / `--ui` are interactive, so suggest the user run them with
`! npx playwright test … --ui`; they don't work from an agent shell.

For an agent-side look, add a temporary `await page.screenshot({ path: '<scratchpad>/x.png' })`
inside the failing test, run it, Read the image, then remove it.

## 4. Check for flakiness

```sh
npx playwright test <file>:<line> --repeat-each=20 --workers=4
```

All 20 pass, but the test failed once in CI: suspect environment (CI slowness, fonts,
viewport) before the test. Some runs fail: it's flaky, so find the race:

- A missing `await` (run `npm run lint`; `no-floating-promises` catches most).
- A non-retrying read (`locator.all()`, `evaluateAll`, `getAttribute`, `isVisible`)
  used before the state settled. Switch to a web-first assertion or `expect.poll`.
- Shared state between tests. Each test must navigate and set up for itself.

## 5. Fix the cause, not the symptom

Never:

- add `page.waitForTimeout` (lint error), raise timeouts, or add retries to make it pass
- use `{ force: true }` (lint error)
- loosen an assertion to `.toBeTruthy()` or a broad regex to dodge a real difference
- `test.skip` it without telling the user

If the **site** is wrong and the test is right (as with the aria-current regression the
suite caught after `build.format: 'file'`), fix the site, test-first per `build-step`.

## 6. Confirm

Re-run the single test, then the whole suite, then `npm run lint`. If you touched a
page object, run every spec, since they share it.
