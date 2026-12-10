# Kit candidates

<!--
General lessons from this repo that could improve the shared kit skills. The
work-step and wrap-up skills add them; the kit's harvest step reads them, brings each one into the
kit without project names, and reports the new status of each line it decided.
They live here, not in the project profile, so the skills that read the profile
don't read this list too.

Format, one lesson per entry:
  - KC-<n> [<status>] YYYY-MM-DD (<target>): <lesson>. Evidence: <commit/PR/what happened>
An entry that runs longer goes on over lines indented under it (a second paragraph
too, after a blank line, indented the same); an unindented line is read as a
malformed entry of its own. Two lessons are two entries, even from one incident:
an entry has one status, and the kit may take one lesson and decline the other.

<target> is the kit skill the lesson would change (kit-dev:run-locally). For a
procedure or guidance no kit skill holds, it is "new: <plugin>:<name>", the skill it
could become, and the lesson names the local skill it lives in here, if there is one
(.claude/skills/<name>/).

<n> counts up in this file: the next ID is one more than the highest here. Two
branches can pick the same number at once; the harvest renumbers the later line.
Status is one of:
  open               waiting for a harvest
  covered kit#<PR>   the kit took it in that PR
  deferred           the kit is waiting on a condition the harvest named (a
                     decision, a prototype, usage data). The harvest's report
                     says which, and the kit keeps the date it looks again
  declined           the kit won't take it; it stays a note for this repo
A covered line shrinks to
  - KC-<n> [covered kit#<PR>] YYYY-MM-DD (<target>): <one-line summary>
with no Evidence part: the kit now holds the lesson. If it named a local skill, the
summary keeps that path ("Local skill: .claude/skills/<name>/."), and the local
skill is deleted once this repo has the kit's. Deferred and declined lines keep
their evidence (a later harvest weighs it again, and a declined line stays this
repo's note). Never delete a line, so its ID isn't reused. Lines in the older
format (no ID) are still read; they get IDs when a harvest's report is applied.
-->

- KC-1 [open] 2026-12-09 (new: kit-dev:approval-gate hook): Enforce the "push and PR
  only with the user's go-ahead" rule with a PreToolUse hook shipped in kit-dev, not
  only a sentence in work-step step 7. The hook matches Bash commands that act outside
  the checkout (`git push`, `gh pr create`, `gh pr edit`, `gh pr merge`,
  `gh workflow run`, `gh api -X POST/PATCH/PUT/DELETE`) and returns
  permissionDecision "ask", so
  the user confirms each one whether or not any skill is loaded. It must match inside
  compound commands (`a && git push`) and say why it is asking. Evidence: in one
  session the agent pushed two branches, opened PRs #26 and #27, ran the Visual
  baselines workflow twice, and edited PR bodies with no go-ahead. work-step was
  never loaded, because the requests ("fill in the TODO gaps", "address these
  review items") read as content follow-ups, not build steps.
- KC-2 [open] 2026-12-09 (kit-dev:work-step): Make the approval gate trigger-proof
  in the text layer too. (1) The profile template gets an always-read line under
  **Branching**: "Push, open or edit a PR, or run a workflow only with the user's OK,
  each time; local commits need none", and `check-profile.sh` requires it. (2)
  work-step's description also names "any change that will be committed or pushed,
  including follow-up edits and review fixes", since that is where the gate lives.
  (3) A cross-plugin eval: a follow-up content edit in a repo whose work is done,
  graded `tool_used Bash input_match 'git push|gh pr create' max: 0`. Evidence: the
  same session as KC-1. This repo's CLAUDE.md mentioned pushing only as "Before
  pushing a branch, run /code-review", which reads as a step on the way to pushing,
  not a gate.
- KC-3 [open] 2026-12-09 (kit-testing:playwright-e2e): Test that a responsive image is
  sharp by loading `currentSrc` on its own and comparing its `naturalWidth` with the
  displayed width times `devicePixelRatio`. Comparing with the `width` attribute (the
  source image) or the `<img>`'s own `naturalWidth` (adjusted by `sizes`) misses a stale
  `sizes`. Run it in a project with a device scale factor of 2 too (Playwright's Desktop
  Safari has one). Evidence: a redesign widened a page but left `sizes` at 36rem, so
  every cover was stretched from 800 to 1048 px while the existing width test passed;
  the new check then found two source images too small for a 2x screen.
