---
name: new-case-study
description: Add, edit, or refresh a case study in src/content/projects/ for this portfolio site, with the correct frontmatter, section structure, honest status, and confidentiality rules. Use when creating, filling in, or reviewing a project write-up or the "How this site is tested" study, and when a study has fallen behind the project it describes (its figures, features, or findings are out of date).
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
title: Short descriptive title   # sentence case, unless it is the project's name
summary: One sentence that leads with the outcome. Used as the meta description, so it must be unique. No counts: they go in `stats`.
date: 2026-01-31            # YYYY-MM-DD: when the project started (its repo's first commit); pages show "Started". Sorts studies without an `order`, newest first
updated: 2026-02-14         # optional; when the facts were last checked against the project. Not before `date`
stats:                      # optional, at most four; the first two also show on the study's card
  - value: '832'            # a string, so '99%' and '1,148' work
    label: unit and component tests
role: Designed, built, and tested  # the user's role on this project (ask; don't assume). The owner's solo projects all use this wording (2026-12-14)
tags: [playwright, api-testing]  # lowercase, hyphenated
status: in-progress         # shipped | in-progress | concept (pages show "In progress")
# order: 2                  # optional; pins its place on /projects (lowest first; the rest newest first)
links:                      # optional; http(s) only
  repo: https://github.com/...
  demo: https://...
# cover: { src: ./foo-bar-cover.png, alt: ... }  # optional; see Style
---

**Outcome:** two or three sentences on what exists and what it proves. No counts.

## Context

What the project or app is, and in one closing sentence what it's built and tested
with. There is no separate Tools section.

## What it does

At most five bullets, grouped by who uses it or what each part does: the repository's
README carries the full feature list. Skip it only when the study isn't about an app.
"How this site is tested" has "What runs on every pull request" here instead.

## Risk or problem

What could go wrong, and why it matters.

## Approach

Test strategy and techniques, as bullets. The last bullet names the checks this project's
CI runs on every pull request (only what it really runs: mutation checks are done before
a commit, not in CI). Then one sentence, the same in every study:

Built with AI coding agents under the [Agent Skills Kit](/projects/agent-skills-kit)'s
workflows: see [how these projects are built](/projects#how-these-projects-are-built).

## What the testing caught

Three findings, the most instructive ones. Each is written catch, then fix, then what
changed, and none ends on the problem. Only things that are fixed: never describe an
open security or access problem. Say plainly when a review, not a test, caught it.

## Featured test

One real test (or eval, or check) that shows a technique, copied verbatim from the
repo: elide with a `// ...` comment line, never rewrite. Link the full file at the
commit SHA you copied from (a permalink, so later edits don't break the excerpt).
Name the techniques in a sentence after it.

## What's next

Only what is still ahead. Remove an item when it ships.
```

## Style

- Lead with outcomes; readable in a few minutes. Prefer concrete artifacts and numbers
  from the project over adjectives.
- **A count appears once, in `stats`.** The summary, the outcome, and the prose don't
  repeat it, so a refresh changes a few lines in the frontmatter. A round figure with a
  plus ("190+") suits a number that moves with every pull request.
- **How the projects are built is said once, on the projects page** (`src/pages/projects/index.astro`,
  in the owner's words, agreed 2026-12-12), not in each study. A study links to it from the end
  of Approach, and an e2e test checks that link. Change the account there, and only with the
  owner: it describes how he works.
- Write in the first person where the owner did something ("I ranked the risks").
- Section headings are `##`. The page template renders the `h1` from `title`, so don't
  add a `#` heading in the body.
- Link to another study when one is mentioned (`[RD Blog](/projects/rd-blog)`).
- **Covers are composed, not raw screenshots** (owner, 2026-12-12). Every cover is 2400×1256
  with the screenshot centered as a framed window on one plain backing color, the
  `--color-cover-mat` token. A card shows its cover whole on that same color, so it sits
  centered in a card of any height with nothing cut off. Take the screenshot so it ends on
  a whole row or a natural edge, then:

  ```sh
  node .claude/skills/new-case-study/compose-cover.mjs <screenshot> src/content/projects/<slug>-cover.png
  ```

  It fails if less than 60px of backing is left on a side: pass a smaller window width as a
  third argument. Take the screenshot from the running project (its own sample data, its
  real output), never mock one up, and update `cover.alt` to say what it now shows.

- Optional cover image: put the file next to the Markdown file (or in `src/assets/`) and
  reference it relatively. Astro optimizes it (WebP `srcset`, width/height); files in
  `public/` are NOT optimized. `alt` is required and must describe what the image shows:

  ```yaml
  cover:
    src: ./foo-bar-cover.png
    alt: Playwright HTML report showing 28 passing checks across 6 routes
  ```

## Refreshing a study

A study goes stale quietly: three of the four were weeks behind their projects when
this section was written. Refresh one when its project has shipped something, and
before any launch or job application that points people at the site.

**Facts come from the project, never from the old study or from memory.** For a
project in another repository, with `gh`:

1. **What changed:** `gh pr list -R <owner>/<repo> --state merged --limit 30`, and the
   README. Read the bodies of the pull requests that matter (`gh pr view <n> -R ...
--json body -q .body`): they record what was built, what a review or a mutation
   check caught, and what was decided.
2. **Test totals:** from the latest passing CI run, not a count of files.
   `gh run list -R <repo> --branch <default branch> --limit 5`, then
   `gh run view <id> -R <repo> --log`, with color codes stripped
   (`sed -E 's/\x1b\[[0-9;]*m//g'`), searched for the runner's summary lines (Vitest
   prints `Tests  N passed`, Pest `Tests:  N passed (M assertions)`, Playwright
   `N passed`). Check the run's jobs too (`--json jobs`): a run can be marked failed
   because one job was cancelled, and then the totals come from the last pull request
   whose run passed. Say so to the owner.
3. **Counts of things:** from the file tree
   (`gh api "repos/<repo>/git/trees/HEAD?recursive=1" --jq '.tree[].path'`), for
   example one `SKILL.md` per skill.
4. **Which checks CI runs:** the workflow files, and the ruleset for which are required.

For this site's own study, the same facts are in `docs/TESTING.md`,
`src/data/test-suite.json`, and the last local or CI run.

**Then go through the study:**

- `stats` and `updated` (today's date).
- **What it does:** anything shipped since, and still at most five bullets.
- **What's next:** remove what has shipped.
- **What the testing caught:** anything described as open that is now fixed, and
  whether a newer finding is more instructive than one of the three.
- **Approach:** the CI bullet, if the project's checks changed.
- **The featured test:** its link is a permalink, so it still works. Replace the
  excerpt only if the test was rewritten or a better one exists, and take the new
  excerpt and its SHA together.
- **The cover:** if it shows something the app no longer looks like, ask the owner for
  a new one. Don't make one up.

Tell the owner what you could not confirm from the project, and anything that looked
wrong there (a failed run on the default branch, a README that contradicts the code).

## Verify

```sh
npm run generate:test-count  # a new study or cover adds e2e tests; a unit test checks the count
npm run test:unit
npm run build      # schema validation
npm run test:e2e   # titles and descriptions unique, sitemap includes the new route
```

A new or edited study changes its page and its card on `/projects`, and a new one also changes the
test count on the home page, so the visual snapshots fail in CI until the baselines are regenerated: run the Visual
baselines workflow on the branch and commit its images (`docs/TESTING.md`, "Visual
regression"). The baselines can't be made locally.

Check `/projects/<slug>` at phone width in light and dark, and its card's place on
`/projects`.
