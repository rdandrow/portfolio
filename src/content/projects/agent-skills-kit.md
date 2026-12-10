---
title: Agent Skills Kit
summary: Shared, versioned workflows for AI coding agents, with evals that prove the right skill loads and script tests on every change.
date: 2026-11-28
role: Creator
tags: [ai-agents, claude-code, test-automation, ci]
status: in-progress
links:
  repo: https://github.com/rdandrow/agent-skills-kit
cover:
  src: ./agent-skills-kit-cover.png
  alt: Terminal output of the kit’s script tests, one line per script, each with a check mark and its number of passing cases
# TODO(user): drafted from the repo's README and git history only; edit the voice to sound like you.
---

**Outcome:** one set of agent workflows drives the day-to-day work in this site's repo
and in the QA Evidence Toolkit. That's five plugins with 16 skills and three read-only
sub-agents. A lesson learned in one repo reaches the others through a versioned release.

## Context

[Claude Code](https://claude.com/claude-code) skills are written instructions an AI
coding agent loads for a task: run the app, execute a planned work item test-first,
review whether tests can be trusted, check a change in a browser, keep CI healthy.
Without a shared source, each repo writes its own. They drift apart, and a lesson
learned in one never reaches the rest.

The kit splits each skill in two:

- **The workflow lives in the kit**, as a versioned plugin.
- **The facts live in each repo**, in a project profile: commands, ports, the base
  branch, where the plan lives, and tooling quirks.

## What it does

A repo turns on the plugins it needs in its committed Claude Code settings, and its
coding agent gets:

- **kit-dev:** set up and check the project profile, run the app and clean up after
  it, execute a planned work item test-first from branch to pull request, wrap up a
  session, and add a package to a monorepo.
- **kit-testing:** review whether tests can actually fail (with a mutation script),
  write and debug Playwright tests, and test against a real database.
- **kit-browser:** check a change in a real browser, in light and dark mode at desktop
  and phone width.
- **kit-ci:** watch a pull request's checks and act on the result, change GitHub
  Actions safely, run Lighthouse budgets, handle dependency upgrades, and adopt
  stricter linters or type checks without blocking the repo.
- **kit-agents:** hand audits, coverage mapping, and docs research to read-only
  sub-agents, and verify what they find before using it.
- **Upkeep:** `check-installs.sh` reports plugins that are missing or behind,
  `check-profile.sh` finds profile lines a new release added, and a harvest step
  brings general lessons from each repo back into the kit.

## Risk or problem

Agent instructions are code that nothing compiles:

- **A command or flag can be wrong**, and the agent follows it anyway.
- **The wrong skill can load.** A skill's description decides when it's used, so an
  overlapping description can send a request to the wrong workflow.
- **Repos fall behind.** A repo can have a plugin enabled that was never installed, or
  stay several releases behind without anyone noticing.

## Approach

- **Enforce, don't just write down.** The profile contract, the version-bump rule, and
  a scan for private project names are scripts and hooks, not sentences.
- **Every guardrail traces to a real failure**, such as never undoing a test mutation
  with `git checkout`, and pushing only with approval.
- **Instructions are checked against the tool.** Each recommended command and flag is
  verified against the tool's help, docs, or source, or marked "unverified".
- **Evals for skill selection:** 31 eval cases run with `claude plugin eval` and check
  which skill an agent actually loads for a prompt, including cases that load two
  plugins and assert the right one wins.
- **A learning loop:** projects record lessons as they work. A harvest step brings the
  general ones back into the kit without project names, and a cleanup script tells
  each project which of its lessons landed.

## Featured test

A skill's description decides when it loads, so rewording one can quietly send
requests to the wrong workflow. This eval case loads two plugins at once and grades
which skill the agent actually picks for a request that sounds like both
([the case](https://github.com/rdandrow/agent-skills-kit/tree/501f6b2d0fa9a1bf803b286819654367f9d25179/evals/review-tests-beside-work-step)). The prompt:

```markdown
---
description: With kit-dev and kit-testing both loaded, a request to check that new tests can fail loads review-tests, not work-step.
tags: [cross-plugin, trigger, review-tests, work-step]
plugins: ["../../plugins/kit-dev", "../../plugins/kit-testing"]
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---

Review the tests I added for the footer on this branch before I push. I want to know whether they could actually fail, or whether they'd pass no matter what the code does.
```

Two graders: `review-tests` must be loaded,

```yaml
---
type: tool_used
tool: Skill
input_match: '"skill"\s*:\s*"(?:[\w-]+:)?review-tests"'
---
```

and `work-step` must not be, not even once:

```yaml
---
type: tool_used
tool: Skill
input_match: '"skill"\s*:\s*"(?:[\w-]+:)?work-step"'
min: 0
max: 0
---
```

The techniques: a negative assertion (`max: 0`) alongside the positive one, so a run
that loads both skills fails; and a prompt in a user's own words, not the skill's
vocabulary.

## Tools

Bash, ShellCheck, actionlint, jq, `claude plugin eval`, and GitHub Actions: kit
checks, script tests on macOS, and automatic release tags per plugin version.

## Findings and results

- 60 pull requests merged, each one through CI.
- `check-installs.sh` catches the two silent failures in practice: a plugin enabled but
  never installed in the repo, and an update command that reports "already at the
  latest version" for a plugin that isn't installed at all.
- Workflows such as test-first work steps, mutation checks for new tests, and CI
  watching behave the same way in each repo that uses the kit.

## What's next

- A path for promoting brand-new skills into the kit, not just lessons for existing
  ones (an audit found the harvest handles the second well but not the first).
