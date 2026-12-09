---
title: Auditing a Blog Platform's Test Suite
summary: An audit of a Laravel and Vue blog platform found a 2FA lockout bug, a lint gate that could never fail, and a test that protected a bug, then began fixing them test-first.
date: 2025-11-11
role: Creator
tags: [laravel, pest, mutation-testing, security-testing]
status: in-progress
featured: false
links:
  repo: https://github.com/rdandrow/rd-blog
# TODO(user): drafted from the repo's README, roadmap, and CI runs only; edit the voice to sound like you.
---

**Outcome:** a blog platform with a large, green test suite turned out to be guarding
less than it looked. An audit found real bugs the suite missed, including a 2FA bug
that could lock users out. The first fixes landed test-first, along with a test that
checks every GET route, for every role, never writes to the database.

## Context

rd-blog is a full-stack blog platform: Laravel 12, Inertia, Vue 3 with TypeScript, and
PostgreSQL 16. It has login with two-factor authentication, invitations, three roles,
a markdown editor, comments, likes, follows, and an admin dashboard.

Its latest green CI run passed 1,013 backend tests (Pest, 3,990 assertions) and 1,798
frontend tests (Vitest).

## Risk or problem

The tests were written after the code, so a passing suite proved less than it seemed.
A test written that way pins what the code does, not what it should do. A codebase
audit in November 2026 asked a different question: would these tests catch a real
regression? The decision was to keep the app and clean it up, not rebuild it.

## Approach

- **Guardrails first.** Make CI able to fail before trusting anything it says.
- **Intent over behavior.** Read each important test against what the product should
  do, not what the code happens to do.
- **Mutation testing** on policies, middleware, and auth controllers, to find tests
  that still pass when the code under them is broken.
- **Fix every bug test-first:** a failing test that shows the bug, then the fix.

## Tools

Pest and PHPUnit, mutation testing (Infection, and Pest's `--mutate`), Vitest,
Playwright page checks (console errors, failed requests, and screenshots in light and
dark mode at desktop and phone width), and GitHub Actions with a Postgres 16 service.

## Findings and results

- **The lint gate could never fail.** CI ran the formatters and linters in write mode
  and threw the result away. About 110 PHP files had drifted. CI now runs them
  check-only.
- **No type-checking in CI.** `vue-tsc` had five errors. Fixed, and now gated.
- **A 2FA lockout bug.** Visiting the 2FA setup page generated a new secret and
  recovery codes every time, even after setup was confirmed. The user's authenticator
  then stopped working. Because it was a GET request, a cross-site image could trigger
  it. Now the page only reads, and setup happens through a POST.
- **A new safety net:** one test requests every GET route as a guest, a member before
  and during 2FA setup, a member, an admin, and a master admin. It fails on any server
  error, and on any database write outside a short allowlist, naming the route and the
  SQL.
- **A test that protected a bug.** The blog post policy let every signed-in user create
  posts, and its test asserted exactly that. It scored 100% under mutation testing:
  mutation testing proves a test pins behavior, not that the behavior is right.

## What's next

- Finish Phase 1: rewrite the tests that assert the wrong behavior, then fix the
  remaining bugs (post authorization, shared rate-limit counters, pagination).
- Prune code that's over-engineered for a blog, and split the largest Vue files.
