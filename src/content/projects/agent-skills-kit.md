---
title: Agent Skills Kit
summary: Shared, versioned workflows for AI coding agents, in daily use across my projects, with evals that check the right skill loads and tests that run on every change.
date: 2026-11-28
updated: 2026-12-22
stats:
  - value: '17'
    label: skills in 5 plugins
  - value: '55+'
    label: eval cases
  - value: '1,600+'
    label: script-test cases
  - value: '5+'
    label: projects using it daily
role: Designed, built, and tested
tags: [ai-agents, claude-code, evals, test-automation]
status: shipped
links:
  repo: https://github.com/rdandrow/agent-skills-kit
cover:
  src: ./agent-skills-kit-cover.png
  alt: Terminal output of the kit’s script tests, listing twenty-two scripts, each with a check mark and its number of passing cases
# TODO(user): drafted from the repo's README and git history only; edit the voice to sound like you.
---

**Outcome:** one set of agent workflows drives the day-to-day work in my other projects,
including [this site](https://github.com/rdandrow/portfolio), the [QA Evidence Toolkit](/projects/qa-evidence-toolkit),
[RD Blog](/projects/rd-blog), [Keelson](https://github.com/rdandrow/keelson), and
[Sailplan](https://github.com/rdandrow/sailplan). A lesson learned in one repo reaches the
others through a versioned release. The kit is at v1: every plugin is at 1.0 or later, with
written rules for what an update can change in a repo that uses it.

## Context

[Claude Code](https://claude.com/claude-code) skills are written instructions an AI
coding agent loads for a task: run the app, execute a planned work item test-first,
review whether tests can be trusted, check a change in a browser, keep CI healthy.
Some also carry guidance on how the code itself is built: how an API reports its
errors, what a health check should test, who may call an endpoint, and how a switch
meant only for tests stays off in production. Without a shared source, each repo
writes its own. They drift apart, and a lesson learned in one never reaches the rest.

The kit splits each skill in two:

- **The workflow or guidance lives in the kit**, as a versioned plugin.
- **The facts live in each repo**, in a project profile: commands, ports, the base
  branch, where the plan lives, and tooling quirks.

The kit enforces its own rules with Bash scripts, which have tests of their own. GitHub
Actions runs those tests on Linux and macOS, along with ShellCheck and actionlint, and
each plugin version gets its own release tag, which can't be moved or deleted once it's
published.

## What it does

A repo turns on the plugins it needs in its committed settings, and its coding agent
gets:

- **kit-dev:** run the app, take a bug, a feature, or a planned item test-first from
  branch to pull request, audit a pull request another session or person wrote, add a
  package to a monorepo, and end a session with its lessons recorded.
- **kit-testing:** review whether tests can actually fail, write and debug Playwright
  tests, and test against a real database.
- **kit-browser:** check a change in a real browser, in light and dark mode at desktop
  and phone width.
- **kit-ci:** watch a pull request's checks and act on the result, change CI,
  budgets, and dependencies safely, and adopt or tighten a linter, type checker, or
  formatter without blocking the repo on old code.
- **kit-agents:** hand audits and research to read-only sub-agents, and verify what
  they find.
- **Upkeep:** scripts report plugins that are missing or behind, and a harvest step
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
  verified against the tool's help, docs, or source, or marked "unverified", and a
  change to what a skill does gets a trial run before it ships.
- **A version number is a promise.** Within a major version, the names, scripts, and
  profile lines a repo depends on stay. A breaking change needs a new major version, and
  its changelog entry gives the steps to update.
- **Evals for skill selection:** cases run with `claude plugin eval` check which skill
  an agent actually loads for a prompt, including cases that load two plugins and
  assert the right one wins.
- **A learning loop:** projects record lessons as they work. A harvest step brings the
  general ones back into the kit without project names, and a cleanup script tells
  each project which of its lessons landed. Every lesson offered to the kit leaves with
  a decision: taken in, declined, or deferred with a date to look again.
- **A section before a skill.** A lesson goes into an existing skill when one fits,
  because every skill's description costs room in every session. A new skill needs my
  approval, a trial run on a different stack, and an eval that checks a plain request
  loads it, and its description is paid for by shortening others in its plugin. One
  project's evidence is enough: the trial stands in for waiting until a second asks.
- **CI on every pull request:** ShellCheck, actionlint, a budget for skill descriptions,
  and the script tests on Linux and macOS. A change to a plugin also runs that plugin's
  evals before it's pushed.

The kit is built the way it tells other projects to build, with AI coding agents under
its own workflows: see [how these projects are built](/projects#how-these-projects-are-built).

## What the testing caught

- **Skills listed without their descriptions.** On a model with a 200,000-token
  window, measuring showed that none of the kit's skills kept its description in the
  agent's skill list, so nothing told the agent when to use them. One setting brought
  them all back. The README says how to check a repo for it, and the kit's setup step
  now offers it.
- **A judge that failed correct answers.** Some evals are graded by a model. Measured
  over 80 runs, the default judge marked 3 correct plans wrong. A stronger one marked
  none wrong, and rejected all 20 plans written from deliberately reversed rules. The
  evals now name their judge.
- **Checks that skipped work without saying so.** A guard for untagged eval cases read
  only one folder layout, so a nested case would have been skipped silently, and a case
  with a missing field stopped the listing for every case after it. Both now fail out
  loud.
- **The same problems, audit after audit.** A pull request can get a second read: an
  audit by a session that didn't write it. Reading 19 of those audits side by side
  showed the same seven kinds of problem coming back. The most common was a defect in
  a commit made after the last review round, often the round's own fixes: 10 of the
  11 kit pull requests had one. Now each round's fixes get a review round of their
  own, up to three, and the pull request lists any commit no round read.

The scripts' own tests get mutation checks: in one change, 12 deliberate breaks were all
caught, two of them only after the tests were improved.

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

## What's next

- Build a ledger of what the pull request audits find, so a kind of problem that keeps
  coming back can become a check that runs before the pull request.
- Measure how often a request still loads a skill that is listed by name only.
