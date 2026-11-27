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

| Command             | Action                                           |
| :------------------- | :----------------------------------------------- |
| `npm install`        | Installs dependencies                            |
| `npm run dev`         | Starts local dev server at `localhost:4321`       |
| `npm run build`       | Build the production site to `./dist/`            |
| `npm run preview`     | Preview the build locally, before deploying       |
| `npm run check`       | Type-check `.astro` and `.ts` files (`astro check`) |
| `npm run test:unit`   | Run Vitest unit tests (`test:unit:watch` for TDD)  |
| `npm run test:e2e`    | Build, serve on :4322, and run Playwright tests    |
| `npm run astro ...`   | Run CLI commands like `astro add`                 |

TODO(user): the following scripts will be added as the build order progresses:
`lint`, `test:a11y`, `test:links`, and an `lhci` script for Lighthouse CI.

## Project structure

```text
/
├── src/
│   ├── pages/        # routes: home, about, contact, 404, projects/*
│   ├── layouts/       # shared layout(s)
│   ├── components/    # header, footer, project card, etc.
│   ├── content/        # Markdown case studies (Astro content collection)
│   └── styles/          # global styles (Tailwind entrypoint)
├── public/             # resume.pdf, favicon, default OG image, robots.txt
├── tests/              # Playwright specs (smoke, keyboard, a11y, links)
├── docs/               # TESTING.md
└── .github/workflows/  # CI
```

## Tech stack

Astro (TypeScript strict) + Tailwind CSS, tested with Playwright, `@axe-core/playwright`,
a link checker, and Lighthouse CI, built by GitHub Actions, hosted on Cloudflare Pages.

## Deployment

TODO(user): document the Cloudflare Pages project and custom domain once connected.
