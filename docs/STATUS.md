# KeyTrack: where we are

Last updated: 2027-01-01. Kept up to date by the Documents session.

**Now:** Stage 2, the key shop works the queue, has started. Stage 1, the desk creates a request, is built except for a few pages and waits for Ameer to approve the last screens.
**Live:** the start page is at https://keytrack-eta.vercel.app. It has no database or logins yet. A push to `main` updates it.
**Next step:** the Database session builds the function that moves a request from one status to the next, and the table for ticking off the key shop's four systems (part 2b). Then Frontend builds the request page (2c) and close out (2d). The key shop queue (2a) is built, tested and committed on the `desk-screens` branch (`525f81d`). That branch is on GitHub but not merged into `main`, so none of it is on the live site. The plan is in the [frontend log](log/frontend.md).
**Database:** the database side of the desk's work (create a request, lend a spare, take it back) is built, tested and merged into `main` ([pull request](https://github.com/amirulazmi1x7/keytrack/pull/1), `afa5bc3`). An online demo database was created on 2027-01-01, but it is empty and the live site is not connected to it ([operations log](log/operations.md)). Details of the tables and functions are in the [database log](log/database.md).
**Design:** the Stage 1 desk screens for creating requests, lending and returning are all drawn in Figma and match the database functions. They wait for Ameer's review. Build from the lettered frames (such as FD-06a and FD-07a), not the original FD-06 and FD-07. FD-08 lists the wording for each error. Key shop and student screens also need changes for the unreturned spare and cancel rules, planned with their own stages. Details are in the [product design log](log/product-design.md).

## Waiting on Ameer

Design and data:

- [ ] Try the New request screen and the Home lists: log in as a desk worker on the local app and press **New** ([details and differences from Figma](log/frontend.md)).
- [ ] Try the key shop queue: log in as the key shop on the local app. It is read only for now.
- [ ] Merge the `desk-screens` branch into `main`? Recommended: yes, after trying it. This publishes the live site, where logging in stays off until the online database is connected.
- [ ] Review the desk screens in Figma ([list](log/product-design.md)): Home (FD-01a to FD-01d) and the New request screens (FD-02e to FD-02t, FD-03a to FD-03d), Spare keys (FD-06a to FD-06l), Key policy (FD-07a) and error wording (FD-08).
- [ ] Found key photos: who can see them before the request closes? They show the code stamped on the key. Suggested: only that student, the desk and the key shop. Needed by Stage 3.
- [ ] Found key reports: does the student's report pause the key shop's work before the desk has checked the key? Suggested: yes. Needed by Stage 3.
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
The database functions that create a request, lend a spare and take it back are built. The staff layout and a desk Home with three counts are built and approved. The New request screen (find a student, lost or broken key, locked out, special cases) and the Home lists are built and tested, and wait for Ameer to try them.

Not built: removing the Emergency tag (the desk and the key shop will be able to, decided 2027-01-01, planned with part 2b), the request page, Spares page, Policy page and handing out keys. Home does not refresh by itself yet, and does not show requests cancelled because the key was found.

### Stage 2: Key shop works the queue and closes out [~]
Ameer approved the plan on 2027-01-01.
- [x] 2a. Queue: every open request from all halls, emergencies first, with counts, search and a hall filter (read only)
- [ ] 2b. Status function, the table for ticking off the four systems, and a way to remove the Emergency tag (sent to the Database session)
- [ ] 2c. Request page: details, history, notes, scheduling, and ticking off each system
- [ ] 2d. Close out: install checklist, lock changed, ready for pickup

Alerts, roll back, the completed page and the phone view stay in Stage 5.

### Stage 3: Student tracker and emails [ ]
Starts with a domain decision: Resend needs one to email students.

### Stage 4: Desk hands out the key, request closes [ ]
### Stage 5: Alerts, key found and roll back, spare keys, completed page, mobile field view, messages [ ]
### Stage 6: Public demo with fake data [ ]

Stages 1 to 5 are the core flows in `CLAUDE.md`. Each gets its own task list when it is planned.
