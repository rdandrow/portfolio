---
name: playwright-e2e
description: Conventions for writing or changing Playwright e2e tests in this repo (tests/e2e) — page object model, fixtures, locator priority, web-first assertions, no hard waits, test data, lint rules. Use before adding or editing any spec, page object, or fixture, and when adding a page to the site (it needs a page object).
---

Follows Playwright's official guidance (playwright.dev/docs/best-practices, /pom,
/test-fixtures), enforced by ESLint (`npm run lint`). Playwright version: see
`npx playwright --version`; check the docs for anything not covered here rather than
relying on remembered APIs.

## Layout

```text
tests/e2e/
├── fixtures.ts            # `test` (with page-object fixtures) + `expect`. Specs import ONLY these.
├── data/routes.ts         # routes, titles, case study facts, derived from src/ (never hardcode copy)
├── pages/                 # page objects: locators + actions + read-only queries, NO assertions
│   ├── SitePage.ts        # shared layout: header, footer, seo, main, heading, skipLink
│   ├── components/        # SiteHeader, SiteFooter, SeoHead (reused via composition)
│   ├── HomePage.ts …      # one class per page, `extends SitePage`
│   └── index.ts           # barrel export
├── support/
│   ├── SiteFiles.ts       # non-HTML output (sitemap, robots, images) + checkExternal, via `request`
│   ├── AccessibilityScanner.ts  # `accessibility` fixture: axe scan → blocking / advisory lines
│   ├── crawl.ts           # crawlSite(): link/fragment/asset crawl used by links.spec
│   └── links.ts, color.ts, focus.ts  # pure helpers, unit-tested in tests/unit/
└── *.spec.ts              # one file per concern: pages (smoke), seo, structure,
                           # a11y (axe), keyboard, links

Tags: `@a11y` (a11y, keyboard), `@keyboard`, `@links`, `@external`. `@external` is
excluded unless `LINKS_EXTERNAL=1` (see `playwright.config.ts`). Tag new specs with
`test.describe('…', { tag: '@a11y' }, () => …)` so the npm scripts pick them up.
```

## Writing a spec

```ts
import { caseStudies } from './data/routes';
import { expect, test } from './fixtures';

test('opens a case study from its card', async ({ projectsPage, caseStudyPage, page }) => {
  const [study] = caseStudies;
  await projectsPage.open();

  await projectsPage.openProject(study.title);

  await expect(page).toHaveURL(study.route);
  await expect(caseStudyPage.heading).toHaveText(study.title);
});
```

- **Import `test`/`expect` from `./fixtures`**, never from `@playwright/test` (lint
  error). Ask for page objects as fixtures; don't `new` them in specs.
- **No locators in specs.** Any `.locator(...)` / `.getBy*(...)` call in a `*.spec.ts`
  is a lint error, on any receiver (`page`, `sitePage.main`, ...). If a spec needs an
  element, add a `readonly` locator or a method to the page object. The same goes for
  `evaluate*` / `$eval` and `keyboard` / `mouse` (lint errors in specs; use page-object
  methods like `pressTab()` or `tabThroughPage()`). Using `page` for `toHaveURL`,
  `toHaveTitle`, and `page.title()` is fine.
- **Arrange / act / assert**, separated by blank lines. Test titles describe
  user-visible behavior ("opens a case study from its card"), not implementation.
- **Isolated tests.** Each test navigates itself; never depend on another test's state
  or order. Shared setup goes in a fixture or `test.beforeEach`.
- **Data from `data/routes.ts`.** It derives routes, titles, dates, featured flags, and
  cover alt text from `src/lib/site.ts` and `src/content/projects/` (frontmatter parsed
  with the `yaml` package, never regexes; canonical URLs via the site's own
  `canonicalUrl`). Loop over it to generate
  one test per route (`for (const route of pageRoutes) test(...)`), so new pages and
  case studies are covered automatically. Extend it rather than hardcoding strings.
- **Assertions live in specs**, not page objects (team convention; the docs allow
  either). Importing `expect` in `pages/` or `support/` is a lint error.

## Locators (in page objects)

Priority, following Playwright's "user-facing attributes and explicit contracts":

1. `getByRole(role, { name })`: landmarks, headings (`{ level: 1 }`), links, buttons,
   regions (a `<section aria-labelledby>` is a `region`), `article`, `img`.
2. `getByLabel` / `getByPlaceholder` / `getByText` / `getByAltText` / `getByTitle`.
3. `getByTestId`, only if nothing user-facing is stable. Add `data-testid` in the
   component.
4. CSS, **only** where there's no accessible equivalent: `<head>` tags (`SeoHead`),
   `html[lang]`, and `img` when decorative images (`alt=""`, no role) must be included.
   Comment why. Never XPath; never Tailwind classes.

Scope locators by chaining (`this.main.getByRole(...)`,
`this.featuredSection.getByRole('article')`) and narrow by accessible name or
`.filter({ hasText })` instead of `.first()` / `.nth()`. A locator that could match
future content (e.g. any `img` in a case study body) must be pinned by name:
`caseStudyPage.cover(alt)`, not `article.getByRole('img')`. Assert lists with
`toHaveText([...])` to check both membership and order. Use `exact: true` on names that are substrings of others ("Home"
vs "Back to home").

## Page objects

```ts
export class AboutPage extends SitePage {
  static readonly path = '/about';
  readonly resumeLink: Locator;

  constructor(page: Page) {
    super(page);
    this.resumeLink = this.main.getByRole('link', { name: 'Download résumé (PDF)' });
  }

  async open(): Promise<Response | null> {
    return this.goto(AboutPage.path);
  }
}
```

- `readonly` locator fields built in the constructor; parameterized locators as
  methods (`heroLink(label)`, `projectLink(title)`).
- Actions are `async` and named for user intent (`openProject`, `navigateTo`), not
  mechanics (`clickSecondLink`).
- `open()` returns the navigation `Response` so specs can assert status codes.
- Shared layout goes on `SitePage` or a component in `pages/components/`, not copied
  into each page.
- Adding a site page means adding a page object, exporting it from `pages/index.ts`,
  adding a fixture in `fixtures.ts`, and adding the route and title in `data/routes.ts`.

## Assertions and waiting

- **Web-first assertions only** on page state: `await expect(locator).toBeVisible()`,
  `.toHaveText()`, `.toHaveAttribute()`, `.toHaveCount()`, `.toHaveCSS()`,
  `expect(page).toHaveURL()`. They auto-retry. Never `expect(await x.isVisible())`,
  `expect(await x.count())`, or `expect(await x.getAttribute())` (lint error).
- **No hard waits.** `page.waitForTimeout`, `waitForSelector`, `waitForNavigation`,
  `networkidle`, and hand-rolled sleeps (`setTimeout` / `setInterval` anywhere in
  `tests/e2e`) are lint errors. Actions auto-wait for actionability, and web-first
  assertions wait for state. For a value that isn't a locator, use
  `await expect.poll(() => fn()).toBe(x)` or `await expect(async () => {...}).toPass()`.
  Measurements (`boundingBox()`, computed styles via a page-object query) go through
  `expect.poll` and compare numerically, never against one string serialization.
- **Always `await`** Playwright calls (lint: `no-floating-promises`,
  `missing-playwright-await`).
- Plain `expect(value)` is fine for non-DOM values: HTTP responses (`response.status()`),
  data from `SiteFiles`, `page.title()` collected across pages.
- `locator.all()` / `evaluateAll()` don't wait. Use them only after navigation on these
  static pages, and comment that.
- Use `expect.soft` when one test checks many independent facts and you want them all
  reported. Add a custom message (`expect(x, 'heading levels').…`) when the default
  failure would be unclear.

## Running

Keep pure logic (classification, math, problem detection) in `support/*.ts` helpers with
Vitest tests, so specs only collect data from page objects and assert on the result.
That also avoids conditionals inside test bodies.

```sh
npm run test:e2e                                   # build + preview on :4322 + all specs
npx playwright test tests/e2e/seo.spec.ts          # one file
npx playwright test -g "sitemap"                   # by title
npm run test:a11y                                  # @a11y only (axe, keyboard, structure)
npm run test:links                                 # internal link crawl only
npm run test:links:external                        # external links (non-blocking, scheduled)
npm run lint                                       # conventions above
```

Before committing: `npm run lint`, `npm run check`, `npm run test:unit`,
`npm run test:e2e`. For failures or flakiness, load the `playwright-debug` skill.
