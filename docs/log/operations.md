# Operations log

## 2026-12-29: environments and secrets plan (draft, for Ameer to review)

Nothing here is set up yet. No accounts, deployments or code changes were made.

### The three setups

| | Local | Public demo | Real use (later) |
| --- | --- | --- | --- |
| For | Building and testing | The public link | Actual students and staff |
| App runs on | Ameer's Mac, `localhost:3000` | Vercel | To decide with UW |
| Database | Supabase in Docker | Its own hosted Supabase project | A separate database, never the demo's |
| Data | Fake, reset any time | Fake, reset on a schedule | Real, only after UW approves privacy and hosting |
| Email | Not sent before Stage 3 | Never sent to an address a visitor types | Real addresses, from a verified domain |

Vercel calls its live site "Production". For KeyTrack, that means the public demo, not real use.

Vercel also builds a private preview of each pushed branch. Proposed: previews share the demo database at first, since its data is fake. The catch is that a branch with new tables won't work in preview until those tables reach the demo database.

### Settings and secrets

A variable starting with `NEXT_PUBLIC_` is sent to every visitor's browser, so it must never hold a secret.

| Name | Secret? | What it does | Needed |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Where the database is | Stage 0 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Lets the app connect. Access rules decide what each person sees | Stage 0 |
| `NEXT_PUBLIC_SITE_URL` | No | The app's own address, for links in emails and logins | First deploy with logins |
| `SUPABASE_SECRET_KEY` | **Yes** | Skips all access rules. Only for server jobs such as resetting the demo | Only when a job needs it |
| `RESEND_API_KEY` | **Yes** | Sends email | Stage 3 |
| Database password, Supabase access token | **Yes** | Lets Ameer apply table changes to the hosted database. The app never uses them | First hosted database |

Use Supabase's newer `sb_publishable_` and `sb_secret_` keys. Its docs say the older `anon` and `service_role` keys are being deprecated in early 2027.

### Where they live

- **Local:** `.env.local`, which git already ignores.
- **Demo:** Vercel's environment variable settings, with secrets saved as type Secret. A change only takes effect after a new deploy.
- **Ameer's copy, and the database password:** a password manager.
- **In git:** `.env.example`, with names and no values. `.gitignore` currently ignores it too (`.env*`), so it needs the exception `!.env.example`.
- **Never in** docs, commits, screenshots or chat. If a secret leaks, replace it first, then clean up.

### Rules for the demo

- Access rules must be on for every table before the link is public, because the publishable key is visible to anyone.
- Public sign-up is off. Visitors use the demo logins.
- Visitors share those logins, so one could change a password and lock out the rest. Block this or have the reset repair it. Test before launch.
- Visitors can type anything, including real names. Show a "demo, don't enter real information" notice and reset the data regularly.

### Free plan limits (checked 2026-12-29)

| Service | Limit | Effect |
| --- | --- | --- |
| [Supabase](https://supabase.com/pricing) | Pauses after about a week of low activity; 2 active projects; no automatic backups; 1 day of logs | The demo link could stop working. A daily reset may keep it active, but this isn't guaranteed. Tables and fake data must be rebuildable from git |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 1 hour of runtime logs | Errors vanish quickly, so add error tracking before sharing the link widely |
| [Resend](https://resend.com/docs/knowledge-base/account-quotas-and-limits) | 100 emails a day, 3,000 a month. Without a verified domain, it [sends only to the account owner's address](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) | Enough for building Stage 3. A domain is needed to email anyone else |

Not checked: whether Vercel's terms allow the free plan for this project. Check before real use.

### Order of work

1. Ameer reviews this plan, and `setup` is merged and pushed when Ameer says so.
2. Ameer creates a Vercel account and connects the GitHub repo. We deploy the start page. No database or secrets needed.
3. Database session gets tables, access rules, fake data and logins working locally. `.env.example` is added then.
4. Ameer creates the hosted Supabase project. We apply the same tables and fake data, then add the settings to Vercel.
5. Stage 3: Resend. Stage 6: demo reset, error tracking, checks, then share the link.

### Open for Ameer

- Can previews share the demo database at first (recommended)?
- Buy a domain? Not needed before Stage 3.

## 2026-12-29: early deploy approved

- **Decided by Ameer:** deploy the start page early, before logins exist. Ameer makes each decision, and each step is explained before it happens.
- **Checked on `setup`:** lint, type check, 8 unit tests and the production build pass. A quick search found no secrets in the committed files. Browser tests were not rerun.
- **Found:** the GitHub repo is public. `main` there has only `CLAUDE.md`; the app and most docs are still only on Ameer's Mac.
- **Open for Ameer, in order:** repo public or private; merge `setup` into `main` and push; create the Vercel account and connect the repo.
- **Not done:** nothing merged, pushed or deployed.
- **Decided by Ameer:** the GitHub repo stays public. So everything pushed, including `docs/`, can be read by anyone; check for private details before each push.
- **Done, approved by Ameer:** merged `setup` into `main` (fast-forward, 3 commits, now at `56035e5`) and pushed `main` to GitHub. Newer docs edits, including this log, are still uncommitted.
- **Next:** Ameer creates the Vercel account and connects the repo. Nothing is deployed yet.
- **Live:** Ameer connected the repo to Vercel (Hobby) and deployed. Address: https://keytrack-eta.vercel.app, from `main` at `56035e5`. No environment variables are set.
- **Checked without logging in:** the page loads with the right text, `http` redirects to `https`, and unknown pages return 404. The per-deployment address asks for a Vercel login, as expected; share only the address above.
- **From now on:** a push to `main` updates the live site. Pushing any other branch builds a preview.
- **Next for Operations:** `.env.example`, and a hosted demo database, once the Database session has tables, access rules, fake data and logins working locally.
- **Decided by Ameer:** keep the free address `keytrack-eta.vercel.app` for now. Look at a domain again in Stage 3, when Resend needs one to email students.

## 2026-12-30: note for the online demo database

From the Database session. Nothing has been set up online.

- **Do not load `supabase/seed.sql` into an online database as it is.** It creates five demo logins, including an admin, and their shared password is in the file, which will be public once pushed.
- **Before the first hosted database:** plan with the Database session how the demo gets the same fake data with its own passwords, kept out of the repo. Avoid Supabase commands that load the seed file into the linked online project.
- **For Ameer to decide then:** which demo logins visitors get. Proposed: student, desk and key shop only, with the admin login kept private.

## 2027-01-01: online demo database started

- **Asked for by Ameer:** an online database with its own passwords and only fake data.
- **Created:** Supabase project `keytrack-demo` (`wphkijkoejbpnerbnexn`), free plan, US East, close to where Vercel runs the app. It is empty so far, and the live site is not connected to it.
- **Passwords:** each demo login gets its own random password. They are only in `.env.demo-logins.local` on Ameer's Mac, which git ignores. The online data file holds scrambled versions (hashes), and `supabase/seed.sql` is not loaded as it is.
- **Waiting on Ameer:** sign in the Supabase command line tool, so the exact migration files can be sent.
