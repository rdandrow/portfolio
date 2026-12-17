---
title: RD Blog
summary: A full-stack blog platform on Laravel 12, Vue 3, and PostgreSQL, with mandatory two-factor login, role-based publishing, and mutation testing on its auth and authorization code.
date: 2025-11-11
updated: 2026-12-16
stats:
  - value: '1,100+'
    label: backend tests (Pest)
  - value: '2,000+'
    label: frontend tests (Vitest)
  - value: '5,000+'
    label: backend assertions
role: Designed, built, and tested
tags: [laravel, vue, postgresql, pest]
status: in-progress
links:
  repo: https://github.com/rdandrow/rd-blog
cover:
  src: ./rd-blog-cover.png
  alt: RD Blog home page with demo content, showing the heading Curiously Testing above two featured posts with photos
---

**Outcome:** I've built a working, multi-user blog platform. Readers search and filter posts;
members comment, like, and follow authors; admins write in a markdown editor and track
activity on a metrics dashboard. Every pull request runs the backend and frontend
suites, static analysis, and a dependency audit, and a test audit has made those tests
prove more than they did.

## Context

RD Blog is a full-stack application: Laravel 12 and PHP 8.4 on the server, Vue 3 with
TypeScript through Inertia on the client, and PostgreSQL 16 underneath. A service layer
and form requests keep controllers thin, and policies decide who can do what.

It's tested with Pest, Vitest, and Playwright, checked by PHPStan, and its tests are
audited with mutation testing (Pest's `--mutate`).

## What it does

- **For readers:** a public blog with full-text search, filters by tag and author,
  author profiles, and light and dark mode.
- **For members:** threaded comments, likes, and following authors.
- **For authors:** a markdown editor with live preview, image upload, scheduled
  publishing, and drafts that autosave.
- **For admins:** a metrics dashboard with 30-day trends, and user management by email
  invitation.
- **Security throughout:** mandatory two-factor login with recovery codes, three roles
  enforced by middleware and policies, verified email, and rate limits.

## Risk or problem

A platform with accounts, roles, and two-factor login has a lot that can quietly
break: who can see a draft, whether a page changes data it shouldn't, whether a two-factor bug can make someone's authenticator codes stop working and lock them out.

The tests made that harder to see. I wrote most of them in 2025, after the code and before I adopted the test-first workflow the other projects follow. A green suite proved less than it seemed, because a test written after the code pins what the code does, not what it should do. Most of the fixes since trace back to that.

## Approach

- **Layered tests:** Pest feature tests against a real PostgreSQL database, isolated
  unit tests, Vitest component tests for the Vue frontend, and Playwright page checks
  for console errors, failed requests, and screenshots in light and dark mode at
  desktop and phone width.
- **Keep or rebuild? (November 2026):** after my own mutations showed tests that couldn't fail, I had an independent agent audit the production code for stability. It found the structure sound and the problems in guardrails and process, so I kept the app and turned its findings into the roadmap's phases.
- **Guardrails first:** make CI able to fail before trusting anything it says.
- **Intent over behavior:** read each important test against what the product should
  do, and use mutation testing on policies, middleware, and auth code to find tests
  that pass even when the code is broken.
- **Every bug fixed test-first:** a failing test that shows the bug, then the fix.
- **Pin behavior before refactoring:** Phase 2 split the oversized Vue pages into
  components. After the first split, a mutation check found editor behaviors that no test
  covered, so each later split started by pinning what the page did, then split it with
  those tests holding.
- **CI on every pull request:** code style, lint, type checks, PHPStan, a dependency
  audit, the Pest and Vitest suites, and mutation testing of the classes the pull request
  changes (reported, not required).

Built with AI coding agents under the [Agent Skills Kit](/projects/agent-skills-kit)'s workflows: see
[how these projects are built](/projects#how-these-projects-are-built).

## What the testing caught

- **A two-factor lockout.** Visiting the 2FA setup page generated a new secret every
  time, even after setup, so the user's authenticator stopped working, and a cross-site
  image could trigger it. The page now only reads, setup happens through a POST, and
  the test below fails if any GET route writes to the database.
- **A test that protected a bug.** The post policy let every signed-in user create
  posts and view any draft, and its test asserted exactly that, scoring 100% under
  mutation testing. Mutation testing proves a test pins behavior, not that the behavior
  is right. The test was rewritten against what the product should do, and the policy
  now limits creating to admins, and drafts to their author and the master admin.
- **A lint gate that could never fail.** CI ran the formatters and linters in write
  mode and threw the result away, and about 110 PHP files had drifted. CI now runs them
  check-only, and type checks and static analysis are gated too.

A mutation audit of the policies, middleware, and auth controllers followed. Every
surviving change that altered behavior now has a test that catches it.

## Featured test

One Pest test sweeps the GET routes the app registers, once per kind of visitor, and
fails on any server error or any database write that isn't on a short allowlist. It
skips two by name: the signed email-verification link, which writes by design, and the
route that serves stored files. A
test per route can miss a new route; this one listens to every query instead. It
exists because the two-factor setup page once rotated a confirmed user's secret on a
GET. An excerpt
([full file](https://github.com/rdandrow/rd-blog/blob/e85a816d0facaf875505053b78816d6e809cd753/tests/Feature/System/GetRoutesDoNotWriteTest.php)):

```php
dataset('visitors', [
    'guest' => [fn () => null],
    'member who has not started 2FA setup' => [fn () => User::factory()->withoutTwoFactor()->create(['role' => 'member'])],
    // After POST /register/setup-two-factor: a pending secret, not yet confirmed.
    'member with 2FA setup pending' => [fn () => User::factory()->withTwoFactor()->create(['role' => 'member', 'two_factor_confirmed_at' => null])],
    'member' => [fn () => User::factory()->withTwoFactor()->create(['role' => 'member'])],
    'admin' => [fn () => User::factory()->admin()->withTwoFactor()->create()],
    'master admin' => [fn () => User::factory()->masterAdmin()->withTwoFactor()->create()],
]);

it('makes no unexpected database writes on any GET route', function (?User $visitor) {
    // ... the allowed writes, a fixture for every route parameter, $skipped, and $isWrite ...

    DB::listen(function (QueryExecuted $query) use (&$writes, &$current, $isWrite, $isAllowed) {
        if ($isWrite($query->sql) && ! $isAllowed($query->sql, $current['name'])) {
            $writes[] = "{$current['label']}: {$query->sql}";
        }
    });

    // ... request every GET route not in $skipped as this visitor, recording any 5xx ...

    expect($routes)->not->toBeEmpty()
        ->and($errors)->toBe([])
        ->and($writes)->toBe([]);
})->with('visitors');
```

The techniques: a dataset runs the whole sweep for each role, a failure names the route
and the SQL, `not->toBeEmpty()` keeps it from passing with no routes at all, and a
new route with a parameter it can't fill fails with a message instead of being skipped.

## What's next

- Phase 3: major upgrades (Laravel 13, Inertia 3, Pest 5, Vitest 5, Vite 8), one per pull
  request, with CI green after each.
- Phase 4: feature work again, starting with Playwright smoke tests for the auth flows.
- Then a first full version, hosted, with posts published on it.
