---
name: lighthouse-ci
description: Run, read, and change this repo's Lighthouse CI gate (lighthouserc.cjs) — section 6 mobile budgets on the median of 3 runs, the tightened audits, the /404 exception, quick single-page runs, reading manifest and JSON reports, CI artifacts and run summaries, score variance, and how to prove a budget can fail. Use when lhci fails locally or in CI, when a page or asset change might affect performance, accessibility, SEO, or best practices, or before touching a budget or assertion.
---

`npm run lhci` = `npm run build && lhci autorun` with `lighthouserc.cjs`. It serves
`dist/` with `astro preview` on **:4323**, audits every page in the built sitemap
plus `/404`, 3 runs each on Lighthouse's default **mobile** profile (simulated
throttling, light mode pinned), asserts on the **median**, and writes reports to
`.lighthouseci/reports/`. Takes ~3.5 minutes locally. CI runs the same script (the
`Lighthouse CI (mobile budgets)` job, see `ci-github-actions`).

## The budgets (section 6). Never relax them silently

| Assertion                                 | Level | Why                                                                                                                      |
| :---------------------------------------- | :---- | :----------------------------------------------------------------------------------------------------------------------- |
| `categories:performance` ≥ 0.90           | error | section 6                                                                                                                |
| accessibility, best-practices, SEO ≥ 0.95 | error | section 6                                                                                                                |
| `color-contrast`                          | error | tightened: one AA failure alone still scores a11y 0.95                                                                   |
| `errors-in-console`                       | error | tightened: one error alone still scores BP 0.96                                                                          |
| LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms      | warn  | Core Web Vitals "good" thresholds as early warnings                                                                      |
| `/404`: `categories:seo` off              | —     | `noindex` by design caps SEO near 0.63; its title, description, link-text, and crawlable-anchors audits are still errors |

Changing any of these needs a written reason in three places: a comment in
`lighthouserc.cjs`, the PR body, and `docs/TESTING.md`. **Tightening is welcome.
Loosening needs the user's agreement.** Adding a page needs no config change: URLs come
from `dist/sitemap-index.xml`.

## Run it

```sh
npm run lhci                                   # full gate, as CI runs it
CI=1 npm run lhci                              # CI env; --no-sandbox is added only on GitHub runners
# Quick look at one page (not the gate: one run, so no median):
npm run build && npx lhci autorun --collect.numberOfRuns=1 --collect.url=http://localhost:4323/about
node scripts/ci-summary.ts lighthouse          # median score table from the last *successful* run
```

The config throws before any audit if:

- **port 4323 is busy.** LHCI would otherwise audit the stale server. Fix:
  `lsof -ti:4323 -sTCP:LISTEN | xargs kill`.
- **`dist/` isn't built.**
- **Playwright's Chromium is missing.** Fix: `npx playwright install chromium`, or set
  `CHROME_PATH`.

## Read the results

- Terminal: each failing assertion prints `✘ <audit> failure for <assertion>` with the
  expected vs found value and the URL. Warnings print `⚠️`.
- `.lighthouseci/reports/manifest.json`: one entry per run (`url`, `summary` scores,
  `isRepresentativeRun` marks the median run, `htmlPath`/`jsonPath`).
- Open a run's `.report.html` in a browser for the audit details. From the
  `.report.json`, pull one audit:
  `node -e "const r=require('./.lighthouseci/reports/<file>.report.json'); console.log(r.audits['largest-contentful-paint'])"`.
- In CI: the run summary has the per-page score table. The `lighthouse-report` artifact
  has every HTML/JSON report:
  `gh run download <run-id> -n lighthouse-report -D "$SCRATCH/lh"`.

## Variance and CI

- Scores are medians of 3 runs (section 13). A single-run score is a hint, not a
  verdict.
- GitHub runners are slower and noisier than a laptop. Simulated throttling makes scores
  mostly CPU-independent, but a page near a budget can flip. If CI fails where local
  passes, download the reports and compare the failing metric's runs before anything
  else. A real regression shows in all 3 runs; noise shows in one.
- Never "fix" a flaky budget by raising `numberOfRuns`, lowering the score, or
  re-running until green. Find what moved (LCP element, render-blocking CSS, image
  weight, layout shift) and fix that.

## Prove an assertion can fail (mutation check)

Mutate the site, not the config. Use one run for speed, then revert from a saved copy
(not `git checkout -- <file>`):

| Mutation                                       | Expected failure                            |
| :--------------------------------------------- | :------------------------------------------ |
| light accent back to a < 4.5:1 shade           | `color-contrast` on every page              |
| `noindex` on a normal page                     | `categories.seo` on that page only          |
| "click here" link text on `/404`               | `link-text` on `/404`                       |
| a ~1.5 s main-thread block in an inline script | `categories.performance` + LCP/TBT warnings |
| `console.error('x')` in an inline script       | `errors-in-console`                         |

Record the mutation and result in the PR's test plan.

## Things not to do

- Upload to `temporary-public-storage`. That publishes reports to a public URL. Reports
  stay on the filesystem or in CI artifacts.
- Audit the dev server (4321). Only the production build is representative.
- Install a separate Chrome. The gate uses Playwright's Chromium so e2e and Lighthouse
  test one browser.
