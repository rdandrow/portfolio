---
name: manual-browser-check
description: Verify keyboard navigation, focus order, focus-visible styles, or other multi-step interactive behavior on this site. Use instead of looping mcp__client__runPlaywrightCode, which is unreliable for anything beyond a single action in this environment.
---

`mcp__client__runPlaywrightCode` reliably hangs or returns "interrupted before a
result was received" for anything beyond one simple action (a single click, a single
screenshot). Do not retry it in a loop — it will not get unstuck. For tab-order,
focus-visible, reduced-motion, or any other multi-step keyboard/focus check, write a
throwaway Playwright spec instead and run it through the CLI, which is reliable
(it's the same runner backing `npm run test:e2e`).

## Pattern

1. Write the check as a real Playwright test in a scratch file inside `tests/e2e/`
   (that's this project's configured `testDir` — a file outside it won't be
   discovered), prefixed with `_scratch-` so it's obviously temporary, e.g.
   `tests/e2e/_scratch-keyboard-check.spec.ts`. Delete it when done unless the check
   is worth keeping as a real regression test (in which case rename/move it to
   describe what it covers, dropping the `_scratch-` prefix).
2. Use `page.keyboard.press('Tab')`, `page.locator(':focus')` /
   `page.evaluate(() => ...)` against `document.activeElement`, and `expect(...)`
   assertions — the same APIs that caused `runPlaywrightCode` to hang work fine
   inside a real spec file. Prefer `page.locator(':focus').toHaveAttribute(...)`
   over hand-rolled polling.
3. Run it directly, scoped to just that file, against Chromium:

   ```bash
   npx playwright test tests/e2e/_scratch-keyboard-check.spec.ts --project=chromium
   ```

4. If you need to *see* the result rather than just assert on it, add
   `await page.screenshot({ path: '/tmp/check.png' })` inside the test and then Read
   the image, or run with `--headed` locally.
5. Delete the scratch spec file after reporting results (or fold it into a kept test
   with `replace_all`-free edits), so manual checks don't pollute the committed test
   suite.

## When the lightweight browser tools are fine

Single-shot, non-looping actions are fine with the interactive tools:

- `mcp__client__openBrowserPage` — open/reuse a page.
- `mcp__client__screenshotPage` — one visual snapshot (responsive layout, light/dark).
- `mcp__client__readPage` — one accessibility-tree snapshot (heading levels, landmark
  structure, current focused element).

Reach for the scratch-spec pattern above as soon as the check needs more than one
browser action in sequence (e.g., "press Tab N times and record what's focused each
time").
