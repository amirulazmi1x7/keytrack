# KeyTrack: where we are

Last updated: 2027-01-01. Kept up to date by the Documents session.

**Now:** Stage 1, the desk creates a request. Stage 0 (Setup) is done: Ameer approved the login page.
**Live:** the start page is at https://keytrack-eta.vercel.app. It has no database or logins yet. A push to `main` updates it.
**Next step:** Ameer reviews a short plan for the New request screen. No code is written for it yet. The login page, shared staff layout and desk Home counts are approved and committed on the `desk-screens` branch (latest `4ff9138`). Nothing on that branch is pushed or merged, so none of it is on the live site. Details are in the [frontend log](log/frontend.md).
**Database:** the database side of the desk's work (create a request, lend a spare, take it back) is built, tested and merged into `main` ([pull request](https://github.com/amirulazmi1x7/keytrack/pull/1), `afa5bc3`). An online demo database was created on 2027-01-01, but it is empty and the live site is not connected to it ([operations log](log/operations.md)). Details of the tables and functions are in the [database log](log/database.md).
**Design:** the Stage 1 desk screens for creating requests, lending and returning are all drawn in Figma and match the database functions. They wait for Ameer's review. Build from the lettered frames (such as FD-06a and FD-07a), not the original FD-06 and FD-07. FD-08 lists the wording for each error. Key shop and student screens also need changes for the unreturned spare and cancel rules, planned with their own stages. Details are in the [product design log](log/product-design.md).

## Waiting on Ameer

Design and data:

- [ ] Review the short plan for the New request screen, in the Frontend session.
- [ ] Desk Home lists (requests, ready for pickup, spare keys): they are not built, and the plan has no step for them. When should they be built? Suggested by Documents: right after the New request screen, so a new request shows up on Home.
- [ ] Review the desk screens in Figma ([list](log/product-design.md)): Home (FD-01a to FD-01d) and the New request screens (FD-02e to FD-02t, FD-03a to FD-03d), Spare keys (FD-06a to FD-06l), Key policy (FD-07a) and error wording (FD-08).
- [ ] Emergency tag: who can remove it when it no longer applies, such as when a missing spare turns up? Nobody can today.
- [ ] Found key photos: who can see them before the request closes? They show the code stamped on the key. Suggested: only that student, the desk and the key shop. Needed by Stage 3.
- [ ] Found key reports: does the student's report pause the key shop's work before the desk has checked the key? Suggested: yes. Needed by Stage 3.
- [ ] Lock core and fob codes: store only the packet number, or store codes visible to the key shop only (needed before Stage 2). The code stamped on the key is settled: KeyTrack stores it.
- [ ] Broken keys: which request steps apply when there is no lock change? Proposed: the same kind of request with fewer steps. Needed for the database function that changes a request's status.
- [ ] Lock changes: do the new keys reach the desk before or after the lock is changed, and who tells the roommates today? Old keys stop working once the lock is changed.
- [ ] Locked out with no spare to lend: what does the desk do if the student's own key is in the room and their spare is in there too, or missing? For both keys inside, the screen says to ask their House Fellow, which is a guess.

From the draft environments and secrets plan ([details](log/operations.md)), which also needs Ameer's review:

- [ ] Sign in the Supabase command line tool, so Operations can set up the tables and fake data in the online demo database.
- [ ] Let Vercel previews share the demo database at first? Recommended: yes, since its data is fake.
- [ ] Online demo logins: which ones do visitors get? Proposed: student, desk and key shop only, with the admin login kept private. Not needed until the online database is set up.

To ask Housing or the key shop ([details](log/product-design.md)):

- [ ] Lockout loans: what is the return limit, how many are free, and does Housing agree that a spare not returned leads to a lock change after a grace period? The original policy screen (FD-07) says the same day, Ameer recalled 36 hours, and undated copies of UW's rules page say 72. The live page is missing. The database holds unconfirmed placeholders: 72 hours, 2 free loans and a 72 hour grace period. The loan length and the grace period are separate.
- [ ] Emergencies: who does the desk contact after hours or on a weekend (FD-07 says to call the on-call number posted at the desk), and does anything else count, such as a broken lock? UW's maintenance page also lists keys stuck in locks and room locks that don't work at all as emergency repairs. Working rule for now: both the student's own key and the loaner key are missing.
- [ ] Lock change after an unreturned spare: does Housing agree that the student who borrowed it pays, and is it the same fee as for a lost key? Does Housing also agree that the borrower pays nothing if the spare comes back in time but the lock still changes because a roommate's key is missing?
- [ ] Timing: are the "3 to 7 days" shown on the screens right?
- [ ] Do any key rules differ by hall? The policy page assumes they are the same everywhere.
- [ ] Fees: what are the current amounts? The copies list some, but the app keeps "$XX" until Housing confirms.
- [ ] Current tools: are desk loaner keys tracked in KeyWatcher, and why doesn't the desk use StarRez's front desk features?
- [ ] Halls: do all 20 halls in the first version use metal keys? Lowell, which uses key cards, is left out for now.
- [ ] Mailbox keys: should the request form ask whether one is involved? The Stage 1 tables don't record mailbox locks.

## Outline

Legend: [x] done, [~] in progress, [ ] not started

### Stage 0: Setup [x]
- [x] Project brief (`CLAUDE.md`)
- [x] Project skills installed
- [x] Sessions and docs organized
- [x] Development database: local Supabase in Docker
- [x] Email: Resend, added in Stage 3
- [x] Main stack confirmed: Next.js, TypeScript, Tailwind, Supabase, Vercel
- [x] App skeleton with design colors and tests, merged into `main` and on GitHub
- [x] Stage 1 table design approved (now 13 tables)
- [x] Start page online (Vercel, free Hobby plan)
- [x] Local database running
- [x] Stage 1 tables built and tested (13 tables)
- [x] Access rules built and tested
- [x] Fake data (local database)
- [x] Login for each role, with a login page (on the `desk-screens` branch, not merged yet)

### Stage 1: Desk creates a request [~]
The database functions that create a request, lend a spare and take it back are built. The staff layout and a desk Home with three counts are built and approved. The New request screen and the Home lists are not built.

### Stage 2: Key shop works the queue and closes out [ ]
### Stage 3: Student tracker and emails [ ]
Starts with a domain decision: Resend needs one to email students.

### Stage 4: Desk hands out the key, request closes [ ]
### Stage 5: Alerts, key found and roll back, spare keys, completed page, mobile field view, messages [ ]
### Stage 6: Public demo with fake data [ ]

Stages 1 to 5 are the core flows in `CLAUDE.md`. Each gets its own task list when it is planned.
