---
name: run-locally
description: Start, build, or preview this Astro portfolio site locally and verify it's actually serving. Use before reporting any page/content/style change complete.
---

This is a static Astro site (TypeScript strict) with Tailwind CSS (v4, via the
`@tailwindcss/vite` plugin — see `astro.config.mjs`). No backend, no server-side code.

## Dev server

```bash
npm run dev > /tmp/portfolio-dev.log 2>&1 &
disown
```

Astro 7 detects it's being driven by an agent and auto-backgrounds the dev server as
its own detached daemon (`astro dev status` / `astro dev stop` / `astro dev logs`)
instead of staying attached to the process you started — so the shell job above exits
almost immediately even though the real server keeps running. That's fine for `curl`-
or browser-tool-driven manual checks, but it breaks anything that expects the start
command itself to stay alive and own the server's lifecycle (notably Playwright's
`webServer`, worked around in `playwright.config.ts` with `--ignore-lock`). If you need a one-off foreground server yourself
(e.g. launching it from a script that then kills its own child PID), add
`-- --ignore-lock` too. Before starting a fresh one, check `npx astro dev status` —
an existing background instance from an earlier turn may already be serving 4321.

Astro's dev server defaults to port **4321**. If that port is in use, Astro picks the
next free one — check `/tmp/portfolio-dev.log` for the actual `Local:` URL rather than
assuming 4321.

Wait for it to actually serve instead of sleeping a fixed amount:

```bash
until curl -sf http://localhost:4321/ >/dev/null; do sleep 0.5; done
```

Stop it by port (npm forks an `astro` child process, so killing the `npm` PID alone
won't free the port):

```bash
lsof -ti:4321 -sTCP:LISTEN | xargs -r kill
```

## Production build

```bash
npm run build      # outputs to ./dist/
npm run preview    # serves the built ./dist/ output, defaults to port 4321 as well
```

`npm run test:e2e` builds the site and serves it with `astro preview` on port **4322**
(see `playwright.config.ts`), so e2e tests run against the production output, not the
dev server. A leftover dev daemon on 4321 can't be mistaken for it.

Run `npm run check` (`astro check`: type-checks `.astro` and `.ts` files) alongside the
tests; `astro build` alone does not type-check.

(Full Lighthouse guidance: the `lighthouse-ci` skill.) `npm run lhci` builds and serves `dist/` on port **4323** for Lighthouse CI (config in
`lighthouserc.cjs`, reports in `.lighthouseci/reports/`). It takes ~3.5 minutes; for a
quick check of one page, use
`npx lhci autorun --collect.numberOfRuns=1 --collect.url=http://localhost:4323/about`
after `npm run build`. The config refuses to run if anything is already listening on
4323 (LHCI would otherwise audit that stale server), if `dist/` hasn't been built, or
if Playwright's Chromium isn't installed. Each case gives a clear error.

Always run `npm run build` (not just `npm run dev`) before declaring a step from the
build order "done" — the content collection schema, sitemap, and some SEO tags are
only validated/generated at build time.

## Driving it in a browser

- `mcp__client__openBrowserPage` — open `http://localhost:4321` (reuse an already-open
  page for this host instead of forcing a new one).
- `mcp__client__readPage` — accessibility snapshot; prefer this over a screenshot when
  checking semantic structure, heading levels, or focus order, since those matter for
  this project's a11y requirements.
- `mcp__client__screenshotPage` — visual proof, and useful for checking responsive
  layout (resize/viewport) and light/dark appearance.

## Gotchas

- There is no `.env` / server runtime — if something isn't rendering, it's a build-time
  or markup issue, not a backend/env issue.
- Tailwind utility classes only take effect if `src/styles/global.css` (containing
  `@import "tailwindcss";`) is imported by the layout in use — don't skip that import
  when creating a new layout.
