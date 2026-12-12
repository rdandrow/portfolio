# Portfolio

[![CI](https://github.com/rdandrow/portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rdandrow/portfolio/actions/workflows/ci.yml)

A personal portfolio and brand site: a fast, accessible, static site built
with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com).

**Live site:** <https://ryandandrow-portfolio.pages.dev>

The site is deliberately simple. The test suite and CI are the portfolio piece:

- Playwright end-to-end tests
- axe accessibility checks in light and dark mode
- keyboard and focus checks
- link checks
- Lighthouse CI performance budgets

They all run on every pull request. [`docs/TESTING.md`](docs/TESTING.md) explains the
risk-based approach, the gates, and the bugs they caught. The "How this site is tested"
case study (`src/content/projects/how-this-site-is-tested.md`, at
`/projects/how-this-site-is-tested`) is the short version.

## Prerequisites

- **Node.js**: the version in [`.nvmrc`](.nvmrc), currently 26. With
  [nvm](https://github.com/nvm-sh/nvm): `nvm install && nvm use`.
- **npm**: comes with Node. This repo uses npm and `package-lock.json`. Don't use yarn or pnpm.
- **Git**, and the [GitHub CLI](https://cli.github.com/) (`gh`) if you want to read CI
  runs from the terminal.
- macOS, Linux, or WSL. CI runs on Ubuntu.

## Getting started

```sh
git clone https://github.com/rdandrow/portfolio.git
cd portfolio
nvm use                              # the Node version pinned in .nvmrc
npm ci                               # exact dependency versions from the lockfile
npx playwright install chromium firefox webkit  # e2e browsers; Lighthouse uses Chromium (one time)
npm run dev                          # http://localhost:4321
```

On Linux, add `--with-deps` to that install to also get the browsers' system
libraries.

Check that everything works (about 1 minute):

```sh
npm run format:check && npm run lint && npm run check && npm run test:unit && npm run test:e2e
```

## Commands

Run from the project root.

| Command                       | What it does                                                                         |
| :---------------------------- | :----------------------------------------------------------------------------------- |
| `npm run dev`                 | Dev server with hot reload at `localhost:4321`                                       |
| `npm run build`               | Production build to `dist/` (also validates case study frontmatter)                  |
| `npm run preview`             | Serve the production build locally                                                   |
| `npm run format`              | Format everything with Prettier (`format:check` verifies without writing)            |
| `npm run lint`                | ESLint: JS/TS, `.astro` templates (with jsx-a11y), and the Playwright conventions    |
| `npm run check`               | Type-check `.astro` and `.ts` files (`astro check`; `build` does not type-check)     |
| `npm run test:unit`           | Vitest unit tests (`test:unit:watch` for the TDD loop)                               |
| `npm run test:coverage`       | Unit tests with a v8 coverage report in `coverage/` (a guide, no thresholds)         |
| `npm run test:e2e`            | Build, serve on :4322, run every blocking Playwright suite                           |
| `npm run test:a11y`           | Only the axe (light + dark), keyboard, and structure checks                          |
| `npm run test:links`          | Only the internal link crawl (links, `#fragments`, assets, orphans)                  |
| `npm run test:links:external` | External links. Non-blocking; CI runs it weekly                                      |
| `npm run test:visual`         | Screenshot comparisons. Linux only, so CI runs them; see `docs/TESTING.md`           |
| `npm run lhci`                | Build, then Lighthouse CI: every page 3× on mobile, budgets on the median (~3.5 min) |
| `npm run generate:images`     | Regenerate favicons and the default share image from `src/lib/site.ts`               |
| `npm run generate:test-count` | Update the home page's test count after adding or removing e2e tests                 |

## Testing

[`docs/TESTING.md`](docs/TESTING.md) has the full strategy. Day to day:

- **Before every commit:** `format:check`, `lint`, `check`, `test:unit`, and `test:e2e`
  must all pass. CI runs the same commands.
- **Writing logic test-first:** run `npm run test:unit:watch`, write a failing test in
  `tests/unit/`, then make it pass in `src/lib/`.
- **E2E tests** run against the production build, not the dev server, on a dedicated
  port (4322). They always build the site first, so you don't need a separate
  `npm run build`, and they refuse to start if something is already on that port.
  New specs use the page objects in `tests/e2e/pages/` and import `test`/`expect` from
  `tests/e2e/fixtures.ts`. Lint enforces both.
- **Run one test:** `npx playwright test tests/e2e/pages.spec.ts -g "404"`. Add
  `--headed` to watch it, or `--ui` for Playwright's UI mode.
- **After a failure:** `npx playwright show-report` opens the HTML report, with traces
  for retried tests.
- **Lighthouse:** `npm run lhci` takes a few minutes. Reports go to
  `.lighthouseci/reports/`. Open any `.report.html` in a browser.

### Troubleshooting

| Symptom                                           | Fix                                                                                                             |
| :------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------- |
| `Executable doesn't exist` / `Chromium not found` | `npx playwright install chromium firefox webkit`                                                                |
| `lighthouserc: port 4323 is already in use`       | A previous run is still serving. `lsof -ti:4323 -sTCP:LISTEN \| xargs kill`                                     |
| `http://localhost:4322 is already used`           | Same, with `4322`                                                                                               |
| `npm run dev` returns immediately                 | Astro may have started it in the background. `npx astro dev status` / `npx astro dev stop`                      |
| Build fails with a frontmatter or schema error    | A case study in `src/content/projects/` doesn't match `src/lib/project-schema.ts`. The error names the field    |
| `npm ci` warns about `install-scripts` (fsevents) | Safe to ignore. npm blocks unapproved install scripts by default, and fsevents works without its fallback build |
| Passes locally, fails in CI                       | Reproduce with CI settings: `CI=1 npm run test:e2e`. Then download the run's `playwright-report` artifact       |

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request, every push to `main`, and on
demand (Actions tab → CI → Run workflow). Three jobs run in parallel:

| Job (status check)                        | Runs                                                                           | Artifact            |
| :---------------------------------------- | :----------------------------------------------------------------------------- | :------------------ |
| Lint, types, and unit tests               | `format:check`, `lint`, `check`, `test:coverage` (coverage in the run summary) | `coverage`          |
| E2E (Playwright, Chromium/Firefox/WebKit) | `test:e2e` against the production build                                        | `playwright-report` |
| Lighthouse CI (mobile budgets)            | `lhci` (per-page score table in the run summary)                               | `lighthouse-report` |

A full run takes about 5 minutes; Lighthouse is the slowest job. Artifacts are kept for
14 days. From the terminal: `gh pr checks`, `gh run view <id> --log-failed`, and
`gh run download <id> -n playwright-report`.

`.github/workflows/external-links.yml` checks external links weekly (and on demand). It
is non-blocking by design: third-party sites are flaky, so it never runs on pull
requests. Dependabot opens monthly grouped updates for npm packages and the SHA-pinned
actions.

TODO(user): at launch (build order step 14, when the repo goes public), add a ruleset on
`main` requiring the three CI checks above. GitHub Free doesn't offer branch protection
on private repositories.

## Project structure

```text
/
├── src/
│   ├── pages/         # routes: home, about, contact, 404, projects/*, robots.txt
│   ├── layouts/       # BaseLayout (meta tags, header, footer, skip link)
│   ├── components/    # header, footer, project card
│   ├── content/       # Markdown case studies (Astro content collection)
│   ├── assets/        # images Astro optimizes (headshot)
│   ├── data/          # generated facts (test count)
│   ├── lib/           # pure, unit-tested helpers; site.ts holds personal details
│   └── styles/        # global styles (Tailwind entrypoint, color and font tokens)
├── public/            # resume.pdf, favicon set, default OG image
├── scripts/           # generate-images.ts, generate-test-count.ts, ci-summary.ts (CI job summaries)
├── tests/
│   ├── unit/          # Vitest
│   └── e2e/           # Playwright: specs, page objects (pages/), fixtures.ts, data/, support/
├── docs/              # TESTING.md
├── .github/           # CI workflows, Dependabot
├── lighthouserc.cjs   # Lighthouse CI budgets
└── playwright.config.ts, vitest.config.ts, eslint.config.js, astro.config.mjs
```

## Content and personal details

- **Personal details:** name, role, value statement, email, social links, and the
  site URL live only in `src/lib/site.ts`. After changing them, run
  `npm run generate:images` and commit the regenerated images.
- **Case studies:** one Markdown file each in `src/content/projects/`. The filename is
  the URL slug. Invalid frontmatter fails the build. Tests and Lighthouse pick up new
  case studies automatically.
- **Résumé:** `public/resume.pdf` is the public copy, with no phone number or home
  address. It is built from a private original kept outside the repo, so it has to be
  replaced by hand when that changes (`.claude/skills/publish-resume/` has the steps).
- **SEO:** every page passes a title and a unique description to `BaseLayout`, which
  builds the canonical URL, Open Graph, and Twitter card tags via `src/lib/seo.ts`. The
  home page also carries JSON-LD `Person` markup (name, role, and social profiles from
  `src/lib/site.ts`). The sitemap and `robots.txt` are generated at build time.

URLs have no trailing slash (`/about`, not `/about/`), matching how Cloudflare Pages
serves `about.html`.

## Deployment

- **Hosting:** Cloudflare Pages project `ryandandrow-portfolio`, connected to this GitHub
  repo and live at <https://ryandandrow-portfolio.pages.dev>.
  - Build command `npm run build`, output directory `dist`, production branch `main`.
  - Cloudflare reads the Node version from `.nvmrc`.
  - Every push to `main` deploys, and pull requests get preview URLs.
- **Domain (planned):** a custom domain with automatic HTTPS. One canonical host (apex or `www`),
  with the other redirecting to it. Update `url` in `src/lib/site.ts` to match, then run
  `npm run generate:images`, update the live link above, and redirect the `pages.dev`
  address to the domain (it keeps serving the site otherwise).
- **Email (planned):** forwarding from the domain to an existing inbox (e.g. Cloudflare Email
  Routing).
- **Secrets:** none. It's a static site. Never commit tokens. Use the hosting or CI
  secret stores if one is ever needed.

TODO(user): choose the custom domain, then fill it in here.

## Tech stack

Astro 7 (TypeScript strict) · Tailwind CSS v4 · Markdown content collection · Vitest ·
Playwright with `@axe-core/playwright` · Lighthouse CI · ESLint and Prettier · GitHub
Actions · Cloudflare Pages

## License

The code is [MIT](LICENSE). The written content (case studies, page copy, and
`docs/TESTING.md`), the résumé, and images are © the author, all rights reserved.
