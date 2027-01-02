# Frontend log

## 2027-01-01: login page and role start pages

On the `desk-screens` branch, which starts from `database` at `ef160cf`.

### Built

- **Login page** at `/login`: email and password, checked by Supabase. A wrong password gets a clear message and keeps the email typed in.
- **A simple start page per role:** `/student`, `/desk`, `/key-shop`, `/admin`. Each shows the person's name and a Log out button. The real home screens replace them.
- **Two checks on signed-in pages.** `src/proxy.ts` turns away visitors and renews logins before a page runs. `requireRole` in `src/lib/auth.ts` then asks Supabase who the person is and sends them to their own page if the role does not match. Every new signed-in page must call `requireRole`.
- **Settings:** `.env.example` holds names only. `.env.local` is ignored by git. The secret key is not used anywhere in the app.
- **Fix:** `canReportKeyFound` is now false from `installed` onward, to match the cancel deadline.

### Decisions and why

- **Layout from Figma, with changes.** The Student App page has a login in the "Home Screen" frame (`1:3`). There is no staff login design, so everyone uses this page. It asks for an email instead of a NetID, and leaves out the UW crest and the photo, because a public demo must not look like UW's real login. It also says "not your NetID".
- **No "Forgot password?" link.** Resetting needs email, which comes in Stage 3.
- **Log out affects this browser only,** not the person's other devices.
- **The login error does not say which part was wrong,** so nobody can use it to find out who has a login.
- **With no database settings,** as on the live site today, `/login` says logging in isn't available yet, and the start page is unchanged.
- **Added packages:** `@supabase/supabase-js`, `@supabase/ssr` and `server-only`.

### Checked

- Lint, types and 19 unit tests pass.
- Browser tests (`e2e/login.spec.ts`): each role lands on its own page and cannot open the others; wrong password; log out and the back button; visitors and made-up login cookies. They run only against a database on this computer and read the demo password from `supabase/seed.sql`.
- The build and start page also work with the database settings absent.

### Try it

With the local database running and `.env.local` filled in, run `npm run dev` and open http://localhost:3000/login. Demo logins are in `docs/log/database.md`.

### Open questions

- The start page does not link to `/login` yet. Add the link with the landing page, or once the demo has a database?
- Is the login layout right without the photo? For Product design.

### Next

The shared staff layout (red sidebar, desk switcher, frosted cards) from FD-01a to FD-01d. Then a short plan for New request.

## 2027-01-01: shared staff layout

On the `desk-screens` branch. Login was committed first, as `fe9c0b6` (key found rule) and `6107b0e` (login).

### Built

- **Staff layout** (`src/components/staff-layout.tsx`): the red sidebar and page area, used by desk, key shop and admin pages. Each role passes its own links.
- **Frosted cards:** the look is one `frosted` class in `globals.css`, used through `FrostedCard` and `StatCard`.
- **Desk Home** at `/desk`, from FD-01a to FD-01d: the desk's name, a greeting, and three real counts (open requests, ready for pickup, spares out with how many are overdue).
- **Desk switcher:** shown only to workers with more than one desk. It saves the choice with `set_current_desk`, so it is kept after a reload. Escape or a click elsewhere closes it.

### Decisions and why

- **Links to pages that don't exist yet are dimmed** (New, Spares, Policy). Each turns on when its page is built.
- **Log out sits at the bottom of the sidebar.** The designs have no place for it. It replaces the arrow there, which has no drawn expanded state for staff.
- **Sidebar links sit in the middle of the page height on every page,** not near the top as in Figma (asked for by Ameer). Do the same for the student sidebar when it is built. For Product design: the staff frames still show them at the top.
- **Sidebar labels are 12px,** not 10px, following Product design's accessibility note.
- **Left out of the counts:** the green "Hand out" tag, which looks like a button (Product design, FD-01 notes).
- **Open requests** means every request that is not picked up or cancelled (key found).
- **If no desk was picked,** or that assignment was removed, the first desk by name is shown.
- **The layout does not check who is signed in.** Every page must still call `requireRole`.

- **Log out is a full page load** (`src/app/logout/route.ts`), not a Next.js action. Found while Ameer was trying the logins: Next.js keeps the last page hidden in the browser tab, so the next person at a shared computer could have dug it out. Always log out through a plain form to `/logout`.

### Checked

- Lint, types, 23 unit tests and the browser tests, including new ones in `e2e/desk-home.spec.ts`. Both desks' counts match the database.
- Compared with FD-01a and FD-01b at 1280 x 832, and looked at a 700 pixel wide window.

### Not built

- The Home request list, Ready for pickup list and Spare keys list. The Requests card says so.

### Next

A short plan for New request (FD-02 and FD-03 screens), for Ameer to approve first. The Home lists are not in the current plan, so they need a place in it.

## 2027-01-01: New request, part 1 (find the student)

Ameer approved a four-part plan: 1 find the student, 2 lost or broken key, 3 locked out, 4 special cases (open request, roommate's request, spare out or missing). The Home lists come right after.

### Built

- `/desk/new`, opened from **New** in the sidebar: search by name or student ID, results, no match, searching, a failed search, and the chosen student with "Change" (FD-02a, b, c, p and the top of FD-02e).
- `src/lib/student-search.ts` holds the search rules and wording, `src/lib/student-data.ts` the query. `Step` and `TipCard` in `src/components/` are for the next parts too.

### Decisions and why

- **Searches stay out of the page address,** so names and student IDs are not left in the browser history. Only the last 4 digits of an ID reach the browser.
- **The form starts empty on every visit,** and when New is pressed again. Next.js would otherwise bring back the last student, and a request could go out under the wrong name.
- **Search starts at 2 letters or 4 digits,** and shows 10 students at most.
- **A desk with one hall says "in Ogg Hall". A desk with several says "at the Chadbourne desk"** and shows the hall on each result.
- **Every action calls `requireRole`.** `src/proxy.ts` now lets button presses through to it: its own redirect broke them when a login had ended, so the search said it failed instead of opening the login page.
- **Different from Figma:** the key policy card is left out until the Policy page exists, and the yellow card's text is 14px, not 13px.

### Checked

- Lint, types, 31 unit tests, the build and 15 browser tests (1 skipped: it only runs without a database). `e2e/new-request.spec.ts` covers the two Alex Chens, a typed ID, another desk's student, a failed search and an ended login.
- Compared with Figma at 1280 x 832, and looked at a 420 pixel wide window and the two-hall Chadbourne desk.

### Next

Part 2: lost or broken key, emergency, lending the spare, and the confirmation.

## 2027-01-01: New request, part 2 (lost or broken key)

### Built

- After choosing a student: what happened, emergency, what is wrong with a broken key, lending their spare, a note, sending, and the confirmation (FD-02e, f, h, m, n, o and FD-03a, b, d).
- `src/lib/key-situation.ts` holds the rules and wording, `src/lib/key-data.ts` reads the keys and calls the database functions, `src/lib/desk-errors.ts` holds the FD-08 wording.
- Shared pieces: `ChoiceRow`, `Notice`, `Confirmation` and the button styles.

### Decisions and why

- **Nothing is chosen for the worker under "What happened?"** In Figma, Lost key is already picked, which is an easy way to order a lock change by mistake.
- **A student who already has their spare keeps it,** and the form says so. That is what the database does; Figma has no drawing of it.
- **The confirmation cannot be closed back to a filled-in form.** Escape does the same as "Start another", so nothing is sent twice.
- **After any refusal the keys are loaded again,** because a coworker probably changed something. Typed answers stay.
- **"Return when" is plain text,** because the database sets it (approved in the plan).
- **Settings such as "$XX" come from the database,** not the code.

### Tests that save something

`e2e/database.ts` has `withRoom("340", ...)`: it puts the room back exactly as it was. Browser tests now all run at the same time, so give each of these tests its own room.

### Checked

- Double click, keyboard only, phone width, a lost connection, two workers sending at once, a note with symbols and emoji, both keys missing, and a spare already lent.

### Known gap

"Home" and the key policy are mentioned in the confirmation, but Home has no list yet (next) and the Policy page is not built.

## 2027-01-01: New request, part 3 (locked out)

### Built

- "Locked out" lends the student's own spare with a return time, shows how many loans they have had this semester, and confirms it (FD-02d, g and FD-03c). No request is made.

### Decisions and why

- **The return time on the form is a preview.** The database sets the real one when the spare is lent, and the confirmation shows that one.
- **After the free loans the cost is shown, but lending still works** (as in Figma).
- **Lend is off when the spare is missing or already out,** with the reason in its place.

### Checked

- Double click, Escape, a third loan, a missing spare, and a coworker lending the same spare first.
- Times use Madison time, also when the clocks change.

## 2027-01-01: New request, part 4 (special cases)

### Built

- A student who already has an open request sees it first, with "Something else happened" to go on (FD-02d).
- A lost key in a room whose lock is already being changed is added to that request, as an emergency if their spare is missing too (FD-02l, q, r, s).
- A spare that is already out can be checked in or marked missing from the form, each with Undo (FD-02i, j, k).

### Decisions and why

- **A key that is already reported cannot be sent again.** The form says so instead of showing a Send button.
- **If their own key is already reported, a spare is kept until pickup** and is not counted as a lockout loan, as the database does. Figma does not draw this.
- **The form warns before "It is missing" turns an open request into an emergency,** because nobody can remove that flag today (open question in `docs/DECISIONS.md`).
- **Undo is hidden when a check in changed a lock change request,** because the database refuses it.
- **"View request" is left out** until there is a request page.

### Checked

- Double clicks, undo and redo, a coworker checking the spare in first, both keys missing, and phone width.
- Tests that use the same room now take turns (`withRoom` in `e2e/database.ts`).

## 2027-01-01: Home lists

### Built

- Home shows every open request with its status and what to tell the student, what is ready for pickup, and which spares are out (FD-01a, c). The counts come from the same lists, so they always agree.
- A **New key request** button at the top. `src/lib/desk-home.ts` holds the order and wording.

### Decisions and why

- **Names are shortened ("Priya N.")** as in Figma, because others can see the desk's screen.
- **No buttons that lead nowhere:** "Hand out", "See all" and the arrows on the rows wait for their pages.
- **"Ready since", not "notified",** because no emails are sent yet.
- **An emergency says "at the top of their queue",** not "Lock change today" as in Figma. KeyTrack does not know that.
- **Records updated shows as "Scheduled",** because ticking off the systems is the key shop's own step.
- **"Back to Home" clears the sent form.** Before this, the browser's Back button brought the last student back.

### Checked

- A request just sent shows on Home, also after Back and Forward. Phone width.

### Not built

- Requests cancelled because the key was found are not on Home. Figma shows them until the spare is back; that belongs with the key found flow (Stage 5).
- Home does not refresh by itself while it is open.
- Spares and Policy pages, and the request page.

## 2027-01-01: key shop plan (approved by Ameer the same day)

Stage 2, split where the database work starts. Kept here, not in a root `phase2_plan.md`, so there is one place to look.

**2a. The queue (KS-01). No database change.**
- Every request from Sent to Lock changed, for all halls. Emergencies first, then the longest wait.
- Room, desk, sent date, days waiting, status, and reason: lost, broken, or spare not returned (missing from Figma).
- Counts for New, Scheduled, Ready to install and Done this week. Search by room or request number, hall filter, sort.
- Read only: no checkboxes, "Open", "Mark done" or system dots until they work. No student names; Figma hides them too.
- Tests: order, days waiting in Madison time, filters with no match, 40 requests, phone width, and other roles kept out.

**2b. Status function and `record_updates`. Migration, by the Database session.**
- One function that checks the move, writes the event, and refuses going back or skipping ahead. A way to remove the Emergency tag (decided 2027-01-01).
- Decided by Ameer with the plan: store only the packet number, not lock core or fob codes. A broken key goes Sent, Received, Ready for pickup, Picked up.

**2c. Request page (KS-02, KS-03).** Details, steps, history, notes, scheduling (also several at once from the queue), and ticking off Keystone, StarRez, the tracking sheet and Lenel.

**2d. Close out (KS-04).** Install checklist, lock changed, then ready for pickup. The new key set replaces the old one.

Left for Stage 5: alerts, roll back, completed page, field view. Emails are Stage 3, so no screen says "notified" before then.

## 2027-01-01: key shop queue (part 2a)

### Built

- `/key-shop` lists every open request from all halls (KS-01), with four counts, search by room or request number, a hall filter and three orders. Emergencies stay on top in every order.
- `src/lib/queue.ts` holds the rules, `src/lib/queue-data.ts` the query. Home and the queue share `ListTable`.

### Decisions and why

- **No student names,** on the page or in what is sent to the browser. Figma hides them, and the key shop works by room.
- **A Reason column** instead of the four system dots. It shows lost, broken or spare not returned, which Figma leaves out. The dots come with the records step.
- **Nothing to press yet:** scheduling, "Open" and "Mark done" need the status function.
- **"Ready to install" means all records are updated.** Ready for pickup leaves the queue, because that is the desk's work.
- **Days waiting count Madison calendar days.** "Done this week" starts on Monday.
- **The list does not refresh by itself.**

### Checked

- Symbols in the search, no matches, a broken key sent by the desk, 39 rows, phone width, and no names in the page.
- Browser tests failed after Ameer tried the roommate case in room 118, because they expected untouched data. `withRoom` now starts from the original fake data and then puts the room back as it was.

### Next

2b, the status function, by the Database session. Then the request page (2c).
