# Portfolio site

Static personal portfolio for a QA automation engineer, built from a fixed spec: the
"Portfolio Website: Implementation Handoff" PDF
(`/Users/ryandandrow/Documents/Portfolio Website Implementation Handoff.pdf`). The site is
deliberately simple; the test suite and CI are the portfolio piece.

Astro 7 (TypeScript strict) · Tailwind v4 via `@tailwindcss/vite` · Markdown content
collection · Vitest + Playwright · npm · Node from `.nvmrc` · Cloudflare Pages.

## Skills — load before acting

- `build-step`: executing the next step of the handoff's section 8 build order.
- `portfolio-conventions`: fixed decisions, placeholders, and what never to invent.
- `new-case-study`: adding or editing a file in `src/content/projects/`.
- `run-locally`: dev/build/preview servers and their gotchas.
- `playwright-e2e`: page objects, fixtures, locators, and assertions for any e2e test change.
- `playwright-debug`: failing or flaky e2e tests.
- `review-e2e`: after `/code-review`, on any branch that changes `tests/e2e/`.
- `manual-browser-check`: keyboard, focus, and visual checks.
- `ci-github-actions`: anything in `.github/`, failing CI runs, required checks.
- `lighthouse-ci`: running, reading, or changing the Lighthouse budgets.
- `watch-pr-ci`: after every push to a PR: wait for checks, then act on pass/fail.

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
npm run generate:images  # regenerate favicons + OG image after editing src/lib/site.ts
```

All of `format:check`, `lint`, `check`, `test:unit`, and `test:e2e` must pass before every commit.
Before pushing a branch, run the `/code-review` skill on it (`high main...HEAD`) and
resolve its findings, then the `review-e2e` skill if `tests/e2e/` changed. See the
`build-step` skill.

## Where things live

- `src/lib/site.ts`: the only home for name, role, email, social links, and site URL.
  Never hardcode these elsewhere.
- `src/lib/seo.ts`: meta builder. Pages pass a bare `title` and a unique `description`
  to `BaseLayout`.
- `src/lib/project-schema.ts`: case study schema (zod from `astro/zod`, so it can be
  unit-tested outside Astro).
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
