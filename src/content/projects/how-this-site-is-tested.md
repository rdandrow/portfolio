---
title: How This Site Is Tested
summary: The risk-based test strategy behind this site — Playwright, axe, link checks, and Lighthouse CI, all gating every push.
date: 2026-11-23
role: QA Automation Engineer
tags: [playwright, accessibility, ci]
status: in-progress
featured: true
# TODO(user): drafted from docs/TESTING.md using only facts from this repo; edit the voice to sound like you.
# TODO(user): add `links: { repo: https://github.com/rdandrow/portfolio }` once the repo is public (launch).
---

**Outcome:** every pull request to this site has to pass three automated checks before it
ships:

- Unit tests and lint.
- About 110 browser tests against the production build: accessibility in light and dark
  mode, keyboard and focus, links, and SEO.
- Lighthouse performance budgets on a simulated phone.

Building them caught 16 real defects before they reached the site, including one bug
that had been silently broken in production since an earlier step.

## Context

This is a small static portfolio site: a handful of pages, Markdown case studies, and
almost no JavaScript. That's deliberate. The site stays simple so the quality effort can
go where it shows QA skill: a test suite and CI pipeline that anyone can read, run, and
watch go red.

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
  weren't forced test-first; the accessibility and Lighthouse gates cover them.
- **Unit-heavy, with fewer but meaningful browser tests.** Vitest covers the pure logic.
  Playwright covers behavior in a real browser, against the production build, because
  build output like the sitemap only exists there.
- **Tests that keep up with content.** Routes and expected titles are read from the
  content files, so a new case study is covered by every suite without editing a test.
- **Every test proven able to fail.** For each new test I broke the behavior it claims
  to check (removed alt text, lowered a contrast, added `noindex`) and confirmed it went
  red. I also pushed a deliberately broken commit to CI and watched all three jobs fail,
  each for the right reason.

## Tools

- **Vitest:** unit tests and v8 coverage
- **Playwright:** end-to-end tests, organized with page objects and fixtures
- **axe-core:** WCAG 2.2 AA scans in light and dark mode
- **Lighthouse CI:** mobile budgets of at least 90 for performance and 95 for the other
  categories, asserted on the median of 3 runs
- **ESLint:** bans hard waits and raw locators in specs
- **GitHub Actions:** runs it all on every pull request, with reports as artifacts

## Findings and results

The process caught 16 defects before merge, logged with fixes in `docs/TESTING.md`. The
most instructive:

- **A navigation bug that only existed in production.** The "current page" highlight
  worked in development, but a build setting changed the page paths, so in production it
  silently never matched. A new navigation test caught it.
- **A brand color that failed contrast.** The original blue measured 4.39:1 on white,
  below the 4.5:1 minimum, and no single shade passes on both light and dark
  backgrounds. The fix was a separate shade for each color scheme.
- **Budgets that let regressions through.** Mutation testing showed that one contrast
  failure still scored exactly 95 on accessibility, which passes a 95 budget. I made
  that audit a hard failure rather than trusting the score.
- **Tests that couldn't fail.** The image alt-text checks passed because no page had an
  image yet. A guard test now fails if there's nothing to check.
- **Dates a day early.** Dates written as midnight UTC displayed as the previous day west
  of UTC. The unit tests now run in a Pacific timezone, so the bug fails on every
  machine.

Every page currently scores 100 on all four Lighthouse categories in CI. The one
exception is the deliberately unindexed 404 page's SEO score.

## What's next

- Run the browser suites in Firefox and WebKit too, which first needs per-engine handling
  of the Tab key.
- Make the CI checks required on `main` once the repository is public.
- Consider screenshot-based visual regression for the key pages, kept to intentional
  updates only.
