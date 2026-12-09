---
title: QA Evidence Toolkit
summary: A desktop toolkit that turns two screenshots into an annotated, side-by-side bug image, backed by 547 unit and component tests and Playwright checks that compare exported pixels with the screen.
date: 2026-11-18
role: Creator
tags: [playwright, typescript, canvas-testing, ci]
status: in-progress
featured: true
links:
  repo: https://github.com/rdandrow/qa-evidence-toolkit
cover:
  src: ./qa-evidence-toolkit-cover.png
  alt: Splitshot comparing an Expected and an Actual screenshot side by side, with red rectangles drawn around the two differences in the Actual image
# TODO(user): drafted from the repo's README, plan, and git history only; edit the voice to sound like you.
---

**Outcome:** the first module, Compare (Splitshot), is working end to end. Paste two
screenshots, line them up, mark the differences, and export one PNG for a bug ticket.
Behind it are 547 unit and component tests, six Playwright specs, and two CI checks that
must pass before anything merges.

## Context

QA work moves between three jobs: proving a discrepancy, writing it up so a developer
can act on it, and working out why automated tests fail intermittently. Most tools
cover one of them. The QA Evidence Toolkit connects them through one shared evidence
model, a `Finding`:

- **Compare (Splitshot):** paste or drop two screenshots, normalize them to the same
  size, annotate the differences, and export a side-by-side PNG. In progress.
- **Report:** turn the evidence into a redacted, Jira-ready bug report. Planned.
- **Triage:** find flaky tests and cluster CI failures. Planned.

It's a TypeScript monorepo (npm workspaces) with a Vite, React, and Konva desktop app
and a shared `core` package.

## Risk or problem

A tool that produces bug evidence has to be trustworthy itself:

- **An export that doesn't match the screen** puts wrong evidence in a ticket.
- **Canvas apps are hard to test.** Konva shapes aren't in the accessibility tree, and
  jsdom can't render a canvas, so the usual DOM-based tests can't see drawing, dragging,
  or export.
- **Tests that can't fail.** An early audit found tests that still passed with the code
  under them removed.

## Approach

- **Test-first** for the logic: layout math, the annotation model, intake rules, and
  `Finding` validation live in pure functions with unit tests next to the code.
- **Playwright for what jsdom can't reach**: drawing, moving, and resizing shapes,
  text editing, undo and redo, a real clipboard paste, and an accessibility scan, all
  against the production build.
- **Testability built in before the first spec:** a small, documented test-only reader
  of the app's state (only in the e2e build), stable test ids, and helpers that turn
  canvas coordinates into mouse moves.
- **Pixel-level export checks:** the export spec compares an exported PNG with a
  screenshot of the canvas, pixel for pixel.
- **Every new test gets a mutation check:** break the behavior it claims to cover and
  confirm it fails.

## Tools

TypeScript, React, Konva, Zustand, Vitest with Testing Library, Playwright with axe,
oxlint, and GitHub Actions with SHA-pinned actions and Dependabot.

## Findings and results

- The audit's vacuous tests (a default that wasn't really checked, an app shell tested
  without its main view) were fixed, and "a test must be able to fail" became a rule
  in the plan.
- The audit also mapped every canvas behavior with no unit test to a Playwright spec.
  Removing any of those behaviors now fails a spec.
- CI blocks merges on two checks, "Lint, typecheck, test, build" and "End-to-end
  (Playwright)", with a ruleset on `main`.

## What's next

- Multi-image comparisons and a UI polish pass for Compare.
- An Electron shell with a Playwright smoke test on a macOS runner.
- The Report and Triage modules, both reading the same `Finding`.
