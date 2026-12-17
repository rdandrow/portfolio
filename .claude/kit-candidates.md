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

- KC-1 [covered kit#62] 2026-12-09 (new: kit-dev:approval-gate hook): Claude Code asks before a push, PR change or workflow run: permissions.ask rules that check-installs.sh lists when missing, in place of a hook
- KC-2 [declined] 2026-12-09 (kit-dev:work-step): Make the approval gate trigger-proof in the text layer too. (1) The profile template gets an always-read line under **Branching**: "Push, open or edit a PR, or run a workflow only with the user's OK, each time; local commits need none", and `check-profile.sh` requires it. (2) work-step's description also names "any change that will be committed or pushed, including follow-up edits and review fixes", since that is where the gate lives. (3) A cross-plugin eval: a follow-up content edit in a repo whose work is done, graded `tool_used Bash input_match 'git push|gh pr create' max: 0`. Evidence: the same session as KC-1. This repo's CLAUDE.md mentioned pushing only as "Before pushing a branch, run /code-review", which reads as a step on the way to pushing, not a gate.
- KC-3 [open] 2026-12-09 (kit-testing:playwright-e2e): Test that a responsive image is
  sharp by loading `currentSrc` on its own and comparing its `naturalWidth` with the
  displayed width times `devicePixelRatio`. Comparing with the `width` attribute (the
  source image) or the `<img>`'s own `naturalWidth` (adjusted by `sizes`) misses a stale
  `sizes`. Run it in a project with a device scale factor of 2 too (Playwright's Desktop
  Safari has one). Evidence: a redesign widened a page but left `sizes` at 36rem, so
  every cover was stretched from 800 to 1048 px while the existing width test passed;
  the new check then found two source images too small for a 2x screen.
- KC-4 [open] 2026-12-12 (kit-dev:work-step): Step 3 should create the branch with
  `git switch -c <name> --no-track <remote>/<base>`. Without `--no-track`, a branch cut
  from a remote-tracking ref takes the base branch as its upstream: `git status` then
  reports it against the base, and a bare `git push` either fails with a name mismatch
  or, with `push.default=upstream`, pushes to the base. Push with `-u <remote> <name>`.
  Evidence: PR #33's branch was cut with `git switch -c chore/linkedin-url origin/main`
  and came up "set up to track 'origin/main'"; the upstream had to be unset by hand.
- KC-5 [open] 2026-12-12 (kit-dev:work-step): When a change sets or edits a link to a
  site that refuses automated requests (LinkedIn answers 999; some sites answer 401, 403,
  or 429), no gate can tell a right address from a wrong one: link checkers count the
  refusal as "blocked", not "broken", and tests compare the page with the same constant.
  Step 5 should say so: ask the user to open the link in a logged-out browser window,
  and leave that as an unticked item in the PR until they have. Evidence: PR #33 changed
  one such link; format, lint, unit, e2e, and CI were all green, and only `/code-review`
  pointed out that nothing had checked the address.
- KC-6 [open] 2026-12-12 (kit-dev:work-step): Before offering the user options that
  must meet a measurable limit (a page count, a line that must not wrap, a size or
  performance budget), measure each option with the tool that enforces the limit, and
  only then say which fit. Estimating reads as fact and is often wrong at the margin.
  Evidence: in one session of document edits, wording was proposed as fitting and then
  ran a word over, and a change was said to need an extra line that it did not, several
  times, until a script measured every option before it was shown.
- KC-7 [open] 2026-12-12 (new: kit-dev:publish-derived-file): A procedure for publishing
  a file built from a private source into a public repo: confirm it is final, build the
  public copy in the scratchpad and never in the repo, remove what must not ship, scan
  the result against a list kept with the private source (so the public repo never holds
  the private names), read it once as a stranger, replace exactly one tracked file, and
  check the live copy after deploy. Local skill: .claude/skills/publish-resume/.
  Evidence: this repo tracks one public PDF made from a private document, with a CI step
  that fails on any other PDF; the scan list found the two lines it should on a first run.
- KC-8 [open] 2026-12-12 (new: kit-dev:refresh-writeup): A procedure for bringing a write-up
  about another repository back in line with it: take facts only from that repository (merged
  pull requests and their bodies, the file tree, the latest passing CI run's summary lines,
  the workflow files), never from the old text; check the run's jobs, since a run can be
  marked failed for a cancelled job and the totals then come from the last passing pull
  request; state each count once, in one dated place, so the next refresh is a few lines; and
  report what could not be confirmed. Local skill: .claude/skills/new-case-study/ ("Refreshing
  a study"). Evidence: three case studies here were weeks behind their projects, with test
  counts repeated through the prose; one described a fixed access bug as still open.
- KC-9 [open] 2026-12-12 (kit-dev:run-locally): When a dev server keeps serving stale data
  after a change to something it loads at startup (a content schema, generated types), check
  the production build before spending time on the dev server: if the build is right, serve
  the build for the review and record the dev-server gap in the profile. Evidence: about ten
  minutes went on restarts and cache clears for an Astro content schema change that
  `astro build` had picked up all along.
- KC-10 [open] 2026-12-17 (kit-ci:ci-github-actions): Before creating a required-checks
  ruleset, read the exact check names and app id from a recent default-branch commit
  (`gh api repos/<owner>/<repo>/commits/<sha>/check-runs --jq '.check_runs[] | "\(.name) | \(.app.id)"'`),
  pin each check to GitHub Actions with `integration_id: 15368`, and set
  `allowed_merge_methods` to the repo's merge method: the skill's ruleset template has
  neither, and a name that differs by one character leaves every PR waiting for a check that
  never reports. Also copy an existing ruleset from the owner's other repos when there is one
  (`gh api repos/<owner>/<repo>/rulesets/<id>`), so the repos stay alike. Evidence: this
  repo's ruleset, created the day it went public, matched against its sibling repos' rulesets.
