---
name: manual-browser-check
description: Verify keyboard navigation, focus order, focus-visible styles, or other multi-step interactive behavior on this site. Also covers what to do when mcp__client__navigatePage, screenshotPage, or runPlaywrightCode return "interrupted before a result was received" in this environment.
---

`mcp__client__runPlaywrightCode` reliably hangs or returns "interrupted before a
result was received" for anything beyond one simple action (a single click, a single
screenshot). Do not retry it in a loop — it will not get unstuck. For tab-order,
focus-visible, reduced-motion, or any other multi-step keyboard/focus check, write a
throwaway Playwright spec instead and run it through the CLI, which is reliable
(it's the same runner backing `npm run test:e2e`).

## "Interrupted" does not mean failed

In this environment, `mcp__client__navigatePage` and `mcp__client__screenshotPage`
can _also_ return "The tool call was interrupted before a result was received" even
for a single, otherwise-valid action — not just `runPlaywrightCode`. The action
server-side frequently still completed. Do not assume failure and do not immediately
retry the same call (a second `navigatePage` to the same URL, or back-to-back
`screenshotPage` calls, can compound the hang).

Instead:

1. Check the shared-page-list banner that accompanies the next tool result or user
   message — it shows each page's current title and URL. If it reflects the
   navigation you just attempted (e.g. the title changed to the target page's
   `<title>`), the call succeeded; proceed from there rather than re-navigating.
2. If you need visual confirmation and `screenshotPage` was the thing that hung,
   don't retry it — fall back to the scratch-spec pattern below
   (`page.screenshot({ path: '/tmp/check.png' })` inside a real Playwright test,
   then Read the image). It's slower but doesn't hang.
3. Only retry the interactive tool once, and only after confirming via step 1 that
   the previous call genuinely had no effect (title/URL unchanged from before the
   attempt).

## Pattern

1. Write the check as a real Playwright test in a scratch file inside `tests/e2e/`
   (that's this project's configured `testDir` — a file outside it won't be
   discovered), prefixed with `_scratch-` so it's obviously temporary, e.g.
   `tests/e2e/_scratch-keyboard-check.spec.ts`. Delete it when done unless the check
   is worth keeping as a real regression test (in which case rename/move it to
   describe what it covers, dropping the `_scratch-` prefix).
2. Follow the `playwright-e2e` skill's conventions even in scratch specs: import
   `{ test, expect }` from `./fixtures` and use page-object fixtures
   (`sitePage.skipLink`, `homePage.header.navLink('About')`). Use
   `page.keyboard.press('Tab')` with web-first assertions like
   `await expect(sitePage.skipLink).toBeFocused()`. **Never `waitForTimeout`**: assert
   the state you're waiting for (`toBeFocused`, `toBeVisible`, `toHaveCSS`) and let it
   retry. If a check needs a locator that doesn't exist yet, add it to the page object;
   it's probably worth keeping.
3. Run it directly, scoped to just that file, against Chromium:

   ```bash
   npx playwright test tests/e2e/_scratch-keyboard-check.spec.ts --project=chromium
   ```

4. If you need to _see_ the result rather than just assert on it, add
   `await page.screenshot({ path: '<scratchpad>/check.png' })` after a web-first
   assertion that the page is in the state you want (not after a sleep), then Read the
   image. Use `page.setViewportSize` and `page.emulateMedia({ colorScheme })` for phone
   width and light/dark.
5. Delete the scratch spec file after reporting results (or fold it into a kept test
   with `replace_all`-free edits), so manual checks don't pollute the committed test
   suite.

## When the lightweight browser tools are worth trying

Single-shot, non-looping actions (one navigate, one screenshot, one read) are the
right first attempt — they're usually fast when they work. But per above, treat an
"interrupted" result from any of these as inconclusive, not failed, and don't loop:

- `mcp__client__openBrowserPage` — open/reuse a page.
- `mcp__client__navigatePage` — go to a URL; verify via the page-list banner if it
  reports interrupted.
- `mcp__client__screenshotPage` — one visual snapshot (responsive layout,
  light/dark); fall back to the scratch-spec screenshot pattern if it hangs.
- `mcp__client__readPage` — one accessibility-tree snapshot (heading levels, landmark
  structure, current focused element).

Reach for the scratch-spec pattern above as soon as the check needs more than one
browser action in sequence (e.g., "press Tab N times and record what's focused each
time"), or as soon as a lightweight tool call hangs once.
