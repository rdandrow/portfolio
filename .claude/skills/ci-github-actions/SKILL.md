---
name: ci-github-actions
description: How this repo's GitHub Actions CI is built and how to change, debug, or extend it — ci.yml jobs and status-check names, SHA-pinned actions, artifacts and job summaries, the scheduled external-link workflow, Dependabot, reproducing CI locally, reading failed runs with gh, and the launch-time required-checks ruleset. Use before editing anything in .github/, when a CI check fails or is flaky, when adding a new test command that CI should run, or when setting up branch rules.
---

CI is the portfolio piece (handoff section 6), so treat workflow changes like code:
small, reviewed, and proven able to fail.

## Layout

| File                                   | Trigger                                    | Blocking?                        |
| :------------------------------------- | :----------------------------------------- | :------------------------------- |
| `.github/workflows/ci.yml`             | `pull_request`, push to `main`, manual     | Yes (required at launch)         |
| `.github/workflows/external-links.yml` | weekly cron (Mon 13:17 UTC), manual        | Never; external sites are flaky  |
| `.github/dependabot.yml`               | monthly: grouped actions + npm minor/patch | PRs go through `ci.yml` like any |

`ci.yml` has three parallel jobs. Each does its own `npm ci` (npm cache via
`setup-node`), which is faster than sharing `node_modules` between jobs.

| Job id       | `name:` = status-check name      | Runs                                                  | Artifact            |
| :----------- | :------------------------------- | :---------------------------------------------------- | :------------------ |
| `quality`    | `Lint, types, and unit tests`    | `format:check`, `lint`, `check`, `test:coverage`      | `coverage`          |
| `e2e`        | `E2E (Playwright, Chromium)`     | `test:e2e` (its webServer builds and serves `dist/`)  | `playwright-report` |
| `lighthouse` | `Lighthouse CI (mobile budgets)` | `lhci` (builds, serves on 4323, 3 runs/page, medians) | `lighthouse-report` |

**Job `name:`s are the required-check names.** Renaming one silently drops it from the
ruleset (the PR then waits forever for a check that never reports). Rename only
together with the ruleset, and update the tables here and in `README.md`.

Coverage and Lighthouse scores are written to the run's job summary by
`scripts/ci-summary.ts` (pure formatting in `scripts/lib/ci-summary.ts`, unit-tested
in `tests/unit/ci-summary.test.ts`). Locally it prints to stdout:
`node scripts/ci-summary.ts lighthouse` after `npm run lhci`.

## Conventions (keep these when editing)

- **Pin every action to a full commit SHA** with the release as a comment:
  `uses: actions/checkout@<40-char sha> # v7.0.1`. Tags can be moved; SHAs can't.
  Dependabot bumps both. To pin a new action or bump by hand:
  `gh api repos/<owner>/<action>/releases/latest -q .tag_name`, then
  `gh api repos/<owner>/<action>/commits/<tag> -q .sha`. Use only official
  (`actions/*`) or well-maintained actions. Prefer a plain `run:` step over an action
  that just wraps an npm script.
- **Least privilege:** top-level `permissions: contents: read`, and
  `persist-credentials: false` on checkout. Grant more per job only when a step needs it.
  No secrets: the site is static (section 11). If one is ever needed, use repo secrets,
  never `pull_request_target`.
- **Node from `.nvmrc`** (`node-version-file`), never a hardcoded version.
- **CI runs npm scripts, not inline commands**, so `npm run <x>` locally is exactly what
  CI ran. A new suite gets an npm script first, then a step.
- **Artifacts** upload with `if: ${{ !cancelled() }}` (so failures keep their report),
  `retention-days: 14`, `if-no-files-found: ignore`. Dot-directories need
  `include-hidden-files: true` (`.lighthouseci/`).
- **Don't cache Playwright browsers.** `npx playwright install --with-deps chromium` each
  time (Playwright's CI guide: restoring takes about as long as downloading, and the OS
  deps can't be cached).
- **Chromium only** for now (user decision, 2026-11-28). Firefox/WebKit are a
  follow-up: Tab-key focus behavior differs across engines (WebKit on macOS skips links
  by default), so the keyboard suite needs per-browser handling before adding projects
  to `playwright.config.ts`.
- **Concurrency:** a newer push cancels the superseded run on PR branches; runs on `main`
  always finish.
- **`timeout-minutes` on every job**, so a hung server can't burn the minute quota.
  Private repo on GitHub Free: 2,000 Linux minutes/month. A full CI run uses about 3
  runner jobs × a few minutes. Check usage before adding browsers or matrix entries.

### CI-only behavior in configs (all keyed off `process.env.CI`, which Actions sets)

- `playwright.config.ts`: `forbidOnly`, `retries: 2`, `reuseExistingServer: false`, and
  the `github` reporter (failure annotations on the PR). Retries surface as "flaky" in
  the report. A test that only passes on retry is a bug: see `playwright-debug`.
- `lighthouserc.cjs`: adds `--no-sandbox` only when `GITHUB_ACTIONS` is set (not `CI`),
  because GitHub's Ubuntu runners restrict the user namespaces Chrome's sandbox needs.
  `CI=1` locally keeps the sandbox on.
- `vitest.config.ts`: `reportOnFailure: true`, so failing unit runs still produce the
  coverage artifact and summary.

## Reproduce a CI failure locally

```sh
nvm use && npm ci                 # same Node and lockfile as CI
CI=1 npm run test:e2e             # CI's retries, forbidOnly, reporter, fresh server
CI=1 npm run lhci                 # same audits (sandbox stays on; only GitHub runners drop it)
```

If it passes locally but fails in CI, suspect: timing on the slower 4-vCPU runner (see
`playwright-debug`), Linux font rendering (layout or overflow differences), timezone
(Vitest pins `TZ`; Playwright doesn't), or case-sensitive paths (macOS is
case-insensitive, Linux isn't: `import './Foo'` for `foo.ts` breaks only in CI).

## Read a failed run

```sh
gh pr checks --watch                            # this branch's PR checks, live
gh run list --workflow ci.yml --branch "$(git branch --show-current)" --limit 5
gh run view <run-id> --log-failed               # just the failing steps' logs
gh run download <run-id> -n playwright-report -D "$SCRATCH/pw"   # then:
npx playwright show-report "$SCRATCH/pw/playwright-report"
gh run download <run-id> -n lighthouse-report -D "$SCRATCH/lh"   # HTML reports per run
gh run rerun <run-id> --failed                  # only after diagnosing; never to "fix" flakes
gh workflow run external-links.yml              # trigger the scheduled check by hand
```

Traces are recorded `on-first-retry`, so a test that failed then passed has a trace in
`test-results/` inside the `playwright-report` artifact.

## Changing CI

1. Edit the workflow on a `chore/` or `feature/` branch, never on `main`.
2. Prove a new or changed gate can fail: push a deliberately broken commit to the PR (or
   run the broken command locally with `CI=1`), see the check go red, then revert. Say so
   in the PR's test plan.
3. GitHub validates workflow syntax only on push (no actionlint locally: no Go or Docker
   on this machine). A YAML or expression error shows as a run that fails instantly with
   "Invalid workflow file". Check `gh run list` right after pushing.
4. Update this skill, `README.md` (Continuous integration section), and
   `docs/TESTING.md` (from build order step 11) when jobs, checks, or artifacts change.

## Required checks at launch (build order step 14)

GitHub Free can't protect branches on private repos (the API returns 403), so the
checks are visible but not enforced until the repo goes public. Then, **with the
user's approval** (it changes repo settings), create a ruleset:

```sh
gh api -X POST 'repos/{owner}/{repo}/rulesets' --input - <<'JSON'   # gh fills in this repo
{
  "name": "main: require CI",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0, "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false, "require_last_push_approval": false,
        "required_review_thread_resolution": false } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "Lint, types, and unit tests" },
          { "context": "E2E (Playwright, Chromium)" },
          { "context": "Lighthouse CI (mobile budgets)" }
        ] } }
  ]
}
JSON
```

Check the current rulesets API docs first (fields change). Never require
`External link check`: it's non-blocking by design.
