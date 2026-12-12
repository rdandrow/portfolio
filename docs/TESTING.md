# How this site is tested

This is a small static site (Astro, no server code, almost no JavaScript), and the test
suite is the point of it. This document covers what can go wrong and why it matters,
how each risk is tested, which gates block a merge, how the tests are themselves tested,
and the real bugs this process caught.

To run things, see the [README](../README.md#testing). To change tests, the conventions
come from the agent-skills-kit plugins (`kit-testing:playwright-e2e`, `kit-ci:lighthouse-ci`, `kit-ci:ci-github-actions`), with this repo's facts in `.claude/project-profile.md`.

## Contents

- [Risk-based approach](#risk-based-approach)
- [Unit vs end-to-end: who tests what](#unit-vs-end-to-end-who-tests-what)
- [The suites](#the-suites)
- [Gates](#gates)
- [Testing the tests](#testing-the-tests)
- [Bugs found and fixed](#bugs-found-and-fixed)
- [Known limitations and accepted risks](#known-limitations-and-accepted-risks)
- [Changing the suite](#changing-the-suite)

## Risk-based approach

A portfolio site gets seconds of attention, often from someone judging QA skill, so a
visible defect costs more here than on most sites. Effort goes where a failure would be
most visible or most damaging, not evenly across the code.

| Risk                                                                      | Impact                                                             | How it's covered                                                                                                                                                         |
| :------------------------------------------------------------------------ | :----------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A page is broken, missing, or shows the wrong content                     | High: the first impression is the whole impression                 | Playwright: every route is 200 with its title and one `h1`; nav, 404, résumé, the home page's sections, the projects order. Expectations derived from the source content |
| An accessibility failure (contrast, keyboard trap, missing alt, no focus) | High: excludes visitors, and undercuts a QA portfolio specifically | axe on every route in light **and** dark mode; keyboard suite (skip link, observed tab order, visible focus at ≥ 3:1); structure checks; jsx-a11y lint; Lighthouse       |
| Broken internal link or asset (résumé, image, `#fragment`)                | High: "the QA engineer's site has a 404"                           | Blocking crawl from the home page: every link, fragment, and asset resolves, and no page is orphaned                                                                     |
| Broken external link                                                      | Medium: outside our control, and often transient                   | Weekly scheduled check that never blocks a merge                                                                                                                         |
| Bad share preview or poor indexing                                        | Medium: LinkedIn previews are a main traffic source                | Meta builder unit-tested; e2e checks titles, descriptions (unique), canonical, Open Graph/Twitter tags, OG image size, sitemap, robots, favicons; Lighthouse SEO         |
| Performance regression                                                    | Medium: slow on a phone means unread                               | Lighthouse CI mobile budgets on the median of 3 runs per page; Core Web Vitals warnings                                                                                  |
| Invalid case study content                                                | Medium: a typo in frontmatter could ship a broken page             | Zod schema (unit-tested) fails the build on invalid frontmatter                                                                                                          |
| Date, sort, and filter logic                                              | Low–medium: wrong order or an off-by-one date looks careless       | Unit tests, with the test timezone pinned west of UTC so date bugs fail on every machine                                                                                 |
| Layout breaks on small phones                                             | Medium                                                             | No horizontal overflow at 320px on every route                                                                                                                           |
| The tests themselves are wrong (vacuous, flaky, stale server)             | High: a green check that proves nothing is worse than none         | Mutation checks on every new test, `review-tests` review, `--repeat-each` flake runs, lint rules that ban hard waits, tests run against the production build             |
| Confidential or personal data published                                   | High and irreversible                                              | Process, not tests: content rules, and a manual review before the repo goes public (launch checklist)                                                                    |

## Unit vs end-to-end: who tests what

Two frameworks, each with a distinct job. Most tests are at the unit level, with fewer,
slower Playwright tests that check behavior rather than pixels.

**Vitest (unit)** tests pure logic in `src/lib/` and the e2e suite's own helpers:

- the case study schema (invalid frontmatter rejected, valid entries accepted)
- project sorting (by date, and the pinned listing order) and filtering (by tag, status)
- the SEO meta builder (title, description, canonical URL, Open Graph fields)
- date formatting and URL path helpers
- the e2e helpers: link classification, color contrast and alpha compositing, the
  focus-indicator rules
- the CI job-summary formatter

**Playwright (end-to-end)** tests the production build (`astro build` + `astro preview`)
in a real browser, since build output like the sitemap and meta tags only exists there.

**Test-first (TDD)** applies to logic and page behavior. Each page's test (200, title,
one `h1`) was written and seen failing before the page existed. Each helper's Vitest
tests were written and seen failing before the helper. Layout, styling, and copy are
deliberately **not** test-first: the accessibility, link, and Lighthouse gates cover
them without pinning pixels.

**Coverage** (v8) is a guide, not a gate: no thresholds, but the report is published
from every CI run.

## The suites

| Spec / location               | What it checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Tag                   |
| :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------- |
| `tests/e2e/pages.spec.ts`     | Every route 200 + title + one `h1`; no unfilled `TODO(user)` or `[Your …]` placeholder in any page (the résumé PDF's text is outside what these tests read); no horizontal overflow at 320px; fonts and every other request come from this site; hero links, headshot, and the checks panel; home "What I do" and its links (no repeated project cards); index in listing order; each card's status wording, tags, and first two key figures; the "How these projects are built" section and every study's link to it; each study's status wording, updated date, and key figures; case study links; card screenshots; résumé is a PDF; contact and its copy button; 404; primary nav and `aria-current` | —                     |
| `tests/e2e/seo.spec.ts`       | Per-page meta (title, description, canonical, indexable, OG/Twitter); unique titles and descriptions; 404 `noindex`; OG image; sitemap; robots.txt; favicons                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | —                     |
| `tests/e2e/a11y.spec.ts`      | axe (WCAG 2.0–2.2 A/AA + best practices) on every route, light and dark; serious/critical fail, minor/moderate are reported                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `@a11y`               |
| `tests/e2e/keyboard.spec.ts`  | Skip link is the first Tab stop and moves focus to `main`; Tab reaches every control once, in order, then leaves; every Tab stop visibly changes with ≥ 3:1 contrast, light and dark                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `@a11y @keyboard`     |
| `tests/e2e/structure.spec.ts` | Landmarks, labeled nav, `lang`; heading levels; image alt and dimensions; reduced motion; optimized cover images                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `@a11y`               |
| `tests/e2e/links.spec.ts`     | Internal crawl (links, fragments, assets, orphans): blocking. External links: scheduled only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `@links`, `@external` |
| `tests/e2e/visual.spec.ts`    | Full-page screenshots of the static pages and 404, light and dark, desktop and phone width, against committed Linux baselines (CI only; see below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `@visual`             |
| `tests/unit/*.test.ts`        | The Vitest suites listed above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | —                     |
| `lighthouserc.cjs`            | Lighthouse budgets on every page in the built sitemap, plus `/404`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | —                     |

How the e2e suite is built, so it stays trustworthy as content grows:

- **Page objects and fixtures** (`tests/e2e/pages/`, `fixtures.ts`). Specs never build
  locators or touch the DOM directly; ESLint enforces this.
- **Test data is derived, not hardcoded.** `tests/e2e/data/routes.ts` reads
  `src/content/projects/` and `src/lib/site.ts`. A new case study is covered by every
  suite, and the Lighthouse run, without editing a test.
- **No hard waits.** Web-first assertions only; `waitForTimeout`, `setTimeout`
  promises, `networkidle`, and `force` clicks are lint errors.
- **Guards against vacuity**, e.g. a test that fails if no case study has a cover image,
  so the image checks always exercise a real image.

## Gates

**Locally, before every commit:** `format:check`, `lint`, `check`, `test:unit`, and
`test:e2e` must pass.

**In CI** (`.github/workflows/ci.yml`, every pull request and every push to `main`),
three parallel jobs:

| Check                                       | Fails on                                                                             | Artifact            |
| :------------------------------------------ | :----------------------------------------------------------------------------------- | :------------------ |
| `Lint, types, and unit tests`               | formatting, ESLint (incl. jsx-a11y and Playwright rules), type errors, any unit test | `coverage`          |
| `E2E (Playwright, Chromium/Firefox/WebKit)` | any e2e test, including axe serious/critical violations and broken internal links    | `playwright-report` |
| `Lighthouse CI (mobile budgets)`            | any budget below (median of 3 runs per page)                                         | `lighthouse-report` |

Lighthouse budgets (mobile, simulated throttling):

| Assertion                                    | Budget             | Note                                                                                                                                                       |
| :------------------------------------------- | :----------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Performance                                  | ≥ 90               | Section 6                                                                                                                                                  |
| Accessibility, Best practices, SEO           | ≥ 95               | Section 6                                                                                                                                                  |
| `color-contrast`, `errors-in-console` audits | must pass          | **Tightened.** Each alone could fail while its category still met the budget (see bugs below)                                                              |
| LCP, CLS, TBT                                | 2.5 s, 0.1, 200 ms | Warnings only (early signal)                                                                                                                               |
| `/404` SEO category                          | not asserted       | **Written exception:** it's `noindex` by design, which caps SEO near 63. Its title, description, link-text, and crawlable-anchor audits are still asserted |

Budgets change only with a written reason in `lighthouserc.cjs`, the pull request, and
this document. No budget has been relaxed.

**Scheduled:** `.github/workflows/external-links.yml` checks every external link weekly.
Third-party sites are flaky, so this check never blocks a merge.

**Required checks:** the three CI checks become required on `main` at launch, when the
repository goes public. GitHub Free doesn't offer branch protection on private repos.

## Testing the tests

A test that can't fail is worse than no test. Every new or changed test is proven able
to fail:

- **Mutation checks.** Break the site behavior the test claims to check (remove a
  heading, drop alt text, lower a contrast, add `noindex`, block the main thread), and
  confirm that test fails for the right reason. Then revert.
- **CI proven red.** A temporary commit that added an image without alt text failed all
  three CI jobs, each for the right reason: lint `alt-text`, axe `image-alt [critical]`,
  and the Lighthouse accessibility and SEO categories (missing alt text counts against
  both). It was then reverted and the jobs went green.
- **Flakiness.** Changed specs are run with `--repeat-each=10` before merge. CI retries
  a failed test up to twice, and the first retry records a trace. A test that passes
  only on a retry still fails the run (`failOnFlakyTests`): a flaky test in our own
  code is a bug, not noise. The one exception is the scheduled external link check,
  where the flakiness belongs to third-party sites. CI runs e2e on one worker, as
  Playwright's CI guide recommends.
- **Review.** Every branch gets an automated code review, and branches that touch
  `tests/e2e/` get a dedicated test review. It checks coverage kept through refactors,
  mutations, flakiness, and traps that only spring when real content arrives.
- **Real build, fresh server.** e2e always builds and serves the site itself on a
  dedicated port, and both Playwright and Lighthouse refuse to start if their port is
  already taken, so neither can silently test a stale build.

## Bugs found and fixed

Real defects the process caught while building the site, each fixed before merge
(the site hasn't launched, so "production" below means the production build). PR
numbers refer to this repository.

**In the site**

1. **Current-page navigation silently lost in the production build.** With file-style
   builds the page's path is `/about.html` at build time, so the "current page" check
   never matched. The built site had no `aria-current` and no styling, while dev looked fine.
   Caught by a new navigation test during the page-object rewrite. Fixed test-first with
   a path normalizer that the canonical URL builder now also uses. (#8)
2. **Accent color failed WCAG AA contrast.** The original blue measured 4.39:1 on white
   and 4.05:1 on the dark background; no single shade passes 4.5:1 on both. Caught by a
   Lighthouse run. Fixed with a per-scheme accent (5.7:1 light, 7.1:1 dark). (#7)
3. **Reduced motion only partly honored.** Only the skip link respected it at first, and
   then delays still ran. Fixed with a global rule covering transitions, animations, and
   their delays, with a structure test. (#7)
4. **Cover images stretched and blurred.** Small screenshots were scaled up, the
   responsive `sizes` overstated the column, and covers weren't used as share images.
   Caught in review, with a deliberately small cover as the mutation. (#7)
5. **A placeholder link pointed at a stranger.** A `TODO` GitHub URL resolved to a real,
   unrelated account. Caught by the external link check. (#9)

**In the tests**

6. **Image checks that could never fail.** No page had an image, so alt and dimension
   checks passed vacuously. Fixed with a real placeholder cover and a guard test that
   fails if no case study has one. (#7)
7. **A page that was never tested.** Hand-maintained route lists in three specs all
   missed one case study. Fixed by deriving routes from the content directory. (#7, #9)
8. **A focus check that was too forgiving.** Any box-shadow counted as a focus indicator,
   and translucent colors were treated as opaque. Fixed: focus must change the resting
   style and meet 3:1 after alpha compositing. Mutations such as a faint 30%-opacity
   outline now fail. (#9)
9. **Tab order predicted, not observed.** The expected order came from a selector that
   got scroll containers and media wrong. The test now presses Tab and checks what
   actually received focus. (#9)
10. **Lint blind spots.** Hand-rolled `setTimeout` waits, assertions inside page objects,
    locators on non-`page` receivers, and raw DOM or keyboard access in specs all passed
    lint. Each was confirmed with a scratch spec and then banned. (#8, #9)
11. **Tests silently ran against a stale server.** Playwright reused a days-old
    background dev server instead of the current code. Testing the production build on a
    dedicated port fixed that case (#4), but a leftover server on that port was still
    reused without a rebuild. Found by reviewing these docs against the config, and closed
    by never reusing a server: a busy port now fails fast. (#13)

**In the gates**

12. **Budgets that let real regressions through.** Mutation testing showed that one
    contrast failure scored accessibility exactly 95, and one console error scored best
    practices 96. Both pass a ≥ 95 budget. Both audits are now hard errors. (#10)
13. **Lighthouse could audit the wrong server.** If its port was busy, the preview server
    moved ports and LHCI audited whatever was already there. It now refuses to start,
    verified with IPv4 and IPv6 dummy servers. (#10)
14. **A lint config that linted nothing.** The first repo-wide ESLint config reported
    zero errors because it matched no files. Caught by planting violations. (#11)
15. **The CI score table disagreed with the gate.** It showed one "representative" run
    instead of the per-category medians the budgets assert. Fixed test-first to compute
    medians the way Lighthouse CI does. (#12)

## Known limitations and accepted risks

- **Cross-browser keyboard tests use each engine's own convention.** The e2e suite runs
  in Chromium, Firefox, and WebKit. WebKit on macOS skips links on Tab by default
  (Safari's "Press Tab to highlight each item" is off), so locally the suite presses
  Option+Tab there, the way a Safari keyboard user reaches links. Linux WebKit, which
  CI runs, reaches links with plain Tab. The external link check runs in Chromium only,
  since it checks servers, not browsers.
- **Visual regression runs only on GitHub's Linux runner.** Screenshot baselines are
  only comparable on the machine image that made them (macOS and other Linux machines
  render text differently), so the `visual` project (Chromium) exists only there, and
  `test:e2e` elsewhere skips it. Baselines live in `tests/e2e/visual.spec.ts-snapshots/`
  and change only on purpose. In CI a missing baseline fails (`updateSnapshots: 'none'`)
  rather than being written and passing on retry. After an intended visual change, run
  the **Visual baselines** workflow on the branch
  (`gh workflow run visual-baselines.yml --ref <branch>`), delete the snapshot folder,
  download the run's `visual-baselines` artifact into it, review the images, and commit
  them. On a failed comparison, the expected, actual, and diff images are in the run's
  `playwright-report` artifact (`test-results/`). Case study pages aren't snapshotted,
  but the project index shows each study's card and the home page shows the size of the
  suite, so a new or changed case study, and any added or removed test, needs new
  baselines too. The footer's build-year line is masked so January doesn't
  break every baseline. A runner-image font update can also shift text; the same
  workflow fixes it.
- **The 404 page is audited by Lighthouse at `/404`, served with a 200.** Lighthouse
  refuses to audit a 404 response. The real 404 response (status, `noindex`, axe,
  keyboard) is covered by Playwright.
- **Lighthouse runs in light mode only**, for repeatable scores. Dark-mode contrast is
  gated by axe and the keyboard focus checks.
- **External links don't block merges** by design. A broken one shows up as a failed
  scheduled run within a week.
- **Required checks aren't enforced until launch** (GitHub Free, private repo). Until
  then, merges rely on the checks being visible on every pull request.
- **Coverage isn't gated** (section 6). It's published for every CI run.

## Changing the suite

- **Visual change:** expect `visual.spec.ts` to fail in CI; regenerate the baselines
  with the Visual baselines workflow (above) and commit them with the change.
- **New case study:** add the Markdown file. Every suite and the Lighthouse run pick it
  up from the content directory and the sitemap. Run `npm run generate:test-count`,
  since it adds tests. Its card changes the `/projects` screenshots and the count changes
  the home page's, so regenerate the visual baselines too.
- **Added or removed e2e test:** run `npm run generate:test-count`. A unit test fails
  until the home page's count matches the suite.
- **New page:** write its Playwright test first (200, title, one `h1`), add a page
  object, then build the page.
- **New logic:** a pure function in `src/lib/`, written test-first in Vitest.
- **New gate or changed check:** prove it can fail, both locally and with a temporary
  red commit in CI, and record it in the pull request.
- **Budget change:** a written reason in `lighthouserc.cjs`, the pull request, and this
  document. Tightening is welcome; relaxing needs agreement.
