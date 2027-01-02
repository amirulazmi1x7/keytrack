---
name: build-next
description: Build the remaining pages of an approved KeyTrack plan one at a time without supervision - test, self-check, commit each passing page on the feature branch, then move to the next. Use when Ameer says "build next", "keep going", "do the next page" or "loop through the plan".
---

# Build next

Work through the approved plan one page or part at a time, until the phase is done. `CLAUDE.md` wins where the two conflict.

## Before the first page

1. Read `docs/STATUS.md`, your own log in `docs/log/`, and the approved plan. No approved plan: stop and propose a short one.
2. Run `git status` and check the branch. Work on a feature branch, never `main`. If another session has unfinished changes, stop and tell Ameer.
3. Show the list of pages left.

## For each page

1. **Look.** Read the Figma screens, their wording, and the database functions and access rules the page uses. The database decides what is allowed; the page must match it.
2. **Test first.** Write unit tests for the rules and browser tests for the main path. See them fail for the right reason.
3. **Build** the smallest version that does the job. Reuse what is in `src/components/` and `src/lib/`. No buttons that lead nowhere.
4. **Try situations**, and turn the ones that matter into tests:
   - double click, keyboard only, Enter, Escape
   - Back, Forward, reload, changing your mind halfway
   - long text, accents, symbols, empty lists, missing records
   - lost connection, then trying again without saving twice
   - a coworker changing the same thing first
   - a login that ended, and a role or desk that may not see the page
5. **Look at it.** Take screenshots at 1280 x 832 and 420 wide, and compare them with Figma.
6. **Check everything:** run `.claude/skills/build-next/check.sh`. Port 3000 must be free. It must end with `ALL PASSED`. Then follow `/verify`.
7. **Log it** in your own log: built, decisions and why, checked, not built.
8. **Commit** only this page's files on the feature branch.
9. **Say it plainly:** a few sentences on what works now and who would notice. Then start the next page.

## Rules for tests

- Never skip, delete or loosen a test to make it pass. Find the cause.
- Browser tests that save something use `withRoom` from `e2e/database.ts`, which puts the room back. Use only the local database and its fake data.
- Never print the demo password, or put passwords, keys or core codes in code, docs or commits.

## Stop and ask Ameer first

- Push, merge, open a pull request, deploy, or touch the live site or an online database
- A new or changed migration, or anything that deletes data
- A new package or outside service
- A Housing rule, fee or wording that is not confirmed and changes what the page does
- Work outside the approved plan
- The same check still failing after three real attempts

Small choices with an obvious answer: pick one, and write it in the log.

## When the phase is done

1. Run `check.sh` and `npx supabase test db`. Check that the site still builds and opens without database settings.
2. Message the Documents session with the commits, decisions and what is not built.
3. Start the app, and tell Ameer what to try, what is not built, and what needs a decision.
