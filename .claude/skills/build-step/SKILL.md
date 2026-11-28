---
name: build-step
description: Execute the next step of the handoff's section 8 build order (SEO, accessibility pass, test suites, Lighthouse CI, GitHub Actions, docs, deploy, launch) for this portfolio site — find where the project is, branch, work test-first, verify, commit, and open a PR. Use when asked to "continue the build", "do the next step", or work on any numbered build-order step.
---

The handoff PDF's section 8 is the plan; this skill is how to execute one step of it.
Load `portfolio-conventions` too: it holds the fixed decisions.

## 1. Find the current step

- `git log --oneline -15` and `gh pr list --state all --limit 10`: PR titles and bodies
  name the step they implemented ("build order step N").
- Re-read that step and its "done when" in the PDF. Extract the text with macOS PDFKit
  (no poppler on this machine):

  ```sh
  osascript -l JavaScript -e 'ObjC.import("PDFKit"); $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath("/Users/ryandandrow/Documents/Portfolio Website Implementation Handoff.pdf")).string.js' > "$SCRATCH/handoff.txt"
  ```

- Also check sections 6 (testing requirements), 9 (acceptance criteria), and 13 (risks)
  for anything that applies to this step.
- If open PRs from earlier steps aren't merged yet, branch from the newest one and say
  that the PR is stacked.

## 2. Baseline before changing anything

```sh
npx astro dev status   # stop stale daemons: npx astro dev stop
npm run format:check && npm run lint && npm run check && npm run test:unit && npm run test:e2e
```

If the baseline isn't green, fix that first, in its own commit.

## 3. Branch

`feature/<short-name>` for build steps, `chore/<short-name>` for tooling/cleanup.

## 4. Work test-first where there is logic or page behavior

1. Write the failing Playwright test for the page/build-output behavior (outside-in),
   following the `playwright-e2e` skill (page objects + fixtures, no hard waits).
   Build-output checks (meta, sitemap, headers, files in dist) belong in Playwright,
   since e2e runs against `astro preview` of the real build.
2. Write the failing Vitest tests for the pure logic in `src/lib/`.
3. **Run them and confirm they fail for the right reason** (missing module or
   assertion, not a typo), then implement.
4. Layout, styling, and copy are not test-first; the a11y/link/Lighthouse gates cover
   them.

Keep logic in pure functions under `src/lib/` so it's unit-testable; `.astro` files
should only wire data to markup.

## 5. Verify, including that the tests can fail

- `npm run format` (then `format:check`), `npm run lint`, `npm run check`, `npm run test:unit`,
  `npm run test:e2e`: all green.
- **Mutation check:** deliberately break the thing the step added (remove an
  integration, blank a field, delete a file) and confirm a test or the build fails.
  Then revert it. Revert with your editor or by saving a copy first, NOT with
  `git checkout -- <file>`, which throws away uncommitted work in that file.
- Visual check at phone width, light and dark, for anything user-visible (scratch-spec
  pattern in `manual-browser-check`).
- Tick off the step's "done when" check explicitly.

After pushing, CI must be green on the PR before it's done: follow the `watch-pr-ci`
skill (watch in the background, triage failures, bounded fix cycles).

## 6. Code review before pushing

Commit locally, then run the built-in `/code-review` skill on the branch before asking to
push (Skill tool: `skill: "code-review"`, `args: "high main...HEAD"`, or `medium` for
docs/config-only changes). Never use `max` or `ultra` unless the user asks; those are
the costly multi-agent levels.

- Fix confirmed findings in follow-up commits and re-run the full test suite.
- Rejecting a finding is fine; say why in the PR body.
- Add a `- [x] /code-review (<level>): <N findings, how resolved>` line to the PR's
  test plan.
- **If the branch touches `tests/e2e/`**, run the `review-e2e` skill next. It checks
  coverage through refactors, proves new tests can fail, checks flakiness, and maps the
  suite to section 6. Add its report section to the PR body.

## 7. Commit and PR

- Small commits; tests committed with or before the code they drive. Message: an
  imperative summary line, then a body explaining why, ending with the attribution line
  given in the system reminder.
- Push only with the user's go-ahead, and only after step 6's review. Open the PR with this body shape (matches PRs
  #1–#5):

  ```markdown
  ## Summary
  Implements build order step N (section 8). <bullets: what and why>

  ## Done when (per section 8, step N)
  - [x] <the step's check, and how it was verified>

  ## Test plan
  - [x] `npm run format:check` and `npm run lint`: clean
  - [x] `npm run check`: 0 errors, warnings, or hints
  - [x] `npm run test:unit`: N passing
  - [x] `npm run test:e2e`: N passing
  - [x] Mutation check: <what was broken, what caught it>
  - [x] /code-review (high): <N findings, how resolved>
  - [x] review-e2e (if tests/e2e changed): see the E2E review section

  ## Still placeholder (`TODO(user)`)
  <anything left for the user>
  ```

- Update `README.md`, `CLAUDE.md`, and the relevant skills when the step changes
  commands, conventions, or file layout.

## Watch for

- Section 4 items (name, domain, social links, accent color, résumé, analytics) are the
  user's call. Leave a placeholder and list it in the PR.
- Don't relax a Lighthouse or axe budget without a written reason in the PR and in
  `docs/TESTING.md`.
- Tooling versions here are newer than training data. Check `--help` and the official
  docs rather than remembered flags.
