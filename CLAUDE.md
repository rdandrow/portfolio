# Portfolio site

Static personal portfolio for a QA automation engineer, built from a fixed spec: the
"Portfolio Website: Implementation Handoff"
(`docs/implementation-guides/portfolio-handoff.md`, private and gitignored, never committed). The site is
deliberately simple; the test suite and CI are the portfolio piece.

Astro 7 (TypeScript strict) · Tailwind v4 via `@tailwindcss/vite` · Markdown content
collection · Vitest + Playwright · npm · Node from `.nvmrc` · Cloudflare Pages.

## Skills — load before acting

Shared workflows come from the [agent-skills-kit](https://github.com/rdandrow/agent-skills-kit)
plugins (enabled in `.claude/settings.json`). This repo's facts for them (commands,
ports, plan source, PR body, CI) live in `.claude/project-profile.md`.

- `kit-dev:work-step`: the next step of the handoff's section 8 build order, a fix, or a feature.
  Every change to how the site behaves goes through it, however small (a one-line rule, a
  changed default): load it before the first edit.
- `kit-dev:run-locally`: dev/build/preview servers and their gotchas.
- `kit-dev:wrap-up`: end of a session: clean up, record lessons, hand off.
- `kit-testing:playwright-e2e`: page objects, fixtures, locators, and assertions for any e2e test change.
- `kit-testing:playwright-debug`: failing or flaky e2e tests.
- `kit-testing:review-tests`: after `/code-review`, on any branch that changes `tests/e2e/`.
- `kit-browser:browser-check`: keyboard, focus, and visual checks.
- `kit-ci:ci-github-actions`: anything in `.github/`, failing CI runs, required checks.
- `kit-ci:lighthouse-ci`: running, reading, or changing the Lighthouse budgets.
- `kit-ci:watch-pr-ci`: after every push to a PR: wait for checks, then act on pass/fail.
- `kit-ci:dependency-upgrades`: Dependabot PRs and audit fixes.

Local skills (this repo only):

- `portfolio-conventions`: fixed decisions, placeholders, and what never to invent.
- `new-case-study`: adding or editing a file in `src/content/projects/`.
- `publish-resume`: building the public résumé and replacing `public/resume.pdf`.

## Commands

```sh
npm run lint           # ESLint: JS/TS, .astro (+ jsx-a11y), stricter Playwright rules in tests/e2e
npm run format         # Prettier --write; format:check verifies (CI gates it from step 10)
npm run check          # astro check (type-check); `astro build` does NOT type-check
npm run test:unit      # Vitest (tests/unit); test:unit:watch for the TDD loop
npm run test:e2e       # builds, serves dist on :4322, runs Playwright (tests/e2e)
npm run test:a11y      # just @a11y (axe light+dark, keyboard, structure); test:links for the crawl
npm run test:coverage  # Vitest + v8 coverage report in coverage/ (guide, not a gate)
npm run lhci           # build + Lighthouse CI on :4323, 3 mobile runs/page, median budgets (~3.5 min)
npm run build          # required before calling any step done
npm run generate:test-count  # after adding/removing e2e tests or case studies (home page count; a unit test checks it)
npm run generate:images  # regenerate favicons + OG image after editing src/lib/site.ts
```

All of `format:check`, `lint`, `check`, `test:unit`, and `test:e2e` must pass before every commit.
**Push, open or edit a PR, or run a GitHub workflow only with the user's OK, every time**
(`.claude/settings.json` makes Claude Code ask). Commit locally as you go; that needs no
OK. **One standing exception:** when CI fails on an open PR you're watching, fix it without asking,
including the pushes and Visual baselines runs the fix needs. Never weaken a check to pass it. Before asking to push a branch, run the `/code-review` skill on it (`high main...HEAD`) and
resolve its findings, then `kit-testing:review-tests` if `tests/e2e/` changed. See
`kit-dev:work-step`.

## Where things live

- `src/lib/site.ts`: the only home for name, role, email, social links, and site URL.
  Never hardcode these elsewhere.
- `src/lib/seo.ts`: meta builder. Pages pass a bare `title` and a unique `description`
  to `BaseLayout`.
- `src/lib/project-schema.ts`: case study schema (zod from `astro/zod`, so it can be
  unit-tested outside Astro).
- `src/lib/test-suite.ts`: the test count and named checks in the home hero, held to the real
  suite by `tests/unit/test-suite.test.ts`.
- `src/styles/global.css`: color and font tokens, plus `.link`, `.tag`, `.container-page`, and
  `.ruled-row`. Use these, never raw Tailwind grays.
- `src/lib/projects.ts`, `src/lib/format.ts`, `src/lib/url.ts`: pure helpers, all unit-tested.
- `.github/workflows/`: `ci.yml` (the gate: quality, e2e, lighthouse jobs) and
  `external-links.yml` (weekly, non-blocking). `scripts/ci-summary.ts` writes run summaries.
- `tests/e2e/`: page objects in `pages/`, fixtures in `fixtures.ts`, route data in
  `data/routes.ts`. Specs never build locators or import from `@playwright/test`.

## Rules

- TDD for logic and page behavior: write the failing Vitest/Playwright test, run it and
  see it fail, then implement. Don't force tests onto layout, styling, or copy.
- Never invent personal facts or include confidential/employer material. Use
  `[Your Name]` / `TODO(user):` placeholders.
- URLs have no trailing slash (`build.format: 'file'`, `trailingSlash: 'never'`).
- One feature branch per build step, merged through a PR. Never commit directly to `main`.
- Don't create or modify repos, domains, or hosting accounts without asking.
- Follow current official docs for Astro, Tailwind, Playwright, Lighthouse CI, and
  Cloudflare; versions here are newer than most training data.
