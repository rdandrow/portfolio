# Portfolio

[Your Name]'s personal portfolio and brand site: a fast, accessible, test-covered
static site built with [Astro](https://astro.build) and [Tailwind CSS](https://tailwindcss.com).

The site itself is a portfolio piece — see `docs/TESTING.md` (and the "How this site
is tested" case study once published) for the automated quality gate (Playwright,
axe accessibility checks, link checks, and Lighthouse CI) that runs in CI on every push.

## Project status

🚧 Under construction — see `docs/TESTING.md` and the project issues for current progress.

## Getting started

```sh
nvm use        # use the Node version pinned in .nvmrc
npm install
npm run dev    # starts the dev server at http://localhost:4321
```

## Commands

All commands are run from the root of the project, from a terminal:

| Command                       | Action                                                                               |
| :---------------------------- | :----------------------------------------------------------------------------------- |
| `npm install`                 | Installs dependencies                                                                |
| `npm run dev`                 | Starts local dev server at `localhost:4321`                                          |
| `npm run build`               | Build the production site to `./dist/`                                               |
| `npm run preview`             | Preview the build locally, before deploying                                          |
| `npm run lint`                | ESLint: JS/TS, `.astro` templates (with jsx-a11y), and the Playwright conventions    |
| `npm run format`              | Format with Prettier (`format:check` verifies without writing)                       |
| `npm run check`               | Type-check `.astro` and `.ts` files (`astro check`)                                  |
| `npm run test:unit`           | Run Vitest unit tests (`test:unit:watch` for TDD)                                    |
| `npm run test:e2e`            | Build, serve on :4322, and run Playwright tests (all blocking suites)                |
| `npm run test:a11y`           | Only the axe (light + dark), keyboard, and structure checks                          |
| `npm run test:links`          | Only the internal link crawl (links, `#fragments`, assets, orphans)                  |
| `npm run test:links:external` | External links (non-blocking; meant for a schedule)                                  |
| `npm run test:coverage`       | Vitest with a v8 coverage report in `coverage/` (no thresholds)                      |
| `npm run lhci`                | Build, then Lighthouse CI: every page 3× on mobile, budgets on the median (~3.5 min) |
| `npm run generate:images`     | Regenerate favicons and the default OG image from `src/lib/site.ts`                  |
| `npm run astro ...`           | Run CLI commands like `astro add`                                                    |

## Project structure

```text
/
├── src/
│   ├── pages/        # routes: home, about, contact, 404, projects/*
│   ├── layouts/       # shared layout(s)
│   ├── components/    # header, footer, project card, etc.
│   ├── content/        # Markdown case studies (Astro content collection)
│   └── styles/          # global styles (Tailwind entrypoint)
├── public/             # resume.pdf, favicon set, default OG image (robots.txt is generated)
├── scripts/            # generate-images.ts (favicons + OG image)
├── tests/
│   ├── unit/           # Vitest specs for src/lib helpers
│   └── e2e/            # Playwright: page objects (pages/), fixtures.ts, data/, specs
├── docs/               # TESTING.md
└── .github/workflows/  # CI
```

## Personal details and SEO

Name, role, email, social links, and the site URL live in `src/lib/site.ts`; it's the
only place placeholders need replacing (then run `npm run generate:images`). Every page
passes a title and description to `BaseLayout`, which builds the title, canonical URL,
Open Graph, and Twitter card tags via `src/lib/seo.ts`. The build fails if a page's
description is empty. The sitemap (`@astrojs/sitemap`) and `robots.txt` are generated
at build time.

## Tech stack

Astro (TypeScript strict) + Tailwind CSS, tested with Playwright, `@axe-core/playwright`,
a link checker, and Lighthouse CI, built by GitHub Actions, hosted on Cloudflare Pages.

## Deployment

TODO(user): document the Cloudflare Pages project and custom domain once connected.
