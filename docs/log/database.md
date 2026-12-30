# Database log

## 2026-12-29: Stage 1 table design approved

Designed with Ameer in three groups and approved. Nothing is built yet: no database, migrations or code.

### Tables (12)

The primary key is a generated `id` unless noted. Student IDs and request codes are unique columns, not keys, because keys are copied into other tables and should never change or be private.

| Table | Columns besides `id` | Notes |
| --- | --- | --- |
| `desks` | `name` | One desk serves one or more halls |
| `halls` | `name`, `desk_id` | |
| `rooms` | `hall_id`, `number` | Number is text ("305A"), unique within a hall |
| `profiles` | `name`, `role`, `current_desk_id` | One per login; `id` is the login's ID. Role: student, desk, key_shop, admin |
| `staff_desks` | `profile_id`, `desk_id` | These two together are the key. Desks a worker may cover |
| `students` | `student_id`, `name`, `email`, `room_id`, `profile_id` | One per resident. `room_id` is empty if unassigned, `profile_id` is empty until they have a login |
| `requests` | `code`, `student_id`, `room_id`, `issue_type`, `broken_reason`, `emergency`, `status`, `created_by`, `created_at` | `student_id` points to the `students` row. Room is the one at the time of the request |
| `request_events` | `request_id`, `actor_id`, `from_status`, `to_status`, `created_at` | Added to only, never edited or deleted |
| `request_notes` | `request_id`, `author_id`, `body`, `created_at` | Staff only |
| `spare_keys` | `room_id`, `number`, `is_missing` | Number is unique within a room |
| `spare_key_loans` | `spare_key_id`, `student_id`, `reason`, `request_id`, `lent_by`, `lent_at`, `due_at`, `returned_to`, `returned_at` | `request_id` is empty for a lockout. `due_at` is empty when the spare is due at key pickup |
| `settings` | `name` (key), `value` | Loan hours, free loans per semester, semester start, fees |

Later: `record_updates` (Stage 2) and `messages` (Stage 5).

### Who can see what

| | Student | Desk | Key shop | Admin |
| --- | --- | --- | --- | --- |
| Desks, halls, rooms | view | view | view | edit |
| Students | themselves | residents of halls their desks serve | all | edit |
| Profiles | their own | their own | their own | edit |
| Requests, events | their own | halls their desks serve | all | all |
| Request notes | none | halls their desks serve | all | all |
| Spare keys | none | halls their desks serve | all | edit |
| Loans | their own | halls their desks serve | all | all |
| Settings | view | view | view | edit |

### Decisions and why

- **A worker can cover several desks** (Ameer). `staff_desks` lists the desks they may cover and controls access. `current_desk_id` only filters the screen. This differs from Product design's proposal of one `desk_id` per profile.
- **Only admins change roles and desk assignments**, so nobody can give themselves more access.
- **Residents are separate from logins.** The desk can find students who never logged in, and a desk worker can also be a resident.
- **No `has_mailbox_core`** (Ameer). Some halls and rooms have mailboxes and some don't, and the locksmith usually changes both locks where both exist.
- **Notes have their own table** because access rules hide rows, not columns.
- **Status changes go through one database function** that checks the move and writes the event at the same time.
- **Issue types** are lost and broken. Broken has a reason: bent, key does not work, fob does not work. Locked out is only a loan.
- **One open request per student per issue type**, because FD-02d offers "Something else happened".
- **One spare at a time per student** (Ameer). A spare marked missing no longer blocks a new loan.
- **"Out" is not stored.** A spare is out when it has a loan that was not returned. The database refuses to lend one that is out or missing.
- **`due_at` is saved when the key is lent**, so changing the limit does not affect current loans.

### Open questions

- Which status steps apply to a broken key, since there is no lock change. Needed for the status function.
- Loan limit, free loan count and fees are unconfirmed. Seed data uses placeholders: 72 hours, 2 loans, "$XX".
- Core and fob codes: decide before Stage 2.
- Emergency: the app can suggest it when a key is lost and no spare is available. The desk decides.

### Next

Start local Supabase, then create these tables, access rules and fake data on their own branch.

## 2026-12-29: local Supabase running, places and people tables built

On the `database` branch, not committed yet.

### Changed

- Added the Supabase command line tool to the project and its settings in `supabase/config.jsonc`. Storage, edge functions and analytics are off because we don't use them.
- Migration `20261229120000_places_and_people.sql`: `desks`, `halls`, `rooms`, `profiles`, `staff_desks`, `students`.
- 16 database tests in `supabase/tests/places_and_people.test.sql`, all passing. App lint, type check and unit tests also pass.

### Decisions and why

- **New tables are private by default** (`auto_expose_new_tables` is off, row level security is on, and access is revoked). Nobody can read them through the app until the access rules are written.
- **The database checks the current desk.** `current_desk_id` must be one of the worker's rows in `staff_desks`. Removing that assignment clears it.
- **Deleting a login keeps the student record.** Halls with rooms, and desks with halls, cannot be deleted.
- **Student IDs must be digits**, at least 4, because results show the last 4. The exact length is not enforced, since it is not confirmed.

### Commands (run `nvm use` first)

| Command | What it does |
| --- | --- |
| `npx supabase start` / `npx supabase stop` | Start or stop the local database. Docker must be running |
| `npx supabase db reset` | Erase the local database and rebuild it from the migrations |
| `npx supabase test db` | Run the database tests |

The local database viewer is at http://localhost:54323.

### Notes

- The local ports are open to other devices on the same network, and local Supabase uses well-known default passwords. Keep only fake data in it, and stop it on public Wi-Fi.
- The `database` branch started from `setup`, which matches `main`. Doc edits from other sessions are still uncommitted in the shared folder.

### Next

`requests`, `request_events` and `request_notes`.

## 2026-12-29: design changed for core changes, request tables built

On the `database` branch, not committed yet.

### Design change (approved by Ameer)

A core change gives the whole room a new key, not only the student who lost one. Every resident swaps their key at the desk, and the room's spares are replaced. The first design missed this.

- **`room_key_sets` (new):** `room_id`, `key_code`, `request_id` (empty for the first code), `started_at`, `ended_at`. One row per key code a room has had. Visible to desk and key shop, not students.
- **`key_handouts` (new, Stage 2):** `request_id`, `student_id`, `old_key_returned`, `picked_up_at`, `handed_out_by`. A lost key makes one row per resident of the room. A broken key makes one row, for that student.
- **`spare_keys` (changed):** belongs to a key set instead of a room, so old spares are retired with the old code.
- **A request closes when every resident has their new key.** Only the desk sees the pickup count. The key shop's work ends at "ready for pickup".
- **The desk hands over the keys it was given.** It can see the code, but the app does not ask for a check.
- **KeyTrack stores the code stamped on the key.** Codes for the lock core and for fobs are still undecided (needed before Stage 2). Never put real codes in the repo or demo.
- **Roommates** need to see that their lock is changing, but not who lost the key. Planned with the student tracker in Stage 3.

This replaces two earlier rules: spares linked to rooms, and one open request per student per issue type.

### Built

- Migration `20261229160000_requests.sql`: `requests`, `request_events`, `request_notes`. 9 tables exist now.
- 21 new database tests, 37 in total, all passing. App lint, type check and unit tests also pass.

### Rules the database enforces

- Codes are given automatically, starting at KR-1001.
- A broken key needs a reason (bent, key not working, fob not working). A lost key cannot have one.
- One open lost key request per room until the status reaches "installed". After that, losing a new key starts a new request.
- One open broken key request per student.
- History cannot be edited or deleted, so a request with history cannot be deleted either.
- A login that created requests cannot be deleted. A staff member who leaves will need to be deactivated instead, which is not designed yet.

### Not enforced yet

The database does not yet check the order of status changes or write events by itself. That comes with the status function. The broken key steps are still needed for it.

### Note

Run the database tests as one command, not several at once: parallel runs clash when they turn on the test extension.

### Next

`room_key_sets`, `spare_keys`, `spare_key_loans` and `settings`.

## 2026-12-29: spares are paired, last four Stage 1 tables built

On the `database` branch, not committed yet. All 13 Stage 1 tables now exist.

### Design change (approved by Ameer)

- **`keys` replaces `spare_keys`** and lists every key to a room: `key_set_id`, `number`, `type` (own or spare), `pair`, `student_id`, `is_missing`.
- **Each spare is paired with one resident's own key.** Double: 1-3, 2-4. Triple: 1-4, 2-5, 3-6. Quad: 1-5, 2-6, 3-7, 4-8.
- **A student can only borrow their own spare,** never a roommate's. If their own key is lost and their spare is missing, that is an emergency.

### Built

- Migration `20261229170000_keys_and_loans.sql`: `room_key_sets`, `keys`, `spare_key_loans`, `settings`.
- 27 new database tests, 64 in total, all passing. App lint, type check and unit tests also pass.

### Rules the database enforces

- A room has one key code in use at a time.
- A spare can only be lent if it is not missing, not already out, belongs to the current lock and is paired with that student's own key.
- One spare out per student. A spare marked missing does not block a new loan.
- A lockout loan with no request needs a return time. Lost and broken loans need a request.
- A loan cannot move to another key or student, and its request must be for the same room.
- A return records who took the key back.

### Choices made while building

- **A lockout loan can be linked to a request later,** for when the student gives up looking for the key. The reason stays "lockout", so it still counts toward the free loans.
- **A lost own key keeps its `student_id`** and is marked missing, so the app still knows which spare belongs to that student.
- **Settings start with placeholders:** 72 hours, 2 free loans, semester start 2026-09-01, three fees as "$XX". None is confirmed.

### Not enforced yet

- The database does not check that a room has the right number of keys for its size.
- Nothing sets `due_at` from the settings or counts free loans yet. That belongs in the lending function.
- Status order, as noted above.

### Next

Access rules for all 13 tables, with tests that try to break them. Then fake data and one demo login per role.

## 2026-12-29: access rules built

On the `database` branch, not committed yet.

### Built

- Migration `20261229180000_access_rules.sql`: view rules for all 13 tables, change rules for admins, and `set_current_desk` for the desk switcher.
- `supabase/tests/access_rules.test.sql`: 38 tests that act as eight different people and a visitor. 92 database tests in total, all passing. Breaking one rule on purpose made 7 of them fail, so they do catch mistakes.
- The earlier "nobody can read this yet" tests were removed, because the access tests replace them.

### How it works

- **View rules follow the approved table.** Students see their own records, desk workers see the halls their assigned desks serve, key shop and admin see everything they need. Staff also see their own records as residents.
- **Only admins change tables directly,** and only places, people, keys and settings. Requests, history, notes and loans cannot be changed directly by anyone, admins included. Those changes will go through functions that check the rules and write history.
- **`current_desk_id` does not affect access.** Workers change it with `set_current_desk`, which refuses desks they are not assigned to.
- **A login with no profile sees nothing,** so signing up alone gives no access.
- **Losing a desk or role takes effect at once.**

### Known effects

- If a student moves to a hall served by another desk, the old desk still sees the request but not the student's name. Decide how to handle it when the request screens are built.
- Staff cannot see other staff members' names, so history shows an id for who did something. The screens will need names.
- An admin can remove their own admin role. Keep more than one admin.
- Supabase's checker gives speed warnings about overlapping view and admin rules. Fine at this size.

### Next

Fake data and one demo login per role. Then the functions for Stage 1: create a request, lend a spare, take a spare back.

## 2026-12-30: fake data and demo logins

On the `database` branch, not committed yet.

### Built

- `supabase/seed.sql`, loaded by `npx supabase db reset`: 9 desks, 20 halls, 13 rooms, 30 students, 68 keys, 8 requests with full history, 10 loans, 5 logins.
- Tested by logging in as each role through the local web address the app will use. Each one sees only what the access rules allow, a wrong password is refused, and nothing is readable without a login.
- The 92 database tests still pass. They now start from empty tables, so the fake data does not affect them.

### Demo logins (local only)

The shared password is in `supabase/seed.sql`.

| Email | Person | Sees |
| --- | --- | --- |
| `student@example.com` | Sam Torres, Ogg 118 | Their own request, KR-1051 |
| `desk@example.com` | Dana Whitfield | Ogg |
| `desk2@example.com` | Robin Vance | Ogg and Chadbourne desks, to try the desk switcher |
| `keyshop@example.com` | Morgan Ellis | Everything the key shop works on |
| `admin@example.com` | Casey Rowe | Everything |

### Cases in the data

- Alex Chen in Ogg 305 has no open request, ready for a live demo. A second Alex Chen lives in Ogg 212.
- One request at each of these steps: received (emergency), scheduled, records updated, ready for pickup, picked up, key found. Two are submitted: one lost, one broken.
- Priya Nair's own key and spare are both missing, which is the emergency rule.
- Lockout loans: one returned, one still out, one overdue.
- Rooms of 2, 3 and 4 people, one empty bed, and one student with no room.

### Decisions and why

- **Desk and hall names are real** (from UW's public pages). People, room assignments, IDs, emails and codes are made up. Codes start with "TEST".
- **The seed file is for local use only.** The repo is public, so its password is too. The online demo needs its own passwords, kept out of the repo.
- **Dates are relative to the day it loads,** so "days waiting" stays realistic.
- **No single rooms,** because their key numbers are not confirmed.

### Open questions

- Do single rooms have keys 1 and 2, as a pair?
- From Product design: if a roommate's own key and spare are both missing, the room's existing request should become an emergency. To handle in the request function.

### Next

Functions for Stage 1: create a request, lend a spare, take a spare back.

### Single rooms answered (2026-12-30)

- **Decided by Ameer** (told to the Documents session): a single room's key set is just like a double's. That means keys 1 to 4, paired 1-3 and 2-4.
- No table change is needed: an own key can already have no holder.
- The number of keys does not say how many people live in a room, so nothing should work out room size from it.
- **Confirmed by Ameer:** the resident holds key 1 and borrows spare 3. Keys 2 and 4 have no holder.
- The fake data now has a single room, Ogg 340. Totals are 14 rooms, 31 students and 72 keys. The 92 database tests still pass.

## 2026-12-30: creating a request

On the `database` branch, not committed yet.

### New rules from Ameer

- **A spare that is not returned leads to a lock change.** The desk reminds the student every day. After a grace period, the desk can ask the key shop to change the lock. Ameer suggested 72 hours after the return time.
- **The physical lock change is the hard deadline.** If the student finds the key or returns the spare before then, the request is cancelled, the key shop undoes its records, and the student is not charged. After it, there is no cancelling. This corrects the earlier rule that a request could be cancelled any time before pickup.

### Built

- Migration `20261230160000_spare_not_returned.sql`: a third request type.
- Migration `20261230160100_create_request.sql`: the `create_request` function and a new setting, `overdue_grace_hours` (72, placeholder).
- 37 new database tests, 129 in total, all passing. App lint, type check and unit tests also pass.
- Also tried through the local web address with the demo logins. When two desks sent a lost key for the same room at the same moment, one succeeded and the other was shown the open request.
- Fake data: Theo Lindqvist (Ogg 212) has a spare past the grace period. Omar Haddad's is overdue but still within it.

### How `create_request` works

Input: `for_student`, `issue`, `broken_because`, `is_emergency`, `note`, `lend_spare`. It returns the new request, with its code. It saves the request, the first history event, the note, the missing key and the loan together, or nothing at all.

| Type | Key marked missing | Spare |
| --- | --- | --- |
| Lost | the student's own key | can be lent |
| Broken | none | can be lent |
| Spare not returned | the spare | cannot be lent; the overdue loan is linked and stays open |

When it refuses, the error's `hint` holds a short name for the app to check, and `detail` holds the open request's code or the end of the grace period:
`not_allowed`, `student_not_found`, `reason_required`, `reason_not_allowed`, `request_already_open`, `no_spare`, `spare_missing`, `spare_already_out`, `cannot_lend_spare`, `no_loan`, `grace_period`.

### Choices made while building

- Only desk workers and admins can use it. Students reporting their own key will get a separate function.
- One open lock change per room now covers both lost keys and unreturned spares.
- If a locked out student already has their spare and then reports the key lost or broken, they keep that spare. The loan is linked to the request and becomes due at pickup.
- Request codes can skip numbers, because a refused request may use one up.

### Not built yet

- Cancelling a request, and refusing to cancel once the status is "installed".
- What happens to the open request when an overdue spare comes back. This belongs in the return function.
- Daily reminders. The desk can see overdue loans, but nothing records or sends reminders.

### Open question

- If a roommate loses their key too and their spare is missing, should the room's open request become an emergency? Recommended: yes, in the lending function.

### Next

Lend a spare (lockouts and roommates), then take a spare back.

## 2026-12-30: lending a spare

On the `database` branch, not merged.

### Decided by Ameer

- **When a roommate's own key and spare are both gone, the room's open request becomes an emergency.**

### Built

- Migration `20261230170000_lend_spare.sql`, with four functions for the desk:

| Function | Use | Result |
| --- | --- | --- |
| `lend_spare(for_student)` | Lockout, or a lost or broken key reported earlier without a spare | Lends the student's own spare. A lockout gets a return time from the settings. A lost or broken key loan belongs to the request and is due at pickup |
| `count_lockout_loans(for_student)` | Before lending | Lockout loans since `semester_start`. It never stops a loan |
| `add_lost_key(for_student, note, lend_spare)` | A roommate loses their key while the room has an open lock change | Marks the key missing, adds a staff note, can lend their spare |
| `mark_spare_missing(for_student)` | The spare is not in the drawer, or the student lost it | Stops lending. An open loan stays open |

- `add_lost_key` and `mark_spare_missing` make the request an emergency when one person's own key and spare are both gone.
- 43 new database tests, 172 in total, all passing. Also tried through the local web address with the demo logins.

### Error names (`hint`)

`not_allowed`, `student_not_found`, `no_key`, `no_spare`, `spare_missing`, `spare_already_out`, `no_open_request`, `already_reported`, `already_missing`.

### Choices made while building

- **Free loans are a count, not a block.** The desk can always lend.
- **A roommate's lost key is a staff note,** so students do not see who else lost a key.
- **`create_request` does not set the emergency flag by itself.** The form suggests it and the desk decides.
- Undoing "missing" is admin only for now. The return function will handle a spare that comes back.

### Decided afterwards by Ameer

- **A lost spare skips the grace period.** When a student says they lost the borrowed spare, the desk marks it missing and can ask for the lock change at once. The grace period still applies while the spare may come back. (An earlier version of this note said the opposite, from a misread answer.)
- Migration `20261230180000_lost_spare_skips_grace.sql` updates `create_request`. 45 lending tests, 174 database tests in total.

### Next

Take a spare back, including stopping a lock change when an overdue spare returns in time.

## 2026-12-30: taking a spare back

On the `database` branch, not merged.

### Built

- Migration `20261230190000_return_spare.sql`: the column `spare_key_loans.last_reminded_at` and four functions for the desk.

| Function | Use |
| --- | --- |
| `return_spare(for_loan)` | Check a spare in. Closes the loan and returns one of the outcomes below |
| `undo_return_spare(for_loan)` | Undo a wrong click, within 15 minutes |
| `mark_spare_found(for_student)` | Undo "missing" when a spare turns up |
| `record_reminder(for_loan)` | Save when the student was last reminded. It sends nothing yet |

| Outcome of a return | When |
| --- | --- |
| `returned` | A normal return, overdue or not |
| `request_cancelled` | The lock change was for this spare and the lock is not changed yet. The request becomes `key_found` |
| `request_continues` | As above, but another key is missing: a resident's own key, or a spare a roommate borrowed and lost |
| `lock_already_changed` | The lock is changed, so the spare no longer fits. The loan still closes |

- 46 new database tests, 220 in total, all passing. Also tried through the local web address, including two desks checking in one spare at once.

### Error names (`hint`)

`not_allowed`, `loan_not_found`, `already_returned`, `not_returned`, `request_changed`, `spare_already_out`, `too_late_to_undo`, `no_spare`, `not_missing`, `return_instead`.

### Choices made while building

- **Undo lasts 15 minutes,** and only for a return that did not touch a lock change request.
- **The desk can undo "missing".** This replaces "admin only" in the entry above. If a lock change was requested for that spare, it must be checked in instead.
- **Undoing "missing" does not remove an emergency.** Staff get a note. Nobody can remove the flag yet.
- **The desk checks in a loan, not a student,** so it still works after a student moves out.

### Not built

- Removing the emergency flag.
- Who pays when `request_continues`: the request still carries the borrower's name, though their spare is back.

### Next

The database side of the desk's lend and return work is done. The screens can now use it. Later: the status function for the key shop (Stage 2).
