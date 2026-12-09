---
name: new-case-study
description: Add or edit a case study in src/content/projects/ for this portfolio site, with the correct frontmatter, section structure, honest status, and confidentiality rules. Use when creating, filling in, or reviewing a project write-up or the "How this site is tested" study.
---

Case studies are Markdown files in `src/content/projects/`. The filename (without
`.md`) is the URL slug: `src/content/projects/foo-bar.md` → `/projects/foo-bar`.
Frontmatter is validated by `src/lib/project-schema.ts`; invalid frontmatter fails the
build.

## Before writing anything

- **Never invent** the user's work, results, metrics, employers, or dates. If the user
  hasn't supplied the substance, write a skeleton with `TODO(user):` under each heading.
- **Confidentiality (section 12):** only personal, open-source, public, or sanitized
  work. No employer names or internal details, internal screenshots, customer data, or
  bugs from private trackers. If material looks employer-derived, ask.
- **Honest status:** `concept` (planned, not built), `in-progress`, or `shipped`. Never
  write a concept up as if it shipped. Appendix A's candidates (A/B screenshot tool,
  job board aggregator) get a study only once they exist.

## Template

```markdown
---
title: Short Descriptive Title
summary: One sentence that leads with the outcome. Used as the meta description, so it must be unique.
date: 2026-01-31            # YYYY-MM-DD; drives sort order (newest first)
role: Creator               # the user's role on this project (ask; don't assume)
tags: [playwright, api-testing]  # lowercase, hyphenated
status: in-progress         # shipped | in-progress | concept
featured: false             # true shows it on the home page (newest 3 featured)
links:                      # optional; http(s) only
  repo: https://github.com/...
  demo: https://...
# cover: { src: ./foo-bar-cover.png, alt: ... }  # optional; see Style
---

## Context

What the project or app is.

## Risk or problem

What could go wrong, and why it matters.

## Approach

Test strategy, techniques, and key artifacts (test plan, test cases, a bug report, a
framework diagram, a risk analysis).

## Tools

## Findings and results

What was found and what changed. Lead with outcomes.

## What's next
```

## Style

- Lead with outcomes; readable in about two minutes. Prefer concrete artifacts and
  numbers the user supplied over adjectives.
- Section headings are `##`. The page template renders the `h1` from `title`, so don't
  add a `#` heading in the body.
- Optional cover image: put the file next to the Markdown file (or in `src/assets/`) and
  reference it relatively. Astro optimizes it (WebP `srcset`, width/height); files in
  `public/` are NOT optimized. `alt` is required and must describe what the image shows:

  ```yaml
  cover:
    src: ./foo-bar-cover.png
    alt: Playwright HTML report showing 28 passing checks across 6 routes
  ```

## Verify

```sh
npm run build      # schema validation
npm run test:e2e   # titles and descriptions unique, sitemap includes the new route
```

A new or edited study changes its card on `/projects` (and on `/` if featured), so
the visual snapshots fail in CI until the baselines are regenerated: run the Visual
baselines workflow on the branch and commit its images (`docs/TESTING.md`, "Visual
regression"). The baselines can't be made locally.

Check `/projects/<slug>` at phone width in light and dark. If `featured: true`, also
check the home page; only the three newest featured studies show.
