# Project profile

<!--
Read by agent-skills-kit skills (kit-dev, kit-testing, kit-browser, kit-ci).
Facts about THIS repo only. The workflows live in the kit; fixed product decisions live
in the `portfolio-conventions` skill.
-->

## Stack

Static personal portfolio: Astro 7 (TypeScript strict), Tailwind v4 via
`@tailwindcss/vite`, Markdown content collection, Vitest + Playwright, npm, Node from
`.nvmrc`, Cloudflare Pages. No backend, no `.env`, no server runtime. If something
doesn't render, it's a build-time or markup issue.

- **Published formats:** none that another program reads, apart from the standard sitemap and
  `robots.txt` the build writes. The one format people write here is a case study's
  frontmatter (`src/content/projects/*.md`): schema and type in `src/lib/project-schema.ts`,
  described in the `portfolio-conventions` skill, tests in
  `tests/unit/project-schema.test.ts`. It has no version number: every study is in this repo
  and the build checks them all, so a schema change updates them in the same PR.

## Run

- **Start:** `npm run dev` with the Bash tool's `run_in_background`. Astro detects an
  agent and **auto-backgrounds the dev server as a detached daemon**, so the command
  exits 0 almost at once while the server keeps running. Use `npx astro dev status`
  (prints the real URL and pid), `npx astro dev stop`, and `npx astro dev logs`, not the
  exit code. For a foreground server that a script owns,
  add `-- --ignore-lock`.
- **Ready check:** `curl -sf -o /dev/null -w '%{http_code}\n' http://localhost:4321/`, which is usually ready by
  the time `npm run dev` returns.
- **Port:** dev and `npm run preview` default to **4321**, and move to the next free
  port if it's taken (the real URL is in the log). e2e uses **4322**, LHCI **4323**.
- **Status / stop:** `npx astro dev status` **and** `npx astro preview status` first,
  since an earlier turn's daemon may still be serving. `npm run preview` **also**
  auto-backgrounds when an agent runs it (`npx astro preview status` / `stop` /
  `logs`), and if 4321 is taken it lands on 4322, which then blocks e2e. Stop with `npx astro dev stop`, which frees the port on its
  own (verified). A foreground `--ignore-lock` server forks an `astro` child, so free
  its port too.
- **Services:** n/a
- **Production build:** `npm run build` → `dist/`. Required before calling any step
  done. The content schema, sitemap, and some SEO tags are only validated at build
  time. `astro build` does **not** type-check, so also run `npm run check`.
  `build.format: 'file'`: pages are `dist/about.html`, not `dist/about/index.html`.
- **Worktree setup:** inside the worktree, `npm ci`, then `npx astro sync` so the
  `.astro/` types exist before lint and unit tests (`npm run check` and `npm run build`
  would write them, but they run later in the baseline). There's no `.env`. The plan
  source in `docs/implementation-guides/` is gitignored: read it from the main checkout,
  and never copy it into a worktree. A server started from the worktree takes the next
  free port, so give it an explicit `--port` outside 4321 to 4323 (dev, e2e, LHCI), and
  check `npx astro dev status` / `npx astro preview status` first.
- **Content schema changes don't reach the dev server.** After adding a field to
  `src/lib/project-schema.ts`, `npm run dev` kept serving case studies without it, through
  restarts, `npx astro sync --force`, and touching `src/content.config.ts` (seen 2026-12-12,
  cause not found). `npm run build` picks it up, so review such a change with
  `npm run build && npm run preview`, and rebuild after each edit.
- **Quirks:** Tailwind classes only apply if the layout in use imports
  `src/styles/global.css`. Keep that import in any new layout.
- **Images:** n/a (no container images)

## Test

- **Baseline (all gates):** first rule out stale servers: `npx astro dev status`,
  `npx astro preview status`, and `lsof -nP -iTCP:4321-4323 -sTCP:LISTEN`. Stop only
  what you started; ask about the rest. Then
  `npm run format:check && npm run lint && npm run check && npm run test:unit && npm run test:e2e`
- **Unit / one test:** `npm run test:unit` (Vitest, `tests/unit/`);
  `npx vitest run tests/unit/<file>`; `npm run test:coverage` (a guide, not a gate)
- **Timezone:** Vitest pins `TZ: 'America/Los_Angeles'` (`vitest.config.ts`), so date
  bugs fail on every machine. **Playwright doesn't pin it**: e2e date assertions run
  in the machine's zone, which is UTC on CI runners.
- **Scoped runs:** n/a (single Astro site, not a monorepo).
- **E2E:** `npm run test:e2e` builds the site and serves `dist/` with `astro preview` on
  **:4322**, so tests run against the production build. `reuseExistingServer` is off
  everywhere: a busy 4322 fails fast with "already used". Free it with
  `lsof -ti:4322 -sTCP:LISTEN | xargs -r kill`, but only if you started that server.
  One file: `npx playwright test tests/e2e/<spec>`; by title: `-g "<title>"`.
  Groups: `npm run test:a11y` (@a11y), `test:links` (internal crawl),
  `test:links:external` (non-blocking, scheduled, Chromium only). Projects: `chromium`,
  `firefox`, `webkit` (added 2026-12-08). `SitePage.pressTab()` sends Option+Tab for
  WebKit on macOS, which otherwise skips links; Linux WebKit uses plain Tab. One
  browser: `--project=<name>`. A fourth project, `visual` (Chromium, `@visual`,
  `tests/e2e/visual.spec.ts`), exists **only on GitHub's Linux runner** (`GITHUB_ACTIONS` + linux): its
  baselines are CI's, so local `test:e2e` skips it. CI sets `updateSnapshots: 'none'`, so
  a missing baseline fails. Never commit macOS baselines; refresh with
  `gh workflow run visual-baselines.yml --ref <branch>`, then `rm -rf` the snapshot
  folder and `gh run download <id> -n visual-baselines -D tests/e2e/visual.spec.ts-snapshots`.
  A case study change alters the `/projects` cards, and any change in the number of e2e
  tests alters the count on `/`, so both need new baselines.
- **Types / lint / format:** `npm run check` (`astro check`); `npm run lint` (ESLint,
  which enforces the e2e conventions below); `npm run format` / `format:check`
  (Prettier).
- **Generated code:** `npm run generate:images` regenerates favicons and the OG image
  after editing `src/lib/site.ts`. `npm run generate:test-count` rewrites
  `src/data/test-suite.json` after e2e tests or case studies are added or removed (a unit
  test fails until you do). Both outputs are committed, not gitignored.
- **Mutation testing:** manual only (see `kit-testing:review-tests`). Each e2e run
  rebuilds the site, so batch mutations.
- **Test locations:** `tests/unit/` (Vitest; pure logic lives in `src/lib/` and
  `tests/e2e/support/*.ts`); `tests/e2e/`:
  - `fixtures.ts`: specs import `test` / `expect` only from here (lint)
  - `pages/`: page objects extending `SitePage`; components in `pages/components/`;
    barrel `pages/index.ts`
  - `data/routes.ts`: routes, titles, and case-study facts derived from `src/` (YAML
    parsed, never regex)
  - `support/`: `SiteFiles`, `AccessibilityScanner`, `crawl.ts`, pure helpers
  - tags: `@a11y`, `@keyboard`, `@links`, `@external` (excluded unless `LINKS_EXTERNAL=1`)
  - lint bans in specs: locators, `evaluate*`, `keyboard` / `mouse`, `@playwright/test`
    imports, hard waits, `force: true`, and non-web-first assertions. There's no
    `expect` in `pages/` or `support/`.
  - a new site page needs a page object, an export in `pages/index.ts`, a fixture, and
    an entry in `data/routes.ts`.

  Full map of suites and gates: `docs/TESTING.md`.

## Plan

- **Source of work:** section 8 (build order) of the handoff,
  `docs/implementation-guides/portfolio-handoff.md`. It's Markdown, so `grep -n` it and
  read only the section you need. The folder holds private guides: it's gitignored
  except its README, and CI fails if anything else there, any handoff copy, or any PDF
  other than `public/resume.pdf` is tracked. New guides go there too, as Markdown. The
  guides exist only in the author's main checkout, not in clones, worktrees, CI, or
  cloud sessions, so ask the user if they're missing. Never copy a guide elsewhere in
  the repo; use the scratchpad.
- **Picking the next item:** `git log --oneline -15` and `gh pr list --state all`. PR
  titles and bodies name the "build order step N" they implemented.
- **Done when:** each step's "done when" in section 8. Also check section 6 (testing
  requirements), 9 (acceptance criteria), and 13 (risks).
- **Conventions skill:** `portfolio-conventions` (fixed decisions, pending user items,
  section 6 quality bar). `new-case-study` covers files in `src/content/projects/`.

## Branching

- **Base branch:** `main`. Never commit to it directly.
- **Branch names:** `feature/<short-name>` for build steps, `chore/<short-name>` for
  tooling and cleanup.
- **Merge method:** merge commits (hashes on `main` match the branch).
- **Stacked PRs:** allowed. Branch from the newest unmerged step and say it's stacked.
- **PR body:** Summary ("Implements build order step N (section 8)"), **Done when (per
  section 8, step N)**, Test plan (format/lint, `check`, unit and e2e counts, mutation
  check, /code-review, `review-tests` if `tests/e2e/` changed, CI run link), and
  **Still placeholder (`TODO(user)`)**.
- **Audit fixes:** on the audited PR's own branch, pushed to that PR. Open a PR only when the
  branch has none.

## Browser

- **Harness:** no repo browser harness. Use browser MCP tools for single actions, and
  scratch specs `tests/e2e/_scratch-*.spec.ts` (the configured `testDir`, gitignored)
  for anything multi-step. Run with `--project=chromium` and delete them when done.
  **Don't use the kit's `scratch-check.template.ts` here.** It imports from
  `@playwright/test`, which this repo's lint forbids in specs. Import `{ test, expect }`
  from `./fixtures`, and use page-object fixtures and methods such as
  `sitePage.skipLink` and `pressTab()`. If a check needs a missing locator, add it to
  the page object; it's probably worth keeping.
- **URLs / accounts:** `/`, `/projects`, `/projects/<slug>`, `/about`, `/contact`, a
  404 page, `/resume.pdf`. No logins.
- **Viewports / themes:** desktop and phone width, light and dark (system setting),
  plus keyboard focus order and reduced motion.
- **Stale-build guard:** e2e refuses a busy 4322 (above). For manual checks, the dev
  server reflects the working tree.
- **PR screenshots:** n/a so far. If needed, use the kit's `publish-shots.sh`.
- **Tool quirks:** `mcp__client__runPlaywrightCode` reliably hangs or returns
  "interrupted before a result was received" for anything beyond one action, so don't
  loop it. `navigatePage` and `screenshotPage` can also report "interrupted" after
  succeeding. Check the page-list banner's title and URL before retrying, retry at
  most once, and fall back to a scratch spec.

## CI

- **Workflows:** `.github/workflows/ci.yml` runs on PRs, pushes to `main`, and manual
  dispatch, with three parallel jobs: `quality`, `e2e`, `lighthouse`.
  `external-links.yml` runs weekly (Mon 13:17 UTC) and manually, and is never blocking.
  `visual-baselines.yml` is manual only: it regenerates the visual baselines on Linux
  and uploads them as `visual-baselines` (never commits).
  `.github/dependabot.yml` is monthly: grouped actions, plus npm minor/patch.
- **Required checks:** job names `Lint, types, and unit tests`,
  `E2E (Playwright, Chromium/Firefox/WebKit)`, `Lighthouse CI (mobile budgets)`. Renaming a job drops
  it from the ruleset. The ruleset `main: require CI` (on since 2026-12-17) requires all three,
  up to date with `main`, through a pull request, merge commits only. Never require
  `External link check`.
- **Artifacts:** `coverage`, `playwright-report` (visual expected/actual/diff images in
  `test-results/`), `lighthouse-report`, `visual-baselines`. Run summaries
  come from `scripts/ci-summary.ts`, a thin CLI. The formatting logic is in
  `scripts/lib/ci-summary.ts`, test-driven in `tests/unit/ci-summary.test.ts`.
  `node scripts/ci-summary.ts lighthouse` reads the **last successful** LHCI run's
  manifest, so after a failed `npm run lhci` it reports older scores.
- **Docs to keep in step:** when jobs, checks, artifacts, or budgets change, update
  this section, the README's CI section, **and `docs/TESTING.md`**. The public "How
  this site is tested" case study is drawn from it.
- **CI quirks:** `playwright.config.ts` sets `forbidOnly`, `retries: 2`,
  `failOnFlakyTests` (a pass on retry fails the run), `workers: 1`, and the `github`
  reporter, with traces `on-first-retry`. `lighthouserc.cjs` adds
  `--no-sandbox` only when `GITHUB_ACTIONS` is set. `vitest.config.ts` sets
  `reportOnFailure: true`. A full run takes about 5 min; Lighthouse is the long pole at
  about 4.5 min.
- **Lighthouse / perf budgets:** `npm run lhci` (about 3.5 min) builds, serves `dist/`
  on **:4323**, and audits every sitemap URL plus `/404`: 3 mobile runs each, with the
  median asserted. Budgets are in `lighthouserc.cjs`: perf ≥ 0.90; a11y, best
  practices, and SEO ≥ 0.95; `color-contrast` and `errors-in-console` as errors; LCP,
  CLS, and TBT as warnings. `/404` turns off only the SEO category. The config refuses
  to run if 4323 is busy, `dist/` is missing, or Chromium is missing. Loosening a
  budget needs a reason in the config comment, the PR, and `docs/TESTING.md`, plus the
  user's OK. For a quick single page:
  `npx lhci autorun --collect.numberOfRuns=1 --collect.url=http://localhost:4323/about`
  after a build.
- **Workflow validation:** no `actionlint` here (no Go or Docker on this machine).
  GitHub validates on push, and a YAML or expression error fails within seconds with
  "Invalid workflow file". Check `gh run list` right after pushing.
- **Minutes:** the repo is public (since 2026-12-17), so standard GitHub-hosted runners
  are free. Still keep runs lean: a full run takes about 5 min.

## Dependencies

- **Package managers / lockfiles:** npm (`package-lock.json`). Install with `npm ci`.
- **Upgrade policy:** Dependabot monthly. Actions and npm minor/patch are grouped;
  majors come as single PRs.
- **Held packages:** `typescript` at **6.0.x**, pinned `~6.0.3` (since 2026-11-28).
  - **Why:** `typescript-eslint` 8.74.0 accepts only `<6.1.0`, and `@astrojs/check`
    0.9.12 accepts only `^5 || ^6`. TypeScript 7 failed `npm ci` with ERESOLVE (#15),
    and a 6.1.x would fail the same way.
  - Dependabot was told to ignore 7.x on #15, so **no PR will announce when support
    arrives**.
  - **Re-check** at every monthly Dependabot triage, with
    `npm view @astrojs/check peerDependencies` and
    `npm view typescript-eslint peerDependencies`.
  - When both accept the next version, upgrade with `kit-ci:dependency-upgrades`
    section 3 on `chore/upgrade-typescript-<v>`. Then comment
    `@dependabot unignore typescript` on #15, otherwise the ignore silently suppresses
    every later 7.x update, security fixes included.
  - Last re-checked 2026-12-08: still blocked (`typescript-eslint` 8.75.0 caps at
    `<6.1.0`; `@astrojs/check` 0.9.12 at `^6`; TypeScript latest is 7.0.2).
- **Tooling traps:** a `@playwright/test` bump needs `npx playwright install chromium firefox webkit`
  (Lighthouse uses Playwright's Chromium too).

## Audit

- **Gates:** the **Baseline** line in **Test**, and `npm run lhci` (about 3.5 min) when the PR
  changes a page, a style, an image, or a script. The visual checks (`@visual`) run only on
  GitHub's Linux runner, so read their result in CI's `e2e` job. Name each gate that was
  skipped.
- **Lenses:**
  - **What a change makes public.** When a PR publishes something or links to it (this repo, a
    résumé, a repo that was private), look past the diff at the GitHub settings and the
    history it exposes. Found: secret scanning and push protection were off after this repo
    went public (#38).
- **Probes:**
  - **A helper in `src/lib/`, in plain Node:** a scratch `.mts` outside the repo that imports
    the file by its absolute path, with its `.ts` extension, runs with `node <file>`.
  - **A page:** a scratch spec (**Browser → Harness**), against the production build.
  - **The deployed branch:** Cloudflare Pages comments a preview URL on each PR.
- **Report:** a new PR comment headed "Audit report", posted once the user has answered its
  decisions, then a second one headed "Audit report: CI" once CI has finished. Never in the
  PR body.
