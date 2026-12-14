---
title: How This Site Is Tested
summary: The risk-based test strategy behind this site — Playwright, axe, link checks, and Lighthouse CI, all running on every pull request.
date: 2026-11-23
updated: 2026-12-12
stats:
  - value: '190+'
    label: browser tests per engine
  - value: '3'
    label: browser engines
  - value: '130+'
    label: unit tests
  - value: '15'
    label: defects caught before merge
role: Designed, built, and tested
tags: [playwright, accessibility, ci]
status: in-progress
order: 1
cover:
  src: ./how-this-site-is-tested-cover.png
  alt: Playwright report for this site, listing passing accessibility checks of each page in Chromium
# TODO(user): drafted from docs/TESTING.md using only facts from this repo; edit the voice to sound like you.
# TODO(user): add `links: { repo: https://github.com/rdandrow/portfolio }` once the repo is public (launch).
---

**Outcome:** every pull request to this site runs three automated checks I built, which
will be required to merge once the repository is public:

- Unit tests and lint.
- Browser tests, each run in Chromium, Firefox, and WebKit against the production
  build: accessibility in light and dark mode, keyboard and focus, links, and SEO.
- Lighthouse performance budgets on a simulated phone.

Building them caught real defects before merge, including a navigation bug that only
appeared in the production build while development looked fine.

## Context

This is a small static portfolio site: a handful of pages, Markdown case studies, and
almost no JavaScript. I kept it simple on purpose, so the work could go into the test
suite and CI pipeline: anyone can read them, run them, and watch them go red.

## What runs on every pull request

- **Vitest:** unit tests for the pure logic, with v8 coverage.
- **Playwright:** end-to-end tests in Chromium, Firefox, and WebKit, organized with page
  objects and fixtures. The keyboard tests press the keys a real user would: Safari on a
  Mac skips links on Tab by default, so WebKit on macOS gets Option+Tab instead.
- **axe-core:** WCAG 2.2 AA scans of every route in light and dark mode.
- **Visual regression:** full-page screenshots of the main pages in light and dark mode
  at desktop and phone width, compared against baselines that change only on purpose.
- **Lighthouse CI:** mobile budgets of at least 90 for performance and 95 for the other
  categories, asserted on the median of 3 runs.
- **ESLint:** bans hard waits and raw locators in specs.

## Risk or problem

A portfolio gets seconds of attention, often from someone judging testing ability. A
broken link, an inaccessible page, or a slow load on a phone costs more here than on most
sites. I ranked the risks by visibility and damage, and spent the effort there:

- broken pages, links, or the résumé download
- accessibility failures (contrast, keyboard traps, missing focus or alt text)
- bad share previews on LinkedIn
- performance regressions on mobile
- **tests that pass without proving anything**, which is the risk every other check
  depends on

## Approach

- **Test-first where there's logic or behavior.** Each page's browser test (it responds,
  has the right title and one `h1`) failed before the page existed. Helpers such as the
  SEO meta builder and date formatting were written to failing unit tests. Layout and copy
  weren't forced test-first; the accessibility, visual, and Lighthouse gates cover them.
- **Each test at the lowest level that can catch the bug.** Vitest covers the pure logic.
  Playwright covers behavior in a real browser, against the production build, because
  build output like the sitemap only exists there.
- **Tests that keep up with content.** Routes and expected titles are read from the
  content files, so a new case study is covered by every suite without editing a test.
- **Every new test gets a mutation check to prove it can fail.** I broke the behavior it
  claims to check (removed alt text, lowered a contrast, added `noindex`) and confirmed
  the test failed. I also pushed a deliberately broken commit to CI and watched all three jobs fail,
  each for the right reason.

Built with AI coding agents under the [Agent Skills Kit](/projects/agent-skills-kit)'s workflows: see
[how these projects are built](/projects#how-these-projects-are-built).

## What the testing caught

The full list, with fixes, is in the repository's testing notes. The most instructive:

- **A navigation bug that only existed in the production build.** The "current page"
  highlight worked in development, but a build setting changed the page paths, so in
  the built site it silently never matched. A new navigation test caught it. The fix was
  written test-first: one path normalizer, which the canonical URL builder now uses too.
- **Budgets that let regressions through.** Breaking the page on purpose showed that
  one contrast failure still scored exactly 95 on accessibility, which passes a budget
  of 95. That audit is now a hard failure of its own, not left to the score.
- **Tests that couldn't fail.** The image alt-text checks passed because no page had an
  image yet. A guard test now fails if there's nothing to check.

Every page currently scores 100 in every Lighthouse category in CI. The one
exception is the deliberately unindexed 404 page's SEO score.

## Featured test

The accessibility check is one loop: every route, in light and dark mode, scanned with
axe, from `tests/e2e/a11y.spec.ts`:

```ts
for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`axe in ${colorScheme} mode`, { tag: '@a11y' }, () => {
		test.use({ colorScheme });

		for (const route of allRoutes) {
			test(`${route} has no serious or critical violations`, async ({ sitePage, accessibility }, testInfo) => {
				await sitePage.goto(route);

				const report = await accessibility.scan();

				for (const line of report.advisory) {
					testInfo.annotations.push({ type: 'axe (minor/moderate)', description: line });
				}
				expect(report.blocking).toEqual([]);
			});
		}
	});
}
```

The techniques: the routes come from the site's own content, so a new page or case
study is scanned without anyone remembering to add it. Serious and critical violations
fail the test; minor ones are attached to the report rather than ignored or allowed to
block.

## What's next

- Make the CI checks required on `main` once the repository is public.
