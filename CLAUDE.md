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

Each role only sees what it needs. Students see only their own requests. Desk workers see their own hall.

## Request lifecycle

```
submitted -> received -> scheduled -> records_updated -> installed -> ready_for_pickup -> picked_up
                    \-> key_found (cancel or roll back from any state before picked_up)
emergency = a flag on the request, not a status
```

Student-facing labels: Reported, Scheduled, Lock changed, Ready for pickup, Picked up.
Every status change is written to an event log (who, what, when) and triggers notifications.

## Core flows (build in this order)

1. Desk creates a request for a student (optionally issues a spare key, optionally flags emergency).
2. Key shop sees it in the queue (sorted by days waiting, emergencies on top), schedules it, records the core change, ticks off each system, installs, closes out.
3. Student sees every step on their tracker and gets an email at each step.
4. Desk hands out the new key and checks the spare back in; request closes.
5. Then: alerts, key found and roll back, spare keys page, completed page with stats, mobile field view, messages.

## Stack (confirmed 2026-12-26)

- Next.js (App Router) + TypeScript + Tailwind
- Supabase: Postgres, Auth, Row Level Security, Realtime
- Email: Resend, added in Stage 3 (decided)
- Hosting: Vercel (app) + Supabase (database)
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
| `npm run build` then `npm run test:e2e` | Browser tests (Playwright) in `e2e/`, run against the production build |

Colors are named in `src/app/globals.css`: use classes like `bg-brand`, `bg-page`, `border-line` and `text-ink-soft`, not raw hex values.

## Data model (starting sketch)

- `profiles` (id, name, role, hall_id)
- `halls`, `rooms` (hall_id, number, has_mailbox_core)
- `requests` (id, code like KR-1033, room_id, student_id, created_by, issue_type, emergency, status, notes, timestamps)
- `request_events` (request_id, actor_id, from_status, to_status, note, created_at)
- `record_updates` (request_id, system: keystone | starrez | tracking_sheet | lenel, updated_by, updated_at)
- `spare_key_loans` (room_id, student_id, spare_number, reason, checked_out_at, due_at, returned_at, request_id)
- `messages` (request_id, sender_id, body, created_at)

## Decisions and constraints

- **Integrations are Phase 2.** Phase 1 is standalone: key shop staff update Keystone, StarRez, the spreadsheet and Lenel themselves and tick each off in KeyTrack. Later: read-only StarRez/TMA, then writes, Lenel last (needs UW IT, licenses, security review).
- **OPEN: storing core and fob codes.** The Figma request detail screen saves new codes with the request. Decide before building it: store only the packet number, or store codes visible to key shop only.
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

## Project skills

Installed in `.claude/skills/` (source and license in `THIRD_PARTY_LICENSE` there). Where a skill conflicts with this file, this file wins.

- `/plan-phase N`: plan one numbered core flow before coding. Use this file (core flows, data model, decisions, design) in place of the `implementation_plan.md`, `requirements.md`, `design.md` and `technology_decisions.md` it asks for.
- `/execute-phase N`: build an approved plan, tests first. Pause after each task to explain it to Ameer. Do the Layer 4 review in the same session unless Ameer asks for a subagent.
- `/diagnose`: find the root cause of a bug before fixing it.
- `/verify`: run the proof before saying something works.
- `/commit-phase` is mentioned by these skills but is not installed on purpose: it merges and pushes to main. Commit, push or merge only when Ameer asks.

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
