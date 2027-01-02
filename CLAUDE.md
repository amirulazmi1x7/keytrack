# KeyTrack

KeyTrack is a web app that tracks dorm key replacements at UW-Madison Housing, from the moment a student reports a lost key to the moment they pick up the new one. It connects three groups that currently can't see each other's progress: students, front desk workers, and the Housing key shop.

Goal: a fully working app (frontend, backend, database) deployed to production with a public link. Started as a CS 570 (HCI) class project; the key shop supervisor and staff support it.

## The problem (from contextual inquiry)

- Once a request leaves the front desk, nobody can see its progress. The desk only gets two emails from the key shop's work order system (TMA): when a ticket is scheduled and when it is closed. The student gets nothing but spare key reminders.
- Students and new desk workers learn the process by going through it (they don't know locks get changed, what it costs, or how long it takes).
- The key shop enters the same core change into four systems by hand (Keystone, StarRez, a tracking spreadsheet, Lenel) for 35 to 40 open requests at a time, with no wait time or priority shown.
- When a student finds their key after work has started, the key shop undoes every system by hand.

## Users and roles

| Role | Device | Main job in KeyTrack |
| --- | --- | --- |
| Student | Web (desktop and phone) | Report a key issue, track status, report a found key, read policy/FAQ |
| Front desk | Desktop | Create requests (Wiscard lookup), issue and check in spare keys, answer status questions, hand out new keys |
| Key shop | Desktop + phone (field view) | Work the queue, schedule, record core changes, tick off each system, install, close out, roll back |
| Admin | Desktop | Manage halls, rooms, users |

Each role only sees what it needs. Students see only their own requests. Desk workers see every hall their desk serves (some desks serve several halls).

## Request lifecycle

```
submitted -> received -> scheduled -> records_updated -> installed -> ready_for_pickup -> picked_up
                    \-> key_found (cancel and roll back, only before installed)
broken key: submitted -> received -> ready_for_pickup -> picked_up (no lock change)
emergency = a flag on the request, not a status
```

The desk and the key shop can remove the emergency flag when it no longer applies. Each removal is saved in the history.

**The physical lock change is the cancel deadline.** If the key is found or the spare returned before `installed`, the request is cancelled at no charge and the key shop undoes its records. After that it cannot be cancelled.

Student-facing labels: Reported, Scheduled, Lock changed, Ready for pickup, Picked up.
Every status change is written to an event log (who, what, when) and triggers notifications.

## Core flows (build in this order)

1. Desk creates a request for a student (optionally issues a spare key, optionally flags emergency).
2. Key shop sees it in the queue (sorted by days waiting, emergencies on top), schedules it, records the core change, ticks off each system, installs, closes out.
3. Student sees every step on their tracker and gets an email at each step.
4. Desk hands out the new keys (one per resident after a lock change) and checks the spare back in; request closes.
5. Then: alerts, key found and roll back, spare keys page, completed page with stats, mobile field view, messages.

## Stack (confirmed 2026-12-26)

- Next.js (App Router) + TypeScript + Tailwind
- Supabase: Postgres, Auth, Row Level Security, Realtime
- Email: Resend, added in Stage 3 (decided)
- Hosting: Vercel (app) + Supabase (database)
- Live site: https://keytrack-eta.vercel.app. **Pushing to `main` publishes it**, so push there only when Ameer asks. The GitHub repo is public.
- Tests: Vitest for logic, Playwright for the core loop
- Versions: Node 22 (`.nvmrc`), TypeScript 6.0 until the Next.js lint tools support 7
- Next.js 16 differs from older versions: read `AGENTS.md` before writing Next.js code

### Commands

Run `nvm use` first.

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the app at http://localhost:3000 |
| `npm run lint` | Check code style and common mistakes |
| `npm run typecheck` | Check types |
| `npm test` | Unit tests (Vitest), files named `*.test.ts` next to the code |
| `npx supabase start` / `npx supabase stop` | Start or stop the local database (needs Docker). Stop it on public Wi-Fi |
| `npx supabase test db` | Database tests |
| `npm run build` then `npm run test:e2e` | Browser tests (Playwright) in `e2e/`, run against the production build |

Colors are named in `src/app/globals.css`: use classes like `bg-brand`, `bg-page`, `border-line` and `text-ink-soft`, not raw hex values.

## Data model (Stage 1 approved 2026-12-29)

Full columns, access rules and reasons are in `docs/log/database.md`. For tables already built, `supabase/migrations/` is the source of truth. Later changes go in new migration files.

- **Places:** `desks`, `halls` (each belongs to a desk), `rooms`
- **People:** `profiles` (one per login, with a role), `staff_desks` (desks a worker may cover), `students` (residents, with or without a login)
- **Requests:** `requests` (one open lost key request per room until the lock is changed), `request_events` (added to only, never edited), `request_notes` (staff only)
- **Keys:** `room_key_sets` (each key code a room has had; staff only), `keys` (residents' own keys and the spares, belonging to a key set; each spare is paired with one resident's key, and only that resident can borrow it), `spare_key_loans` (a lockout loan may have no request)
- **Rules that may change:** `settings` (loan hours, free loans, fees)
- **Later:** `record_updates` (Stage 2: keystone, starrez, tracking_sheet, lenel), `key_handouts` (Stage 2: who picked up a new key and returned the old one), `messages` (Stage 5)

Status changes go through one database function that checks the move and writes the event.

## Decisions and constraints

- **Integrations are Phase 2.** Phase 1 is standalone: key shop staff update Keystone, StarRez, the spreadsheet and Lenel themselves and tick each off in KeyTrack. Later: read-only StarRez/TMA, then writes, Lenel last (needs UW IT, licenses, security review).
- **A lock change replaces every key to the room.** Every resident gets a new key, and old spares are retired. The request reaches `picked_up` only when all of them have theirs. Roommates may see that their lock is changing, but not who lost the key.
- **The code stamped on the key is stored**, visible to desk and key shop, never to students.
- **Lock core and fob codes are never stored.** KeyTrack keeps only the packet number; the key shop has the codes in its own systems (decided 2027-01-01).
- Never put real key, core or fob codes in the repo or the demo.
- **Public deployment uses fake data only.** The public link runs a demo with seeded sample data and demo logins per role. Real student data needs UW approval (privacy, hosting) and a separate production setup.
- Fees are placeholders ("$XX") until Housing confirms amounts.
- No real Wiscard scanning in Phase 1: search or type the student ID.

## Design

Figma file (staff screens + student app): https://www.figma.com/design/nyfqxnBbYmQbOHuXSvWJxF/CS570--P1-S4--Copy-
Never edit the original graded file (key q2GaYplDC48UlnkhndSEOa).

- Key shop page: KS-01 Home/Queue `2002:825`, KS-02 Request detail `2004:978`, KS-03 Records updated `2004:1210`, KS-04 Close out `2004:1489`, KS-05 Alerts `2006:939`, KS-06 Roll back `2006:1069`, KS-07 Completed `2006:1273`, KS-08 to KS-10 Field (mobile) `2007:1051`, `2007:1145`, `2007:1228`
- Front desk page: FD-01 Home `2008:797`, FD-02 New request `2008:987`, FD-03 Request sent `2008:1131`, FD-04 Request detail `2009:796`, FD-05 Hand out key `2009:951`, FD-06 Spare keys `2009:1152`, FD-07 Policy `2009:1289`
- Student App page: landing, report a key issue, review, confirmation, I found my key, my requests, notifications, policy, FAQ

Style: Inter; brand red #b21e2a; page #f5f5f5; text #1a1a1a / #374151 / #6b7280 / #9ca3af; border #e5e7eb; red sidebar with icon nav; large cards use a frosted glass surface (recreate with CSS backdrop blur + translucent white). Colors live in the Figma variable collection "KeyTrack".

## How we work

- Ameer wants to build this together step by step and understand each piece, not have the whole app generated at once.
- Plan before coding; small commits; one feature per branch.
- Keep README and this file updated as decisions change.

### After every commit: explain it plainly

Ameer is short on time. In the same turn as the commit, say in a few plain sentences what changed and what it means for the app (what works now, who would notice). No quiz or understanding questions.

Still ask Ameer to make the real decisions, as always: keep each one short, with a recommendation, so a yes or no is enough.

## Project skills

Installed in `.claude/skills/` (source and license in `THIRD_PARTY_LICENSE` there). Where a skill conflicts with this file, this file wins.

- `/plan-phase N`: plan one numbered core flow before coding. Use this file (core flows, data model, decisions, design) in place of the `implementation_plan.md`, `requirements.md`, `design.md` and `technology_decisions.md` it asks for.
- `/execute-phase N`: build an approved plan, tests first. Pause after each task to explain it to Ameer. Do the Layer 4 review in the same session unless Ameer asks for a subagent.
- `/diagnose`: find the root cause of a bug before fixing it.
- `/verify`: run the proof before saying something works.
- `/build-next`: work through an approved plan page by page without supervision. Ameer gave a standing yes (2027-01-01) to commit each page that passes every check, on a feature branch. Pushing, merging and deploying still need asking.
- `/commit-phase` is mentioned by these skills but is not installed on purpose: it merges and pushes to main. Commit, push or merge only when Ameer asks, then explain the change plainly (see "How we work"). One standing exception: `/build-next` may commit.

## Sessions and documentation

Work is split into sessions, one per direction. Each stays on its own topic and points Ameer to the right session for anything else.

| Session | Covers | Log file |
| --- | --- | --- |
| Planning | Scope, order of work, phase plans, open decisions | `docs/log/planning.md` |
| Documents | Everything else in `docs/`, and README | none |
| Product design | Figma, flows, wording, accessibility | `docs/log/product-design.md` |
| Frontend | Pages, components, styling | `docs/log/frontend.md` |
| Database | Tables, access rules, seed data, logins, server logic | `docs/log/database.md` |
| Browser testing | Trying the app in a browser, Playwright, bug reports | `docs/log/browser-testing.md` |
| Operations | Deployment, environments, secrets, email, monitoring | `docs/log/operations.md` |
| Marketing | Demo story, landing copy, portfolio and stakeholder material | `docs/log/marketing.md` |

- **Start of work:** read `docs/STATUS.md` and your own log.
- **End of meaningful work:** append a dated entry to your own log: what changed, decisions and why, open questions, what is next. Then message the Documents session (find it by title) so it can update the shared docs. If you can't, tell Ameer.
- **One writer per file:** only Documents edits `docs/STATUS.md`, `docs/DECISIONS.md`, `docs/CHANGELOG.md` and `docs/notes/`. Other sessions write only their own log.
- **One coding session at a time:** all sessions share this folder and its current git branch. Before changing code or switching branch, check `git status` and the branch; if another session's work is unfinished, stop and tell Ameer.
- Never put real student data, passwords, keys or core codes in the docs.
