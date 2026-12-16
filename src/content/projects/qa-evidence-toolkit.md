---
title: QA Evidence Toolkit
summary: A desktop app that turns screenshots into annotated, side-by-side evidence and a redacted bug report, with Playwright checks that compare the exported pixels with the screen.
date: 2026-11-18
updated: 2026-12-16
stats:
  - value: '1,700+'
    label: unit and component tests
  - value: '70+'
    label: Playwright end-to-end tests
  - value: '15+'
    label: desktop-app tests on macOS
  - value: '98%+'
    label: statement coverage
role: Designed, built, and tested
tags: [playwright, typescript, canvas-testing, ci]
status: in-progress
links:
  repo: https://github.com/rdandrow/qa-evidence-toolkit
cover:
  src: ./qa-evidence-toolkit-cover.png
  alt: The Compare app showing three screenshots side by side, labelled Design, iOS, and Android, with a numbered red rectangle around the difference in each of the last two
# TODO(user): drafted from the repo's README, plan, and git history only; edit the voice to sound like you.
---

**Outcome:** two of the toolkit's three modules work end to end in a macOS desktop app.
Compare lines up to four screenshots side by side, marks the differences, and exports
one PNG. Report turns that evidence into a redacted bug report, ready for a ticket.
Every change runs through unit tests, Playwright against the production build, and a run
of the desktop app itself.

## Context

QA work moves between three jobs: proving a discrepancy, writing it up so a developer
can act on it, and working out why automated tests fail intermittently. Most tools
cover one of them. The QA Evidence Toolkit connects them with three modules, Compare,
Report, and Triage, that share one evidence model, a `Finding`.

It's a TypeScript monorepo (npm workspaces): a Vite, React, and Konva app with Zustand
state, in an Electron shell, and a shared `core` package. It's tested with Vitest and
Testing Library, and Playwright with axe.

## What it does

Two modules work today, as tabs in one desktop app.

**Compare** puts screenshots side by side:

- **Intake:** paste, drag and drop, or choose two to four screenshots. Anything that
  isn't a usable image is rejected, with the reason shown.
- **Line up and annotate:** match the images by height or width, then mark them with
  rectangles, arrows, text, and numbered markers. Shapes stay on their image when the
  layout changes.
- **Label, undo, redo:** each image has an editable label drawn into the picture, and
  up to 100 steps can be undone.
- **Export:** one PNG, saved or copied to the clipboard, at full resolution and without
  selection handles.

**Report** turns that evidence into a redacted, Jira-ready bug report:

- **Start from the comparison:** one button carries the screenshots and the annotated
  image into a new report, and the OS and browser fill in on their own.
- **A live, redacted preview:** the Markdown report updates as you type. Every secret
  the rules find (API keys, tokens, passwords in URLs, email addresses, IP addresses,
  phone numbers) is replaced with a placeholder and highlighted.
- **Review each value:** keep or redact each one found, with a safe list for test
  accounts that never holds a credential.
- **Logs and HAR files:** attach them. A HAR is trimmed to the request basics (no
  headers, cookies, or bodies) before redaction runs.
- **Export:** `report.md` and its files in one folder, with every image drawn again as a
  PNG so its metadata is gone.

Both modules share one evidence record, a `Finding`. The planned **Triage** module will
read it too, to find flaky tests and cluster CI failures.

## Risk or problem

A tool that produces bug evidence has to be trustworthy itself:

- **An export that doesn't match the screen** puts wrong evidence in a ticket.
- **A redacted report that isn't.** A secret that slips past the rules ends up in a
  ticket that looks safe. Redaction reads text only, so the app says plainly that a
  screenshot's contents aren't redacted.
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
- **A leak check on the exported report:** a Playwright flow goes from Compare to an
  exported report, then checks that none of the known test secrets appear in any of its
  files.
- **Every new test gets a mutation check:** break the behavior it claims to cover and
  confirm it fails.
- **CI on every pull request:** lint, type check, unit and component tests, and build;
  Playwright end to end; and the desktop app on macOS. A ruleset on `main` requires the
  first two to merge.

Built with AI coding agents under the [Agent Skills Kit](/projects/agent-skills-kit)'s workflows: see
[how these projects are built](/projects#how-these-projects-are-built).

## What the testing caught

- **A security check that passed with the policy removed.** The desktop app's network
  check stayed green when the security policy it was meant to prove was taken out.
  Breaking the code on purpose exposed it, and the test was strengthened until removing
  the policy fails it.
- **An export that could cut off markup.** With up to four images, annotations in the
  label band could be clipped from the exported PNG, and markup on a removed panel was
  left off the canvas. A review of that change caught both before merge, and each was
  fixed and given a test.
- **A race the green runs hadn't shown.** The Playwright specs read the display scale
  as soon as the canvas appeared, before the app had published it. They passed, by
  timing. The page object now waits until the canvas is on screen at the size the state
  reports.

The mutation checks hold up: in the export work, 23 deliberate breaks were all caught,
one of them only after a test was tightened.

## Featured test

This Playwright test draws on the canvas, exports with the keyboard shortcut while a
text edit is still open, and compares the exported PNG with a screenshot of the canvas,
pixel for pixel. An excerpt
([full file](https://github.com/rdandrow/qa-evidence-toolkit/blob/b76d5888f5b9bd8e021c4da0fe7fdb24969d7552/apps/desktop/e2e/export.spec.ts#L29-L61)):

```ts
test('the export matches the screen, with labels and annotations, and no handles', async ({ compare }) => {
  await compare.loadPair(pair)
  expect((await compare.state()).scale).toBe(1)
  await compare.renameSlot('Actual', 'Build 1.3')
  await compare.selectTool('Rectangle')
  await compare.drag({ x: 1000, y: 150 }, { x: 1300, y: 330 })
  await compare.selectTool('Marker')
  await compare.clickCanvas({ x: 1340, y: 140 })
  await compare.selectTool('Text')
  await compare.clickCanvas({ x: 1000, y: 380 })
  await compare.typeText('Moved and recolored')

  // From the open text editor, the marker still selected: the edit is committed first,
  // and the handles stay out of the image.
  const { png } = await compare.exportWithShortcut()

  await expect.poll(async () => (await compare.state()).textDraft).toBeNull()
  const { annotations, layout } = await compare.state()
  expect(annotations.map((a) => a.kind)).toEqual(['rect', 'marker', 'text'])
  expect(pngSize(png)).toEqual(layout!.canvas)
  // Deselect, so the screen shows what the export should: no handles.
  await compare.press('Escape')
  await expect.poll(async () => (await compare.state()).selectedId).toBeNull()
  const screen = await compare.pixels(await compare.canvasScreenshot())
  const exported = await compare.pixels(png)
  // The same drawing code at the same scale: no tolerance needed. If a browser or GPU
  // ever differs by a shade, measure it and allow that, and say why here.
  expect(pixelDifference(exported, screen)).toEqual({ different: 0, largest: 0 })
  // The gap between the images is white in the image too (owner's choice), not the
  // page's grey: the middle of the gap, halfway down.
  const gap = (Math.floor(layout!.canvas.height / 2) * exported.width + layout!.a.width + 2) * 4
  expect([...exported.data.subarray(gap, gap + 4)]).toEqual([255, 255, 255, 255])
})
```

The techniques: a page object drives the canvas by coordinates, because canvas shapes
aren't in the accessibility tree. The spec reads the app's state through a small
test-only reader, which only the end-to-end build includes, and waits on that state
with `expect.poll` instead of sleeping. And it allows zero pixel difference, with a
comment that says what to do if a browser ever differs.

## What's next

- The Triage module, reading the same `Finding` as Compare and Report.
- Packaging: the desktop app runs from source for now, and isn't packaged or signed.
