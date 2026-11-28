---
name: review-e2e
description: Review a branch's Playwright e2e changes for test trustworthiness — coverage kept through refactors, every new or changed test proven able to fail, flakiness, section 6 requirements, and traps that only spring on future content. Use after /code-review whenever a branch touches tests/e2e/ (specs, page objects, fixtures, data), before pushing.
---

`/code-review` reads code for bugs, and `npm run lint` enforces the mechanical rules in
the `playwright-e2e` skill. This review answers what neither can: **can these tests be
trusted?** It requires running things. Don't stop at reading the diff.

Default range: `main...HEAD`. For a stacked branch, use the parent branch
(`<parent>...HEAD`). Work in the scratchpad; never leave changes in `src/`, `tests/`, or
content when you finish.

## 0. Scope

```sh
git diff --stat <base>...HEAD -- tests/e2e src/content playwright.config.ts eslint.config.js
npx playwright test --list > "$SCRATCH/after.txt"
```

If nothing under `tests/e2e/` changed, say so and stop.

## 1. Coverage kept (refactors and deletions)

List the tests on the base in a temporary worktree. It never touches your working tree,
and branch-only files can't leak into the "before" list:

```sh
git worktree add --detach "$SCRATCH/e2e-base" <base>
ln -s "$PWD/node_modules" "$SCRATCH/e2e-base/node_modules"
(cd "$SCRATCH/e2e-base" && npx playwright test --list) > "$SCRATCH/before.txt"
git worktree remove --force "$SCRATCH/e2e-base"
```

`--list` doesn't start the web server or build the site, so this is fast.

Map **every** old test to the new test(s) that cover the same behavior. Write the
mapping as a table in the report. Any old behavior with no new home is a finding, unless
the PR deliberately drops it with a reason. Titles change in refactors, so match on
what is asserted, not on names.

## 2. Each new or changed test can fail (mutation check)

For every test that is new or whose assertions changed, break the **site** behavior it
claims to check (not the test) and confirm that test, and ideally only that test or its
family, fails. Typical mutations here:

| Test asserts                                           | Mutation                                                |
| ------------------------------------------------------ | ------------------------------------------------------- |
| a link, heading, landmark, or label exists             | remove or rename it in the `.astro` component           |
| attribute or state (`aria-current`, `href`, `noindex`) | change the logic that sets it                           |
| build output (sitemap, robots, OG image, favicons)     | remove the integration or file, or change `site`        |
| image alt or dimensions                                | add a cover without alt, or a small cover with `w-full` |
| content-derived expectation (titles, featured order)   | edit frontmatter (title, `featured`, date)              |
| reduced motion / CSS behavior                          | delete the rule in `global.css`                         |

Procedure: copy the file to `$SCRATCH` first, mutate, run only the relevant spec
(`npx playwright test <file> -g "<title>"`), then **restore from the copy** and confirm
with `git status --short`. A test that still passes under its mutation is the most
important finding this review produces: it's vacuous.

Keep mutations small and batch related ones into a single build where you can (each
e2e run rebuilds the site). When batching, **keep one backup per file, taken before its
first mutation**, or restore in reverse order. If two mutations hit the same file, a
second copy captures the already-mutated file, and a forward-order restore leaves the
first mutation in place. Always finish with `git diff src/ public/` showing nothing.

For content-derived expectations, do a **control run** first: change only content (e.g.
flip `featured`) and confirm everything still passes, which proves the expectation
follows the source. Then add the site mutation on top and confirm it fails. Covering every new test with at least one mutation matters
more than exhaustive mutations per test.

## 3. Flakiness

```sh
npx playwright test <changed spec files> --repeat-each=10 --workers=4
```

Any failure is a finding. Diagnose it with the `playwright-debug` skill, and fix it
without hard waits, retries, or looser assertions.

## 4. Section 6 requirements

Check the suite (not just the diff) against the handoff's section 6 and acceptance
criteria, and note which are covered, by which spec, and which are still to come in a
later build step:

- every route: 200, expected title, exactly one h1
- navigation works; unknown routes show the 404 page; `/resume.pdf` returns a PDF
- no horizontal overflow at mobile width
- keyboard: skip link works, tab order is logical, focus always visible (keyboard.spec)
- axe on every route in light and dark, failing on serious/critical (a11y.spec)
- internal links blocking, external links scheduled and non-blocking (links.spec;
  external runs only via `npm run test:links:external`, scheduled in CI from step 10)
- Lighthouse CI budgets (step 9)

A requirement whose build step has already passed but has no test is a finding.

## 5. Future-content traps and robustness

Read the page objects and data module asking "what happens when the first real case
study arrives?":

- Locators that a new element could make ambiguous (strict-mode violations) or that
  match by position (`first()`, `nth()`).
- Expectations hardcoded instead of derived from `src/` (titles, counts, URLs).
- Guards against vacuity: does anything fail if a loop or filter yields zero items?
- Non-retrying reads (`all()`, `evaluateAll`, `getAttribute`, `boundingBox`) used
  where state may still be settling.
- Lint blind spots: patterns the conventions forbid but `eslint.config.js` misses. Try
  a scratch spec under `tests/e2e/_scratch-*.spec.ts`, run `npx eslint` on it, and
  delete it.
- Page-object hygiene: assertions inside page objects, dead locators or methods,
  duplicated layout that belongs on `SitePage` or a component.

## 6. Report

Fix confirmed findings in follow-up commits (then re-run lint, check, unit, and e2e),
or record why one is accepted. Then add a compact section to the PR body:

```markdown
## E2E review (`review-e2e`)

- Coverage: N old tests → M new; all mapped / <gaps and why>
- Mutation: K tests checked; <mutations>; all failed as expected / <vacuous tests found and fixed>
- Flakiness: --repeat-each=10 on <specs>: N/N passed
- Section 6: <covered>; pending in step N: <list>
- Findings: <N, how resolved>
```

Before finishing, run `git status --short` and confirm only intended commits remain:
no scratch specs, mutated sources, or stashed work left behind.
