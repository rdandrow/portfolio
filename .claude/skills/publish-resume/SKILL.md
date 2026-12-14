---
name: publish-resume
description: Build the public version of the owner's résumé and replace public/resume.pdf, the file the Home and About pages link to. Use when the owner asks to publish, update, or replace the résumé on the site, when the résumé has changed and the site's copy is behind, or when working the "web résumé" launch item. Covers what must be removed first, how to check it is gone, and the pull request.
---

`public/resume.pdf` is the only PDF this repo may track (CI's "No private documents
tracked" step fails on any other), and it is public the moment it merges. The résumé
it is built from is private and lives outside the repo. This skill is how one becomes
the other without anything private coming along.

The private side has its own procedure: the owner's `resume-edit` skill and the
master file it reads (`~/Documents/resume/resume-master.md`). Wording changes happen
there, never here. If the résumé itself needs editing, stop and use that skill.

**This file is tracked, and the repo is meant to go public.** It names no private
detail and gives no example of one. What to remove, and what to scan for, is listed
in the master file's section on public versions. Keep it that way when editing this
skill, the PR body, and commit messages.

Every command below takes an absolute path. Shell variables do not carry from one
command to the next, so write the session's scratchpad path into each command in
place of `<scratch>`.

## 1. Confirm before building

Ask the owner, each time:

- **Which version?** The accepted general résumé is `resume-general.html`. The folder
  can hold tailored variants too, and one of those must not go public by accident.
  If there is more than one résumé HTML, name the one you mean and ask.
- **Is it final?** A public file is harder to take back than a draft. Check the
  master file's open items against the résumé and raise any that apply.
- **Each item the master file marks as optional for a public version.** It gives a
  default for each. Read them out and let the owner decide.
- **Anything else to hold back** for this audience.

## 2. Branch and baseline

Follow `kit-dev:work-step` steps 2 and 3: a green baseline, then a branch cut from an
up-to-date base, `git switch -c chore/public-resume --no-track origin/main`. Starting
from whatever branch is checked out would carry its commits into this PR.

## 3. Build the public copy in the scratchpad

Never copy the private source into the repo, not even briefly: work in the
scratchpad, and only the finished PDF crosses over.

1. Copy the chosen source HTML from `~/Documents/resume/` to
   `<scratch>/resume-public.html`.
2. In the copy, remove everything the master file's public-version rules say to
   remove, plus what the owner held back in step 1.
3. Leave the email address and the GitHub, LinkedIn, and site links: the site already
   shows them.

## 4. Check what is in it

The scan reads what a visitor would read, not the HTML source: a phrase split by a
tag, an entity, or a line break is invisible to a search of the source.

```sh
node ~/Documents/resume/tools/text.cjs ~/Documents/resume/<source>.html > <scratch>/private.txt
node ~/Documents/resume/tools/text.cjs <scratch>/resume-public.html   > <scratch>/public.txt
```

Each file holds the rendered text with whitespace collapsed, then a `LINKS` list.

1. **Prove each pattern first.** Write one pattern per row of the master file's scan
   list. Run each against `private.txt` with `grep -c -i -E`. A pattern for something
   the private version contains must count at least one. One that counts zero there
   is either mistyped or not on this résumé: work out which before trusting it.
2. **Then scan the public text.** Run the same patterns against `public.txt`. Every
   one must count zero. A "No such file" error is not a pass.
3. **Compare the links.** Every address under `LINKS` in `public.txt` must be one the
   site itself uses: the values in `src/lib/site.ts`, plus the project links the
   résumé lists. Nothing tests links inside a PDF (the crawl skips non-HTML files),
   and some of these sites refuse automated requests, so a wrong address here passes
   every gate.
4. **Read the whole public text once as a stranger would.** A scan finds only what it
   was told to look for. Use the master file's public-version rules as the checklist.

If something is still there: fix it through `resume-edit` when it should be on no
version, or in the copy when it is only wrong for the public one. Then repeat this
step.

## 5. Render and replace

```sh
node ~/Documents/resume/tools/render.cjs <scratch>/resume-public.html <scratch>/resume-public.pdf
python3 -I ~/Documents/resume/tools/pages.py <scratch>/resume-public.pdf
```

It must be three pages or fewer (two until 2026-12-13, when the owner moved the résumé to
three), and its page breaks should match the private version's: the master file's layout
notes say where they fall. Removing a line can pull the layout up; if it splits a job across
pages or leaves an odd gap, say so instead of padding it. Open the PDF and look at every page.
Then:

```sh
cp <scratch>/resume-public.pdf public/resume.pdf
git status --short    # exactly one line: M public/resume.pdf
```

Nothing else from the scratchpad is ever added.

## 6. Tests and the mentions elsewhere

- `tests/e2e/pages.spec.ts` checks that `/resume.pdf` is served as a PDF and that the
  Home and About links point to it. Those keep passing, and no test reads the PDF's
  text: this skill's scan is the only check on what it says.
- The first real résumé replaced a placeholder on 2026-12-12, and the docs were
  updated then. On a later run, still search for anything the change makes untrue:
  `git grep -n -i -e resume -e résumé` over the whole repo, and fix or confirm every
  hit, among them the `portfolio-conventions` skill, the README, and `docs/TESTING.md`.
- Two lists are outside the repo's tracked files: the launch checklist in the
  gitignored handoff (main checkout only), and the owner's auto-memory entry for
  launch items, which reminds them at the start of each session. Keep both in step
  with what is published.
- Run the profile's baseline. Lighthouse does not audit the PDF.

## 7. Pull request and after

Follow `kit-dev:work-step` from its review step on: `/code-review`, then push and open
the pull request only with the owner's OK. In the PR body:

- say that the public version was built and scanned by this skill, and how many
  patterns were proved and came back clean, without quoting any pattern or any
  removed text
- leave an unticked item for the owner: open the PDF and click each link in it

After the merge deploys, download the live file once and confirm it is the new one:
compare its size with the file you built.

## When things change later

- **The résumé changes.** The site's copy does not follow the private one. Run this
  skill again from step 1.
- **A link, the name, or the site URL changes in `src/lib/site.ts`** (the custom
  domain will do this). The PDF carries the same addresses, so it is stale: update
  the private source through `resume-edit`, then run this skill again.
