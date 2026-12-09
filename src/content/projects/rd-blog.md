---
title: RD Blog
summary: A full-stack blog platform with mandatory two-factor login, role-based publishing, and social features, built on Laravel 12, Vue 3, and PostgreSQL and checked by more than 2,800 automated tests.
date: 2025-11-11
role: Creator
tags: [laravel, vue, postgresql, pest]
status: in-progress
links:
  repo: https://github.com/rdandrow/rd-blog
# TODO(user): drafted from the repo's README, docs, roadmap, and CI runs only; edit the voice to sound like you.
---

**Outcome:** a working, multi-user blog platform. Readers search and filter posts;
members comment, like, and follow authors; admins write in a markdown editor and track
activity on a metrics dashboard. More than 2,800 automated tests run on every pull
request, and a recent audit is making them prove more.

## Context

RD Blog is a full-stack application: Laravel 12 and PHP 8.4 on the server, Vue 3 with
TypeScript through Inertia on the client, and PostgreSQL 16 underneath.

- **Accounts and security:** login with mandatory two-factor authentication, an
  invitation system, three roles (master admin, admin, member), and rate limits on
  sensitive endpoints.
- **Writing:** a markdown editor with live preview, toolbar shortcuts, drag-and-drop
  image upload, autosaved drafts, featured images, and tags.
- **Reading and community:** full-text search, tag and author filters, threaded
  comments, likes, follows, and author profiles, in light and dark mode.
- **Under the surface:** a service layer and form requests keep controllers thin, and
  policies handle authorization. Dashboard metrics are cached and rewarmed on a
  schedule, so the dashboard doesn't aggregate on every request.

## Risk or problem

A platform with accounts, roles, and two-factor login has a lot that can quietly
break: who can see a draft, whether a page changes data it shouldn't, whether a login
step can lock someone out. And most of the tests were written after the code, so a
green suite proved less than it seemed: a test written that way pins what the code
does, not what it should do.

## Approach

- **Layered tests:** Pest feature tests against a real PostgreSQL database, isolated
  unit tests, Vitest component tests for the Vue frontend, and Playwright page checks
  for console errors, failed requests, and screenshots in light and dark mode at
  desktop and phone width.
- **A codebase audit (November 2026)** asked whether the tests would catch a real
  regression. The decision: keep the app and clean it up, not rebuild it.
- **Guardrails first:** make CI able to fail before trusting anything it says.
- **Intent over behavior:** read each important test against what the product should
  do, and use mutation testing on policies, middleware, and auth code to find tests
  that pass even when the code is broken.
- **Every bug fixed test-first:** a failing test that shows the bug, then the fix.

## Tools

Laravel, Vue, PostgreSQL, Pest and PHPUnit, mutation testing (Infection, and Pest's
`--mutate`), Vitest, Playwright, and GitHub Actions with a PostgreSQL 16 service.

## Findings and results

The latest green CI run passed 1,013 backend tests (3,990 assertions) and 1,798
frontend tests. The audit's findings, and what's fixed so far:

- **The lint gate could never fail.** CI ran the formatters and linters in write mode
  and threw the result away; about 110 PHP files had drifted. Fixed: CI runs them
  check-only.
- **No type-checking in CI.** `vue-tsc` had five errors. Fixed, and now gated.
- **A two-factor lockout bug.** Visiting the 2FA setup page generated a new secret
  every time, even after setup, so the user's authenticator stopped working, and a
  cross-site image could trigger it. Fixed: the page only reads, and setup happens
  through a POST.
- **A new safety net:** one test requests every GET route as six kinds of user, from a
  guest to a master admin, and fails on any server error or any unexpected database
  write, naming the route and the SQL.
- **A test that protected a bug.** The post policy let every signed-in user create
  posts, and its test asserted exactly that, scoring 100% under mutation testing.
  Mutation testing proves a test pins behavior, not that the behavior is right. Still
  open: the test gets rewritten first, then the fix.

## What's next

- Finish making the tests trustworthy, then fix the remaining audit bugs: post
  authorization, shared rate-limit counters, and pagination.
- Prune code that's over-engineered for a blog and split the largest Vue files.
- Then new features.
