---
name: watch-pr-ci
description: Watch a pull request's GitHub Actions checks after a push and act on the result — wait without polling, confirm the run matches the pushed commit, and on pass update the PR and report; on failure triage (real failure, flaky test, or infrastructure), fix and re-push within limits, or stop and report. Use right after pushing to a PR branch, when asked to "watch CI", "babysit the PR", or "fix CI until green", or when a check on an open PR fails.
---

Companion to `ci-github-actions` (what the jobs do, how to read a failed run). This
skill is the loop around it. Merging is always the user's call: this skill never merges,
never approves, and never changes repo settings.

## 1. Find the run for the commit you pushed

Checks take a few seconds to register after a push, and an older run for the previous
commit may still be listed. Always match on the **head SHA**:

```sh
SHA=$(git rev-parse HEAD); BRANCH=$(git branch --show-current)
until RUN=$(gh run list --branch "$BRANCH" --workflow ci.yml --commit "$SHA" --json databaseId -q '.[0].databaseId') && [ -n "$RUN" ]; do sleep 5; done
echo "$RUN"
```

(`sleep` inside an until-loop that waits for a condition is fine. A fixed `sleep 300`
"to give CI time" is not.)

## 2. Wait without polling

Run the watcher as a **background** Bash command (`run_in_background: true`). You're
notified when it exits, so don't re-read its output or poll in between:

```sh
gh run watch "$RUN" --exit-status --interval 20 >/dev/null 2>&1; echo "exit=$?"
gh run view "$RUN" --json jobs -q '.jobs[] | "\(.name): \(.conclusion)"'
```

Expect about 5 minutes (Lighthouse is the long pole, at about 4.5 minutes). Do other
independent work meanwhile, and tell the user what you're waiting on. If the session
must end before CI finishes, say so and give the run URL. Don't leave a `/loop` or
scheduled agent behind unless the user asks for one.

## 3. On pass

1. Confirm the run's `headSha` is still the branch tip (`gh pr view --json headRefOid`).
   A green run for an older commit proves nothing.
2. Skim for new warnings in the logs:
   `gh run view "$RUN" --log | grep -iE "warn|deprecat|⚠"`. Report anything new; don't
   fix it unasked.
3. Update the PR body's test plan with the run link and check results
   (`gh pr edit <n> --body-file ...`). Report to the user: checks, durations, the
   Lighthouse table (from the `lighthouse-report` artifact via
   `node scripts/ci-summary.ts`, or the run summary).

## 4. On failure: triage before touching anything

```sh
gh run view "$RUN" --log-failed | tail -80
gh run download "$RUN" -n playwright-report -D "$SCRATCH/pw-$RUN"     # e2e
gh run download "$RUN" -n lighthouse-report -D "$SCRATCH/lh-$RUN"     # Lighthouse
```

Classify it:

| Kind                     | Signs                                                                                                                   | Action                                                                                                                                                     |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Real failure**         | Reproduces locally with `CI=1 npm run <script>`; the assertion names site behavior                                      | Fix the cause with the matching skill (`playwright-debug`, `lighthouse-ci`, `ci-github-actions`). Commit, run the local gates, push, and go back to step 1 |
| **CI-only real failure** | Doesn't reproduce locally, but fails the same way every run (Linux fonts, case-sensitive paths, timezone, runner speed) | Same as above; the CI environment is the truth. See "passes locally but fails in CI" in `ci-github-actions`                                                |
| **Flaky test**           | Marked "flaky" in the Playwright report (passed on retry), or different failures across runs                            | A bug to fix (`playwright-debug`, `--repeat-each`), not to re-run away. Report it even if the run went green on retry                                      |
| **Infrastructure**       | npm registry or apt 5xx, `actions/*` download errors, runner lost, cancelled by timeout with no test output             | One `gh run rerun "$RUN" --failed`, and say so in the PR. If it fails the same way again, stop and report                                                  |
| **Invalid workflow**     | Run fails in seconds with "Invalid workflow file" or no jobs                                                            | Fix the YAML or expression; see `ci-github-actions`                                                                                                        |

## 5. Limits: when to stop and hand back

- **At most 3 fix-and-push cycles** per request. After that, stop and report what you
  tried and what you think is wrong.
- **Push only where the user approved pushing**, for this branch in this session.
  Approval for one PR doesn't extend to another, or to `main`.
- Never make a check pass by weakening it: no lowered budgets, skipped or `.only`
  tests, new retries, longer timeouts, `continue-on-error`, or deleted assertions. A
  budget change goes through `lighthouse-ci` and needs the user's agreement.
- Never force-push over commits the user may have pulled. Use a new commit, or
  `git revert` for temporary changes.
- Don't touch unrelated failures (e.g. a Dependabot PR); report them.

## Proving a gate can go red

When a PR adds or changes a check, prove it can fail: push one clearly labelled
`TEMP:` commit that breaks the site behavior (for example an `<img>` without alt,
which should fail lint, e2e axe, and Lighthouse accessibility), watch it go red with
this skill, then `git revert` it and watch it go green again. Record both run links in
the PR's test plan.
