# Changelog

Newest first, one entry per date. Kept up to date by the Documents session.

## 2027-01-01

- Decided: if a borrower returns the spare in time but the lock still changes because a roommate's key is missing, the borrower pays nothing. Housing still has to confirm.
- Decided the order for the first screens: login page, shared staff layout, then the New request screen.
- Built the login page and a simple start page for each role on the `desk-screens` branch, with browser tests. Ameer approved it, and it is committed (`6107b0e`), not pushed. This finishes Stage 0.
- Changed the found key rule in the app to match the cancel deadline: a found key can't be reported once the lock is changed. Same branch (`fe9c0b6`).
- Built the shared staff layout: red sidebar, frosted cards, a desk switcher, and a desk Home with three real counts. Ameer approved it, and it is committed (`4ff9138`), not pushed.
- Fixed log out so the last person's page does not stay in the browser tab on a shared computer (`437b481`).
- Decided: sidebar links sit in the middle of the page height, on every page.
- Created an online demo database (Supabase free plan), at Ameer's request. It is empty, and the live site is not connected to it. Each demo login will have its own password, kept out of the repo.
- Decided: the desk and the key shop can remove the Emergency tag, and each removal is saved in the request's history. Not built yet.
- Built the New request screen on the `desk-screens` branch, from a four-part plan Ameer approved: find the student (`6313fc0`), lost or broken key with the spare and emergency (`74d7c9e`), locked out (`f87034d`), and special cases (`f6efa72`).
- Built the desk Home lists: open requests, ready for pickup, and spares out (`a36c3d3`). Frontend reports all tests passing: 58 unit, 34 browser and 220 database. Not pushed.
- Approved the plan for Stage 2, the key shop, in four parts.
- Decided: KeyTrack stores only the packet number, not lock core or fob codes.
- Decided: a broken key request goes Sent, Received, Ready for pickup, Picked up, with no lock change.
- Built the key shop queue (`525f81d`): every open request from all halls, emergencies first, with no student names. Read only for now. Frontend reports 64 unit and 37 browser tests passing. Not pushed.
- Added the `/build-next` skill (`69f46b6`), which may commit passing pages on a feature branch.
- Pushed the `desk-screens` branch to GitHub. It is not merged, so the live site is unchanged.

## 2026-12-30

- Drew the New request form's missing-information, sending, could-not-send and searching states in Figma (FD-02m to FD-02p), after trying them in Superdesign. They are waiting for Ameer's review.
- Decided: design stays in Figma and keeps the frosted glass style.
- Added fake data and five demo logins to the local database, tested by logging in as each role. The app has no login page yet.
- Decided: a single room has the same key set as a double. The resident holds key 1 and borrows spare 3. The fake data now includes a single room.
- Committed the Stage 1 database work on the local `database` branch (`6150740`): tables, access rules, fake data, demo logins and 92 tests.
- Decided: a spare that is not returned leads to a lock change after a grace period, and a request can be cancelled only until the lock is changed.
- Built the database function that creates a request. 129 database tests now cover the database. Committed on the local `database` branch (`b952cc4`).
- Checked the Figma screens against the unreturned spare and cancel rules, and listed what needs to change. Nothing is redrawn.
- Decided: students still upload photos of a found key, and the desk also checks the real key. The photos are deleted once the request closes.
- Drew an updated desk policy page in Figma (FD-07a). The planned Stage 1 desk screens are now all drawn. They are waiting for Ameer's review.
- Decided: the student who borrowed a spare pays for the lock change when it is not returned, not their roommates.
- Built the database functions for lending a spare. Committed as `271a6d0`.
- Built the database functions for taking a spare back, with a 15 minute undo and a cancelled lock change when an overdue spare returns in time. 220 database tests now pass. Committed as `0d1fb09`.
- Merged the database work into `main` ([pull request](https://github.com/amirulazmi1x7/keytrack/pull/1), `afa5bc3`). The live site was published again with no page changes. There is no online database yet.
- Decided: a room's open request becomes an emergency when a roommate's own key and spare are both gone.
- Drew the desk's Spare keys page in Figma (FD-06a to FD-06j): reminders, checking a spare in, asking for a lock change, and a spare returned in time or too late. It is waiting for Ameer's review.
- Corrected the policy page (FD-07a): a lockout spare is due by the time shown on the loan, not the same day.
- Decided: when a student says they lost the borrowed spare, the desk can ask for the lock change at once, without the grace period.
- Updated the desk screens in Figma to match the lending and return functions, with new screens for a missing spare, a roommate's lost key, an emergency and a paid lockout loan, and a sheet of error wording (FD-08). They are waiting for Ameer's review.
- Added a rule: after every commit, Claude explains plainly what changed. An earlier version with understanding questions was dropped the same day.

## 2026-12-29

- Linked the desk's New request screens into a clickable Figma prototype and added four confirmation screens (FD-03a to FD-03d).
- Found that the policy screen (FD-07) conflicts with the new screens on the lockout loan limit, what counts as an emergency and Wiscard scanning. FD-07 still needs updating.
- Decided: build without user testing first, because it is winter break. FD-02a to FD-02h and FD-03a to FD-03d are now the designs to build from for Stage 1.
- Drafted a plan for environments, secrets and free plan limits.
- Decided: put the start page online early, before logins exist.
- Decided: desk workers see every hall their desk serves, not just one hall.
- Approved the Stage 1 table design: 12 tables with access rules.
- Drew seven more Stage 1 desk screens in Figma: Home for one and two halls with a desk switcher (FD-01a to FD-01d), and student already has a spare (FD-02i to FD-02k). They are waiting for Ameer's review.
- Started the local database and built the first 6 tables: `desks`, `halls`, `rooms`, `profiles`, `staff_desks` and `students`, with 16 database tests.
- Changed the table design: a core change gives the whole room new keys, so Stage 1 now has 13 tables.
- Decided: KeyTrack stores the code stamped on the key, for the desk and key shop only. Lock core and fob codes are still open.
- Built `requests`, `request_events` and `request_notes`. 9 of 13 tables exist, with 37 database tests.
- Decided: each spare is paired with one resident's own key, and a student can only borrow their own spare. This also settles the emergency question: own key lost and own spare missing is an emergency.
- Built the last four Stage 1 tables: `room_key_sets`, `keys`, `spare_key_loans` and `settings`. All 13 exist, with 64 database tests. The loan limit, free loans, semester start and fees in `settings` are unconfirmed placeholders.
- Found that ten Stage 1 desk screens (FD-02d to FD-02k, FD-03a and FD-03b) are out of date after the paired spare and whole-room key decisions. The New request screens (FD-02e to FD-02k, FD-03a to FD-03d) were then updated to match, and FD-02l was added for when a roommate already reported a lost key. Ameer has not reviewed the update.
- Built the access rules for all 13 tables: who can see and change what. 92 database tests now cover the tables and rules.
- Merged the app skeleton and first docs into `main` and pushed them to GitHub.
- Put the start page online at https://keytrack-eta.vercel.app. It has no database, logins or secrets.
- Decided: keep that free address for now, and look at buying a domain in Stage 3.
- Decided: the GitHub repo stays public. The notes folder rules now say to remove names and private comments.
- Decided: leave Lowell out for now. Listed the other 20 halls and the 9 desks that serve them.

## 2026-12-28

- Decided: "Locked out" is a spare key loan with no key shop request, the desk finds students with one search box, and Emergency is a tag beside the real status.
- Set a working rule for emergencies: both the student's own key and the loaner key are missing.
- Set the rule for broken keys: the student can borrow a loaner, and the desk alerts the key shop to pick up the broken key for repair.
- Researched similar tools and UW's key rules. The loan limit and fees found still need Housing to confirm them.
- Drew eight draft New request screens in the Figma copy (FD-02a to FD-02h): student search, existing request, lost key, no spare left, locked out and broken key. They are for review, not approved for building.
- Not drawn yet: loading and error states, and the Emergency tag on FD-01.

## 2026-12-26

- Added the project brief, `CLAUDE.md`.
- Installed four project skills: `plan-phase`, `execute-phase`, `diagnose`, `verify`.
- Split the work into one session per direction and added the rules to `CLAUDE.md`.
- Added the status page and planning log.
- Added the decisions list, this changelog, the notes folder and the README.
- Added the app skeleton on the `setup` branch: a temporary start page, the Inter font, the design colors, a first rule for when a found key can be reported, and unit and browser tests.
- Reviewed the Stage 1 desk screens (FD-01 to FD-03): missing states, wording, accessibility and data model gaps. Figma was not changed.
- Decided: Next.js, TypeScript, Tailwind, Supabase and Vercel as the main stack.
- Decided: local Supabase in Docker for development, and Resend for email in Stage 3.
