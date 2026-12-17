---
name: portfolio-conventions
description: Fixed decisions, content rules, page/schema requirements, and content placeholder conventions for this portfolio site, from the implementation handoff doc. Use before adding pages, case studies, copy, or any new content, and before making a decision the handoff already made.
---

This project is built from a fixed spec ("Portfolio Website: Implementation Handoff").
Treat the items below as settled — don't re-derive or second-guess them. Anything not
listed here and not obviously implied by the spec is the user's call, not something to
invent.

## Never invent

- Personal facts: name, employer, years of experience, achievements, metrics.
- Confidential or employer-specific material: internal screenshots, customer data,
  proprietary bug reports, private-tracker content.
- Domain name, registrar, or hosting-account changes — ask the user before creating or
  modifying repos, domains, or hosting accounts.

For facts still pending (list below), use clearly marked placeholders instead:
`TODO(user):` comments (and `[Your Tagline]`-style brackets in visible copy). Site-wide personal details (name, role, value statement, email,
social links, site URL) live only in `src/lib/site.ts`. Import from there; never
hardcode them in pages or components. Anywhere a real decision is still pending (see list below),
leave the placeholder rather than guessing.

## Still pending from the user (don't invent — placeholder until answered)

Domain name/registrar, and a final headshot (`src/assets/headshot.jpg` is the owner's
placeholder: strip metadata from any replacement, and crop out logos). The web résumé is no
longer pending: `public/resume.pdf` has been the owner's real résumé since 2026-12-12, without
a phone number or home town. It does not follow the private original, so replace it only
through the `publish-resume` skill. Analytics is opt-in and
off by default, and waits only for the owner's decision. Until there's a domain, the site URL is
the Cloudflare Pages `pages.dev` address (live since 2026-12-10).

Already supplied (2026-12-09; read the values from `src/lib/site.ts`, never copy them):
name, role (chosen "for now", so it may change), email, GitHub, and LinkedIn. Design
(2026-12-09, replacing the original blue): sage, deep green, and marigold, with Martian Mono
headings, Hanken Grotesk text, and an "[RD]" monogram.

License (decided 2026-12-08): MIT for code; written content, résumé, and images are
all rights reserved (`LICENSE`). `LICENSE` can't import from `site.ts`, so it repeats the
name: change both together.

## Case studies

Written from facts in the projects' own public repos (READMEs, plans, git history),
never from memory or guesses. Each needs the user's read for voice before launch.

- Live, in /projects order: "How this site is tested" (`order: 1`), then Agent Skills Kit,
  QA Evidence Toolkit, and RD Blog (newest first).
- **Next studies (user, 2026-12-16):** `rdandrow/keelson` and `rdandrow/sailplan`, each once
  it has had its first real use, so "What the testing caught" and the featured test have
  weight. Both are past concept, so their status is `in-progress`, not `concept`. Their PR
  audits (keelson#6, #8 to #10; sailplan#2) all had findings, which is real material. Ask
  the user before writing either, and write each in its own PR. Until then the About bio,
  the kit study, and the résumé name them and link to their repos.

Bio and skills come from the user's résumé (supplied 2026-12-09, never committed: it
holds a phone number and home town), plus skills the user added directly on 2026-12-10
(listed in the comment in `src/pages/about.astro`). The bio names industries, not employers (user's
choice): digital-asset custody and regulated fintech (custody first, matching the résumé
since 2026-12-16), travel tech, healthcare, music publishing, public-sector housing finance,
and non-profit. The bio's projects paragraph names Keelson and Sailplan, linked to their
repos: neither has a case study yet, so ask before writing one.

## Fixed tech decisions

- Astro + TypeScript strict, Tailwind CSS v4 via `@tailwindcss/vite` (not the legacy
  `@astrojs/tailwind` integration — that's only for Tailwind v3 compatibility).
- Content: Markdown in an Astro content collection; MDX/React only if a demo needs
  interactivity.
- Package manager: npm. Node version pinned in `.nvmrc`.
- Hosting: Cloudflare Pages, GitHub repo, deploys from `main`.
- No server-side code, no CMS, no contact form backend, no blog/notes section (v1).

## Pages (section 5.1)

`/` home (hero: name, role, one-line value statement, links to GitHub, LinkedIn,
résumé, and the contact page, a headshot, and a panel of this site's own checks; then "What I do" and a pointer to how this site is tested. The owner
dropped the handoff's 2–3 featured project cards on 2026-12-09: they repeated
`/projects`) · `/projects` index · `/projects/<slug>` case study ·
`/about` (bio, skills grouped by category — no percentage bars — résumé at
`/resume.pdf`) · `/contact` (email + social links) · 404 (link home).

## Case study content collection schema (section 5.2)

Frontmatter: `title`, `summary`, `date`, `role`, `tags` (list), `status` (`shipped` |
`in-progress` | `concept`), `links` (optional repo/demo URLs), `order`
(optional positive integer: pins a study's place on `/projects`, lowest first; the rest
follow newest first; "How this site is tested" is 1), optional cover image, `updated`
(optional date the facts were last checked), and `stats` (optional, up to four key figures
shown in the page header; the first two also show on the card). `featured`
was removed on 2026-12-09 with the home page's project cards. Invalid frontmatter must fail the build.

Body sections (section 12, as the owner revised them on 2026-12-09 and 2026-12-12): an
outcome paragraph, context (which also names the tools: there is no Tools section), what it
does (at most five bullets; skipped only for a study that isn't about an app), risk or
problem, approach (ending with the project's CI checks and a link to the projects page's
"How these projects are built" section, which holds the owner's AI-assisted workflow once, in
his words), what the testing caught (three fixed findings), featured test (a verbatim excerpt linked at a commit
SHA), and what's next. Counts appear once, in `stats`, not in the summary or the prose. Only
personal/open-source/public/sanitized work — mark true status honestly (don't publish a case
study for a concept as if it shipped). The `new-case-study` skill has the template and how to
refresh a study.

## URLs and SEO (section 5.4)

`build.format: 'file'` + `trailingSlash: 'never'`: internal links, canonical URLs, and
the sitemap all use `/about` (no trailing slash), matching how Cloudflare Pages serves
`about.html`. New pages pass a bare `title` (no site-name suffix; omit it only on the
home page) and a unique, non-empty `description` to `BaseLayout`; use `type="article"`
for case studies and `noindex` for error pages.

## Design & accessibility (section 5.3) — check on every new page/component

Text-first, ~65-char line length, one accent color plus the marigold highlight, two
self-hosted fonts (the owner's choice over the handoff's one; no external font/script requests), responsive with no horizontal
scroll, light/dark following system setting, semantic HTML, skip-to-content link,
visible focus styles, WCAG AA contrast, descriptive alt text, respects
`prefers-reduced-motion`.

Case study pages (owner's choice, 2026-12-10): the title, headings, and text share one centered
42rem column, with full-width dividers between sections; the cover and wide code go wider. Lines
run to 80-90 characters on desktop, past the handoff's 65: the owner kept 16px text.

Project cards (owner's choice, 2026-12-16, a first pass to revisit after feedback): the status is
a badge beside the title, centered on its first line, never one of the topic tags. Shipped is
the solid accent, in progress the solid marigold highlight, and a concept a dashed outline in
the muted color. The word is always shown, so color is never the only cue. The case study page
keeps status as plain text in its details line. Keep "Shipped" (not "Live"): one status scale
for every kind of project. The status scale: shipped once someone else can use it as a finished
thing; the portfolio site has been shipped since 2026-12-10.

Color: every token in `src/styles/global.css` has a light value and a dark-mode override,
because one shade can't reach 4.5:1 on both backgrounds. Check both for any new color. Text on
an accent background uses `--color-on-accent`. Lighthouse runs in the system's color
scheme by default; check both with
`--chrome-flags="--blink-settings=preferredColorScheme=1"` (light) / `=0` (dark).

## Quality bar (section 6) — the differentiator of this project

Playwright smoke tests (every route 200, one `h1`, nav works, 404 works,
`/resume.pdf` returns a PDF, no mobile horizontal overflow), keyboard/focus tests,
`@axe-core/playwright` on every route in light+dark (fail build on serious/critical),
internal broken-link check blocking, external link check scheduled/non-blocking,
Lighthouse CI mobile budgets (≥90 perf, ≥95 a11y/SEO/best-practices) in
`lighthouserc.cjs`, asserted on the median of 3 runs. Don't relax a budget without a
written reason. Two audits are tightened to hard errors because their category budget
alone lets them through: `color-contrast` (one failure scores exactly 0.95) and
`errors-in-console`. `/404` skips only the SEO _category_ (it's `noindex` by design);
its individual SEO audits are still asserted. Details: `kit-ci:lighthouse-ci` skill and the profile's CI section. All of it
runs in GitHub Actions on every PR (`kit-ci:ci-github-actions` skill).

## When in doubt

Re-read the handoff
(`docs/implementation-guides/portfolio-handoff.md`, gitignored; ask the user if it's missing) for
anything not captured here — this skill is a quick-reference, not a replacement for
section 8's full build order or the acceptance criteria in section 9.
