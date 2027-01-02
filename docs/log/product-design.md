# Product design log

## 2026-12-26: review of the Stage 1 desk screens

Read-only review of FD-01 Home (`2008:797`), FD-02 New request (`2008:987`) and FD-03 Request sent (`2008:1131`), compared with `CLAUDE.md`. Figma was not changed. Everything below is a proposal until Ameer agrees.

### Decide first

1. **"Locked out" is sent to the key shop like a lost key.** FD-01 already treats a lockout as a short spare key loan. Suggest: "Locked out" records a loan with a return time and creates no key shop request.
2. **The form only has a "Wiscard scanned" result.** Phase 1 has no scanning, and there is no search screen. Suggest: a search box for name or student ID, and remove "Scan Wiscard".
3. **Emergency replaces the status on FD-01.** `CLAUDE.md` says it is a flag. Suggest: show an Emergency tag beside the real status, and sort those rows first.
4. **What counts as an emergency, and who is alerted after hours?** The screen promises "Alerts the key shop right away". Ask the key shop before building that promise.

### Missing states

FD-02 New request:
- Before a student is chosen: empty search, searching, several matches, no match
- Student already has an open request. The sample data shows this case: Alex C. in 305 is already on FD-01.
- Student lives in another hall, or has no room assigned
- No spare available, the student already has one out, or no spare is being issued
- Emergency turned on
- Required answer missing, sending, failed to send (keep what was typed), leaving with unsent changes
- "Tell the student" for each issue type. The current text only fits a lost key.

FD-01 Home:
- No requests, loading, failed to load, live updates disconnected
- Many requests: search, filter and a stated sort order
- Desk wording for Submitted, Records updated, Installed and Picked up

FD-03 Request sent:
- No spare issued, emergency sent, email not sent

### Wording and consistency

| Where | Now | Suggested |
| --- | --- | --- |
| FD-01 column | What to tell the student (some rows are staff instructions) | Next step |
| FD-01 chip on the pickup count | Hand out (looks like a button) | Remove it |
| FD-02 spare key | Keep until: New key is ready | Return when: New key is picked up |
| FD-02 student line | 1 of 3 keys issued | Clarify what is counted, or remove |
| FD-03 | Alex was emailed a link | Leave out until email is built in Stage 3 |
| FD-03 main button | Start another | View request, with Start another second |

- FD-01 sample data: Lena K. (330) is ready for pickup but missing from the table, so the count of 5 open requests does not match.
- "Print receipt" has no design for what prints. Suggest leaving it out of Stage 1.

### Accessibility

Contrast was calculated from the Figma colors. Text on frosted cards uses #f5f5f5 as the approximate background. WCAG AA asks for 4.5:1 for small text and 3:1 for control outlines.

| Item | Ratio | Suggested fix |
| --- | --- | --- |
| Table headings, #9ca3af | 2.33 | Use #374151 |
| Scheduled chip, #d97706 on #fef3c7 | 2.86 | Use #92400e (6.37), as the Key found chip does |
| Gray text, #6b7280 on #f5f5f5 | 4.43 | Slightly darker gray |
| Input outlines, #e5e7eb on white | 1.24 | Darker outline, for example #858c99 (3.38) |

- Text is small: 10px in the sidebar, 11px in table headings, 12px in many labels. Suggest 12px minimum and 14px for table and form text.
- Not specified in the design: keyboard focus style, label for the emergency switch, single choice behavior for the four issue buttons, error messages.
- FD-03 dialog: needs focus moved into it, Escape to close, and a more solid background, because the form shows through the glass.
- Whole table rows look clickable. The room or request code should be a real link.

### For the Database session

- The sketch has nowhere to store the student ID, email or the student's current room, which FD-02 needs.
- There is no list of the spare keys that exist, so "Spare #3" cannot be offered or checked for availability.
- A loan that lasts "until the new key is picked up" has no fixed date, so `due_at` must be allowed to be empty.
- Rooms can have a mailbox core, but the form never asks whether a mailbox key is involved. Ask the key shop.

### Next

Settle the four decisions, then draw the missing states in the Figma copy, starting with student search.

## 2026-12-28: going through the four decisions with Ameer

1. **Locked out: decided.** The desk lends a spare key with a return deadline. No key shop request is created.
   - Students are told to try their RA first, if one is available. That step happens outside KeyTrack, so the app only shows it as an instruction.
   - **To confirm with Housing:** the return limit. Ameer recalls 36 hours but is not sure. Also what happens when a loan is not returned in time.
   - Design to do: "Tell the student" text and a "Check out spare key" button for this choice on FD-02, and the RA instruction in the student app.
2. **Finding the student: decided.** One search box on FD-02 that accepts a name or student ID.
   - Results show name, room and the last 4 digits of the ID, so students with the same name can be told apart.
   - A name does not prove who someone is, so the screen reminds the desk to check identity before lending a key.
   - Design to do: draw the search states on FD-02, remove "Wiscard scanned" there and "Scan Wiscard" on FD-01.
3. **Emergency on FD-01: decided.** A red Emergency tag sits beside the real status and stays until the key is picked up. Emergencies are sorted to the top of the list.
   - Design to do: update the FD-01 table (Priya N., room 109, shows only "Emergency" now).
4. **What counts as an emergency: working rule from Ameer.** Both the student's own key and the loaner (spare) key are missing. Anything less is not an emergency.
   - Design to do: replace the FD-02 example ("needs access tonight, for example for medication") with this rule. Proposed: suggest Emergency when a key is lost and no spare is available, with the desk making the final choice.
   - Until after-hours handling is known, the switch says "Moves this request to the top of the key shop's queue" and does not promise an immediate alert (proposed).
   - **To ask the key shop:** who the desk contacts after hours or on a weekend, and whether anything else counts, such as a broken lock.

**Next:** draw the agreed changes in the Figma copy, starting with student search on FD-02.

5. **Broken key: rule from Ameer.** Covers a bent key, a key that does not work, and a key fob that does not work. The student can borrow a loaner key, and the desk alerts the key shop to pick up the broken key for repair.
   - Proposed: merge "Broken key" and "Key not working" on FD-02 into one choice with those three reasons.
   - Open: this has no lock change, so steps such as "Lock changed" may not fit. Proposed: the same kind of request with fewer steps.

## 2026-12-28: research before drawing

Limits: vendor products sit behind logins, so their features below come from public pages, not from using them. The design advice is mostly expert guidance and shopping research. None of it studied dorm keys, so it needs testing with our own users.

### UW-Madison rules found (confirm with Housing)

The UW Rules & Expectations page returned "Page not found" on 2026-12-28, although UW's Resident Guide still links to it. Items marked * come from search engine copies of that page, whose date is unknown.

- Loaner keys: 72 hours to return*, not 36. After that a lock change is requested, and $75 is charged if it goes ahead*.
- Two free loaner keys or House Fellow lockouts per semester, then $15 each*.
- Lost key: $75*. Bent or broken key: replaced free*.
- After hours: call the House Fellow duty phone*. "House Fellow" is UW's name for an RA.
- Emergency repairs include keys stuck in locks and room locks that do not work at all: contact a House Fellow or the hall desk ([maintenance page](https://www.housing.wisc.edu/undergraduate/services/maintenance/)). This is wider than the working emergency rule above.
- Student staff use a system called KeyWatcher for work keys ([staff handbook 2026-27](https://www.housing.wisc.edu/wp-content/uploads/sites/168/2026/08/Residence-Life-Supplemental-Handbook-2026-2027.pdf), pages 4 to 6). Ask whether desk loaners are in it too.

### What others do, and what we take from it

| Source | What it shows | For KeyTrack |
| --- | --- | --- |
| [StarRez Front Desk](https://starrez.com/features/front-desk) (vendor claims) | Tracks who has loaner keys, sends return reminders, scans an ID to bring up the student | Closest product. UW already uses StarRez, so ask why the desk does not use this part. |
| [Northwestern](https://northwestern.edu/living/services/keys.html), [UNC Charlotte](https://housing.charlotte.edu/node/26) | 24 hour loans, set fees, and a lock change that cannot be stopped once started | Show the return time and any charge before confirming. Ask "are you sure it is lost?" early. |
| [NHS patient search](https://nhsd-proxy.openprescribing.net/services/national-care-records-service/guidance/find-patient) and [mix-up case](https://pcse.england.nhs.uk/help/patient-registrations/confusions) | Staff pick from a list, and wrong picks happen when details match | Show name, room and ID digits in every result |
| [GOV.UK confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages) | Reference number, what happens next and when, who to contact, a way to return | FD-03 has the number but not what happens next or when |
| [NN/g status trackers](https://www.nngroup.com/articles/status-tracker-progress-update/) | Tracker plus messages, newest update first, plain words, dated history, same status everywhere | Student tracker and desk view use the same words |
| [Baymard order tracking](https://baymard.com/research-articles/integrate-tracking-info) | 25% of tested shops did not reliably show an expected date | Show an expected date range, not only a status |
| [Boston service study](https://www.informs.org/News-Room/INFORMS-Releases/News-Releases/Show-Me-Don-t-Tell-Me-Operational-Transparency-Increases-Trust-Support-of-Government) | Seeing the work raised trust, but not when it showed poor service | Supports the main idea. Old, stuck requests need an explanation. |
| [Dartmouth](https://dartmouth.edu/fom/services/work_control/priority_codes.php), [Purdue](https://www.purdue.edu/operations/operations-maintenance/home/work-request-center/) | Written emergency definitions, and urgent cases go by phone | Show our rule beside the switch, and a phone number after hours |

### Test with users before building (proposed)

Three to five desk workers and three to five students, about 15 minutes each, using clickable Figma screens. Desk tasks: lend a key to a locked out student with no Wiscard, report a lost key, handle a bent key, pick the right one of two students with similar names. Student tasks: say what is happening with a request and when the key will be ready. Record whether they finish without help, wrong turns, and what they expected to see.

## 2026-12-28: new FD-02 screens drawn

Eight new frames on the Front Desk page of the Figma copy, below the existing screens. FD-01 to FD-07 were not changed. These are drafts for Ameer to review and for user testing, not approved for building.

| Screen | Node |
| --- | --- |
| FD-02a Find student: empty | `2050:842` |
| FD-02b Find student: results | `2050:1006` |
| FD-02c Find student: no match | `2050:1177` |
| FD-02d Student already has a request | `2050:1337` |
| FD-02e Lost key | `2051:858` |
| FD-02f Lost key, no spare left | `2051:1010` |
| FD-02g Locked out | `2051:1164` |
| FD-02h Broken key | `2051:1315` |

- Design choices to check with Ameer: three issue choices instead of four, broken key reasons as a second question, Emergency switched on as a suggestion when no spare is left, "Check their ID" beside the student.
- Accessibility changes in these frames: darker input outlines, and form text at 14px or larger. The sidebar and policy card still use the original small text.
- Unconfirmed rules used as sample text, with a note under each screen: 72 hour loan, 2 free loans, late charge, 3 to 7 days, and how broken keys are picked up.
- Not drawn yet: loading and error states, the FD-01 emergency tag, FD-03 changes, and clickable links between screens for testing.

## 2026-12-29: FD-02 screens linked for testing

- FD-02a to FD-02h are now a clickable Figma prototype with four starting points: find a student and report, no match, already has a request, no spare key left.
- Clicked through in the browser: search, choose Alex Chen in 305, switch between lost, broken and locked out, then send a lost key request to FD-03.
- Typing is simulated: clicking the search box shows the results.
- Only the lost key request ends on a confirmation, and it is the old FD-03 (four issue choices, "Wiscard scanned", "Alex was emailed"). The final buttons for locked out, broken key and emergency do nothing yet, nor do the two buttons on FD-02d.
- Choosing the wrong Alex Chen (212) does nothing, so the person running the test should note it as a wrong pick.
- **Next:** draw a matching confirmation for each case, then test with desk workers.

### Confirmation screens added (2026-12-29)

Replaces the note above about missing endings. All four were clicked through and work.

| Screen | Node |
| --- | --- |
| FD-03a Lost key sent | `2061:874` |
| FD-03b Emergency sent | `2061:1071` |
| FD-03c Spare key lent | `2061:1250` |
| FD-03d Broken key pickup requested | `2061:1427` |

- Each says what was done and what happens next. The dialog background is solid, so the form no longer shows through.
- Left out "Print receipt" and "Alex was emailed". "Back to Home" is the main button and opens the original FD-01, which has no links onward and does not show the new request.
- The original FD-03 is unchanged and no longer part of the prototype.
- Still not linked: the two buttons on FD-02d, and choosing the wrong Alex Chen.
- **FD-07 Policy conflicts with the new screens.** It says a lockout spare is due back the same day (new screens: 72 hours, unconfirmed), describes an emergency as needing the room tonight, and tells the desk to scan the Wiscard. It also says Lowell uses key cards, not metal keys, with new cards made in StarRez, which the New request form does not cover.
- FD-07 already has an after-hours step: call the on-call number posted at the desk.
- **Next:** test with desk workers, confirm the loan limit with Housing, then update FD-07 and FD-01.

### Decision: build without user testing first (2026-12-29)

- **Decided by Ameer:** skip user testing for now. It is winter break, so desk workers and students are away. Build from the current designs, and use feedback after release for updates and regular checks.
- FD-02a to FD-02h and FD-03a to FD-03d are the designs to build from for Stage 1. This replaces the "not approved for building" notes above.
- **Risk accepted:** wording and flow problems may only show up after release. To keep changes cheap, the loan limit, free loan count and fees should be settings, not fixed in the code.
- The test plan and prototype stay here for when people are back.
- **Still to draw for Stage 1:** the FD-01 emergency tag and matching list, plus loading, error and required-field states.

### Halls covered, without Lowell (2026-12-29)

- **Decided by Ameer:** leave Lowell out for now and cover the rest of the halls.
- Hall names and desks below come from UW Housing's public pages, read 2026-12-29: [residence halls](https://www.housing.wisc.edu/undergraduate/residence-halls/) and [hall desks](https://www.housing.wisc.edu/undergraduate/services/desks/).

| Desk | Halls served |
| --- | --- |
| Carson Gulley Center | Adams, Slichter, Tripp |
| Chadbourne | Barnard, Chadbourne |
| Dejope | Bradley, Dejope, Phillips |
| Frank Holt Center | Cole, Humphrey, Jorns, Kronshage, Leopold, Sullivan |
| Ogg | Ogg |
| Sellery | Merit, Sellery |
| Smith | Smith |
| Waters | Waters |
| Witte | Witte |

- That is 9 desks and 20 halls. Humphrey and Jorns are on the desk page but not on the main hall list.
- **Finding:** one desk can serve several halls, so "desk workers see their own hall" does not fit. Proposed: a desk worker belongs to a desk and sees every hall it serves. This needs a `desks` table, with `desk_id` on halls and on desk workers' profiles.
- **Design effect:** search says "Search students in Ogg Hall", which only works for a desk with one hall. Other desks need their desk name there, and the hall name in each result.
- **Unconfirmed:** whether all 20 halls use metal keys. The pages read do not say; only Lowell is known to differ, from FD-07.
- FD-07 still has a Lowell tab and note to remove.

### Decision: desk workers see every hall their desk serves (2026-12-29)

- **Decided by Ameer.** Access follows the desk, not a single hall. This replaces "Desk workers see their own hall" in `CLAUDE.md`.
- **For the Database session (proposed, not built):** add a `desks` table, put `desk_id` on `halls`, and use `desk_id` instead of `hall_id` on desk workers' profiles.
- **For the screens:** name the desk in the search box and Home title, and show the hall with every room. The Ogg screens still work as the example, since that desk serves only Ogg.
- A second example with several halls, such as Chadbourne, should be drawn with FD-01 to check that hall names fit.

### Screen effects of the approved table design (2026-12-29)

Source: `docs/log/database.md`. It replaces the one `desk_id` per profile proposed above. Nothing is drawn yet.

- **Desk switcher, all staff desk screens:** a worker can cover several desks and picks the one they are at now. Proposed: show the current desk by name, and let it be changed only if the worker covers more than one.
- **New state, FD-02i Student already has a spare:** one spare at a time per student. Before lending another, the desk marks the first one returned or missing. This applies to lost key, broken key and locked out.
- **Open for Ameer:** if a student's own key is lost and their spare is marked missing, but the room has another spare, is that an emergency? The working rule says yes (both keys missing), while FD-02f suggests Emergency only when no spare is left.
- **Next:** draw both along with FD-01.

### Home, desk switcher and spare already out drawn (2026-12-29)

Seven new screens, linked into the prototype. The main paths were clicked through and work. The original FD-01 is unchanged.

| Screen | Node |
| --- | --- |
| FD-01a Home, Ogg | `2073:890` |
| FD-01b Home, Ogg, desk menu open | `2073:1192` |
| FD-01c Home, Chadbourne (two halls) | `2073:1503` |
| FD-01d Home, Chadbourne, desk menu open | `2073:1791` |
| FD-02i Student already has a spare | `2073:2088` |
| FD-02j First spare checked in | `2073:2226` |
| FD-02k First spare marked missing | `2073:2364` |

- **Home:** Emergency is a red tag beside the real status. Order: emergencies, then ready for pickup and key found, then longest wait. "Scan Wiscard" is removed. Small gray text is darker so it is easier to read.
- **Room column:** a desk with one hall shows the room number. A desk with several shows hall and room ("Barnard 305").
- **Desk switcher:** on Home only. Workers with one desk do not see it.
- **Spare already out:** "Lend spare key" stays off until the first spare is marked returned or missing. Both can be undone, so the server needs a way to reverse them.
- **Prototype limits:** New key request on the Chadbourne Home opens the Ogg form. Home does not show the request just sent. Request rows, Hand out, See all, Spares and Policy are not linked.
- **Open for Ameer:** what should the desk do if both the student's key and their spare are locked in the room? The spare is neither returned nor missing. The screen says to ask their House Fellow, which is a guess.
- **Still open:** the emergency case with another spare left (see above).
- **Next for Stage 1:** loading, error and required-field states, then FD-07.

### Screen effects of whole-room key changes (2026-12-29)

Source: last entry in `docs/log/database.md`. A core change gives every resident of the room a new key and replaces the room's spares. Nothing is redrawn yet.

**Stage 1 screens to change**
- **FD-02e, FD-02f, FD-03a, FD-03b (lost key):** tell the student that roommates need new keys too, and that everyone's old keys stop working when the lock is changed.
- **FD-02d (already has a request):** needs a roommate version, such as "This room already has an open lost key request". It may be under another student's name. The desk can see that name but should not tell the roommate who lost the key.

**Later screens**
- **FD-01 Home:** a room can be partly picked up, so its row needs a count such as "1 of 2 picked up".
- **FD-05 Hand out key (Stage 4):** one line per resident, with new key picked up and old key returned. Three parts of the current screen are wrong: the Wiscard scan, "This closes the request" after one student, and "Puts the spare back in the drawer", since old spares no longer fit the lock.
- **Key shop:** no pickup count.
- **Student app (Stage 3):** roommates see that their lock is changing, not who lost the key.

**Gaps found while checking**
- **Between the lock change and pickup, old keys and any loaned spare stop working.** A roommate who was not told is locked out. They need notice before the change, and the new keys should be at the desk by then.
- **Locked out after a lock change:** if new keys are waiting, the desk should hand one out, not lend a spare. The form needs to say so.
- **Open for Ameer:** do the new keys reach the desk before or after the lock is changed, and who tells the roommates today?

### Screen effects of paired spares (2026-12-29)

Source: last entry in `docs/log/database.md`. Each spare is paired with one resident's own key, and a student can only borrow their own spare. Nothing is redrawn yet.

- **Closed by this rule (Ameer):** a lost own key plus a missing spare is an emergency, even if a roommate's spare is in. The question about "another spare left" no longer applies.
- **FD-02e, FD-02g, FD-02h:** replace the "Spare key" dropdown with plain text, such as "Alex's spare: #3". There is nothing to choose.
- **FD-02f:** change "No spare key left for Ogg 305" to say that Alex's own spare is missing. If a roommate's spare is in, say it cannot be lent.
- **FD-02i:** the spare that is out must be the student's own, so #3, not #2.
- **FD-02j (returned):** the desk lends the same spare again. "Now you can lend another one" is wrong.
- **FD-02k (missing):** wrong as drawn. There is no other spare to lend, so "Lend spare key" must stay off. If their own key is lost too, the next step is Lost key with Emergency suggested.
- **FD-03a, FD-03c, FD-03d:** #3 is right if Ogg 305 is a double and Alex has key #1. Use that everywhere.
- **FD-05:** its sample spare #2 only fits a single room, if singles pair 1-2. The rule does not mention singles.
- **Open for Ameer:** (1) a student is locked out, their own key is inside the room, and their spare is missing: what does the desk do? It is not an emergency under the rule, but there is nothing to lend. (2) Do single rooms have keys 1-2?
- **Next:** one update pass on the Stage 1 screens for both paired spares and whole-room key changes.

### Stage 1 screens updated for the key rules (2026-12-29)

Covers the two "Screen effects" lists above (paired spares and whole-room key changes). FD-02e to FD-02l and FD-03a to FD-03d now match the rules.

- **Spare key:** fixed text ("Alex's spare key: Spare #3"), no dropdown. Same number on every screen.
- **FD-02f, renamed "Lost key, spare missing":** Emergency is suggested because both of Alex's keys are missing. It says a roommate's spare cannot be lent.
- **Lost key and emergency text:** all old keys and spares for the room stop working when the lock is changed, and everyone in the room gets a new key from the desk.
- **FD-02j:** the same spare is lent again. **FD-02k:** no loan is possible; the way forward is "Report a lost key", which opens FD-02f.
- **New, FD-02l Roommate already reported a lost key (`2080:971`):** appears after choosing Lost key. The desk can lend the student's own spare or view the request, and is reminded not to say who reported it. Its two buttons are not linked yet.
- **Fixed:** the disabled "Lend spare key" button on FD-02i and FD-02k was still clickable in the prototype.
- **For the Database session:** a roommate's lost key loan attaches to the room's existing request. If that roommate's spare is also missing, the existing request needs to become an emergency. That case is not drawn.
- **Still guesses:** asking the House Fellow when a key or spare is inside the room, and new keys arriving at the desk around the time of the lock change.
- **Not changed yet:** FD-01 pickup count, FD-05, FD-07.
- **Next for Stage 1:** loading, error and required-field states, then FD-07.

### New request states drawn in Superdesign (2026-12-30)

Ameer asked to try Superdesign for the next screen, and to use its look on the other pages if it is better. Waiting for Ameer's review; nothing in Figma changed.

- **Canvas:** https://superdesign.dev/teams/109304b8-1663-467a-a70f-50221ddd3cca/projects/8280d93b-d1fa-4237-b5bf-1f8cc25a8d3a (project "KeyTrack front desk", draft `753430f1-9389-4fd7-8670-54e75b4456de`, version 2). Buttons at the top of the draft switch between states.
- **States, using the Broken key form:** missing information, sending, could not send, and student list loading.
- **How it was made:** Gemini 3.1 Pro made version 1 (21.5 credits), using screenshots of FD-01a and FD-02e. Version 2 is hand-corrected: version 1 showed both error messages at once, was taller than the screen, and greyed out choices that should work.
- **Error rule:** say what is missing at the top with a link to the field, mark the field with an outline, icon and words, and keep everything already filled in. After a failed send, the main button becomes "Try again".
- **Better than the Figma look:** plain white cards with a light shadow are easier to read, follow-up questions are indented under their choice, and the main buttons sit under a line at the bottom of the card.
- **Not better:** layout, colors, sidebar and side cards are nearly the same, because it was told to match them.
- **Recommendation:** keep the Figma layouts, and bring over the white cards, indented follow-up, button line and error states. White cards would replace the frosted glass style named in `CLAUDE.md`, so that is Ameer's decision.
- **Checked:** all four states at 1280 x 832 fit without scrolling, and the error link goes to the right field. Not checked: screen reader, keyboard use, smaller windows.
- **Working files:** outside the repo, in the sessions' shared notes folder under `superdesign/`.
- **Next:** Ameer's decision, then add the states to Figma, then FD-07.

### Single rooms (2026-12-30)

Ameer answered, through the Documents session: a single room has the same key set as a double, so keys 1 to 4, paired 1-3 and 2-4. This closes the open question about singles.

- **FD-05:** its sample spare #2 is wrong for any room. Use #3 or #4 when that screen is redrawn (Stage 4).
- **Stage 1 screens:** no change, they already use spare #3.
- **Still open:** which pair the one resident of a single room holds.

### Staying in Figma; New request states drawn there (2026-12-30)

- **Decided (Ameer):** stay in Figma. Superdesign is a separate design app, not only a helper for tidying UI, so it is not used further. The frosted glass style stays. The white card idea above is dropped.
- **Drawn in Figma, existing style:** FD-02m Something is missing (`2086:1517`), FD-02n Sending (`2086:1674`), FD-02o Could not send (`2086:1820`), FD-02p Searching for a student (`2086:1971`).
- **Error rule kept:** say what is missing at the top, mark the field with an outline, icon and words, keep everything already filled in. After a failed send the main button becomes "Try again".
- **Links:** Sending now plays between FD-02h and FD-03d, and Searching between FD-02a and FD-02b. New starting points: Test 8 (Something is missing) and Test 9 (Could not send). All clicked through and working.
- **Limits:** Sending is drawn for Broken key only; the other forms use the same pattern. The link in the "One thing is missing" message does nothing in the prototype; in the app it moves to the field.
- **Next for Stage 1:** FD-07 policy update.

### Unreturned spares and the cancel deadline: screens checked (2026-12-30)

Source: `docs/log/database.md`, "creating a request". Checked by reading the screens. Nothing redrawn.

**The two rules**
- A spare that is not returned can lead to a lock change, once the grace period ends (72 hours after the return time for now).
- The physical lock change is the deadline. Before it, a found key or returned spare cancels the request at no charge. After it, nothing can be cancelled.

**Front desk**
- **FD-06 Spare keys:** an overdue row only offers "Remind". It also needs "Check in" (the student may be standing there), when the last reminder was sent, and "Ask for lock change", which stays off with its date until the grace period ends, such as "Available Dec 16, 4:00 PM".
- **New, confirm step for that button:** everyone in the room gets a new key, no spare can be lent, and returning the spare before the lock is changed cancels it without a charge.
- **New, FD-06 after asking:** the row shows that a lock change was requested. Checking the spare in must say whether the request was cancelled or it is too late.
- **FD-06 and FD-04 sample data:** spares #1 and #2 are wrong. Keys 1 and 2 are never spares.
- **FD-07 Policy:** Locked out needs the grace period and the lock change. No screen states the cancel deadline.

**Key shop**
- **KS-05, KS-06:** the text only covers "The student found their key". It needs a version for a returned spare.
- **KS-06:** needs a stop once the lock is changed: "The lock is already changed, so this cannot be rolled back." The records steps themselves fit the rule.
- **KS-01, KS-02:** need a "Spare not returned" reason, so the key shop knows which key is missing.
- **KS-08:** already fits. It removes Ogg 214 from the day's installs when the key is found.

**Student app**
- **Key Found (`107:2003`, `106:2032`, `218:809`):** never says whether the request is cancelled or if there is a charge. It needs two endings: before the lock change, "Your request is cancelled. You will not be charged"; after it, "Your lock was already changed. Your old key no longer works. Pick up your new key at the desk."
- **Key Found asks for photos of both sides of the key.** The photo would show the stamped code, and the tables have no place for photos. Suggestion: no photos; the student brings the key to the desk, who checks it.
- **FAQ, found my key (`112:1490`):** right about the old key, but does not mention the cancel or charge rule.
- **Policy (`66:1254`):** shows a $50 fee. Fees must stay "$XX" until Housing confirms them.
- **New:** the student needs to see an overdue spare, the date the lock change becomes possible, and that returning it stops the change.

**Closed:** in a single room the resident holds key 1 and borrows spare 3 (Ameer, recorded in the database log).

**Open for Ameer**
- Should Key Found drop the photos and have the desk check the key?
- Who is charged for a lock change caused by an unreturned spare, and is the fee the same as for a lost key?

**When:** FD-07 now, as part of Stage 1. FD-06 with the lend and return work. Key shop screens in Stage 2, student screens in Stage 3, roll back in Stage 5.

### Found keys: photos and a desk check (2026-12-30)

- **Decided (Ameer):** keep the photo uploads on the student's Key Found page, and the desk also checks the real key. This replaces the "no photos" suggestion in the entry above.
- **Student app, Key Found (Stage 3):** the photo steps stay. Add "Bring the key to your front desk so they can check it", and the two endings (before and after the lock change).
- **Front desk (with roll back):** needs a "Check found key" step showing the photos beside the code on record. Not drawn yet.
- **Needed for the photos:** they show the stamped code, so they need private storage. Suggestion: only the student who uploaded them, the desk and the key shop can see them, and they are deleted once the request closes. The database has no place for photos yet.
- **Demo:** sample photos only, never a real key.
- **Open for Ameer:** who can see the photos and how long they are kept; whether the student's report pauses the key shop's work before the desk has checked the key (suggestion: yes).

- **Decided (Ameer, 2026-12-30):** found key photos are deleted once the request closes, whether it was cancelled or the new keys were picked up. The Key Found page should tell the student this.
- **Still open:** who can see the photos before then (suggestion: the student who uploaded them, the desk and the key shop), and whether the student's report pauses the key shop's work.

### Desk policy page updated (2026-12-30)

- **New frame FD-07a Key policy (`2095:970`).** The original FD-07 is unchanged. Build from FD-07a.
- **Six cards:** Lost key, Broken key, Locked out, Emergency, Spare not returned, Key found or spare returned. Fees moved to the yellow strip at the bottom and stay "$XX".
- **Removed:** Wiscard scanning, the Lowell tab and note, the old medication example for emergencies, and the late fee line, which nobody has confirmed.
- **Links:** Policy in the sidebar and the policy card on the New request screens now open it, except on the Sending screen and the FD-03 confirmations. Clicked through from Home and from New request: working.
- **Not linked:** the Chadbourne tab. The rules are the same for every hall as far as we know, so ask Housing whether tabs by hall are needed.
- **Unconfirmed, noted under the frame:** 72 hours, same-day return, 3 to 7 days, after-hours contact, fees, and who pays when a spare is not returned.
- **Stage 1 desk screens:** the planned set is drawn. Next is FD-06 Spare keys, for the lend and return work.

### Who pays when a spare is not returned (2026-12-30)

- **Decided by Ameer:** the student who borrowed the spare pays for the lock change, not the roommates. This answers the first half of the question in "Unreturned spares and the cancel deadline".
- **FD-07a:** added as step 4 on the "Spare not returned" card, and the note under the frame now lists it as something to confirm with Housing.
- **Still open, for Housing:** whether they agree, and whether the fee is the same as for a lost key.

### Spare keys page drawn (2026-12-30)

Ten new frames on the Front Desk page. The original FD-06 is unchanged. Build from these.

| Frame | Shows |
| --- | --- |
| FD-06a `2103:982` | One overdue spare on top, the other spares below |
| FD-06b `2103:1246` | Reminder sent: the button turns off and the time is updated |
| FD-06c `2103:1510` | Check in pop-up: take the spare, check the code, put it back |
| FD-06d `2103:1774` | Spare checked in, with Undo |
| FD-06e `2103:1925` | 72 hours have passed: "Ask for lock change" turns on |
| FD-06f `2103:2189` | Pop-up before sending: new keys for all, the borrower pays, no spare until then |
| FD-06g `2103:2453` | Lock change requested |
| FD-06h `2103:2713` | Check in pop-up when a lock change is already requested |
| FD-06i `2103:2973` | Returned in time: lock change cancelled, no charge |
| FD-06j `2103:3124` | Returned too late: the spare no longer works, the borrower is charged |

- **Overdue spares have their own card,** because they need three buttons and a date. The All, Overdue and Due today tabs are gone.
- **Sample spares are now #3 and #4,** and the rooms match Home.
- **FD-07a corrected:** it said a lockout spare is due back the same day, but the lending screen gives 72 hours. It now says "by the time shown on the loan". There are two separate periods: the loan length, and the 72 hours after the return time before a lock change.
- **Checked by clicking:** Home "See all", Remind, Check in, Cancel and Undo; Ask for lock change, close, Send, Check in and the cancelled result; Spares in the sidebar. FD-06j was viewed only: nothing links to it, so open it from Test 12.
- **Starting points:** Tests 10, 11 and 12.
- **Prototype limits:** the Check in buttons on the three lower rows are not linked. Spares is not linked on Chadbourne's Home, Sending or the FD-03 screens. Check in on FD-06e leads to the Dec 14 version of the pop-up.
- **Needed from the database:** when each reminder was sent and by whom; a return function that also cancels the open lock change, or refuses to once the lock is changed; the charge.
- **Not drawn:** a page with no spares out, several overdue spares, and "Check found key" for Ogg 214.
- **Open for Ameer:** if a student says the spare is lost, can the desk ask for the lock change right away? Suggestion: yes. The database refuses it before the 72 hours end today.

### Screen changes needed for the lending functions (2026-12-30)

Source: a message from the Database session and the last entry in `docs/log/database.md`. Nothing redrawn yet.

- **FD-02l, roommate already reported a lost key:** adding this student's lost key is its own action on the room's request, with an optional note and an optional spare. It needs a version for when this student's own key and spare are both gone: "This is now an emergency". The database sets it by itself (decided by Ameer, recorded in the database log).
- **FD-02g, FD-02j, locked out:** the free loan count never blocks lending. Still to draw: the version after the free loans are used, with "$XX" and the lend button on.
- **FD-02k, spare marked missing:** shows an Undo button, but only an admin can undo "missing" in the database today. Either the button goes, or the database allows a quick undo.
- **FD-06, Spare keys:** has no way to say the student lost the spare. It needs an "It is missing" action, which marks the spare missing. What follows depends on the open 72-hour question.
- **Error states to write:** already reported, already missing, spare already out, no spare, no open request.

### Lost spares skip the 72 hours (2026-12-30)

- **Decided by Ameer** (relayed by the Database session, which first sent the opposite and then corrected itself): once the desk marks a borrowed spare missing, "Ask for lock change" is available at once. The 72-hour wait only applies while the spare may still come back. This closes the open question in "Spare keys page drawn".
- **FD-06:** still to add: "It is missing" on an overdue spare, which turns on "Ask for lock change" right away.

### Return functions built: effect on the screens (2026-12-30)

Source: a message from the Database session. Nothing redrawn.

- **Undo after a normal check in (FD-06d):** fits, but only works for 15 minutes, so the button must go away after that. FD-06i and FD-06j have no Undo, which is right.
- **Undo on "marked missing" (FD-02k):** the desk can now do this, so the button stays. Exception: once a lock change was requested for that spare, the desk checks it in instead.
- **New screen needed:** the spare comes back in time, but the lock change goes on because a roommate's key is also missing. Suggested text: "Spare #3 checked in. The lock change continues because another key to this room is missing."
- **Remind:** only records the time. No email goes out until Stage 3, so the desk contacts the student themselves. The wording must not promise an email.
- **Emergency flag:** undoing "missing" does not remove it, and nobody can remove it yet.

### Desk screens updated for the lending and return rules (2026-12-30)

Asked for by Ameer. Checked against the messages and rules in `supabase/migrations/`.

| Frame | Change |
| --- | --- |
| FD-06a, b, c, e, f | New button "It is missing" |
| FD-06d | Says a check in can be undone for 15 minutes |
| FD-06g, h | Says the lock change goes on if another key to the room is missing |
| FD-06k `2109:1032` | New: spare marked missing, "Ask for lock change" on at once, Undo |
| FD-06l `2109:1177` | New: spare is back, but the lock change continues |
| FD-02k | Points to Spare keys for the lock change |
| FD-02l `2080:971` | Now a form: "Add lost key" to the room's request, with an optional spare and note |
| FD-02q `2109:1330` | New: lost key added |
| FD-02r `2109:1472` | New: this student's spare is missing too, so it becomes an emergency |
| FD-02s `2109:1619` | New: request is now an emergency |
| FD-02t `2109:1805` | New: third lockout loan, "$XX", lending stays on |
| FD-07a | "Spare not returned" step 2: right away if lost, otherwise after 72 hours |
| FD-08 `2109:1944` | New sheet: wording for the 20 database errors a worker can see. The other two are prevented by the form |

- **Checked by clicking:** It is missing, Undo, Ask, Send; Add lost key to Home; Add as emergency to Start another; the paid loan to Spare key lent. FD-06l was viewed only (Test 13).
- **Starting points:** Tests 13, 14 and 15.
- **Prototype limits:** asking for the lock change from FD-06k jumps to the Dec 16 screens. After a paid loan, the screen behind "Spare key lent" still says "First loan". View request is not linked. FD-02l and FD-02r are separate starting points, because the prototype cannot look up the spare.
- **Open for Ameer:** when the borrowed spare comes back in time but the lock change goes on for another missing key, does the borrower still pay? Suggestion: no, because their key came back. FD-06l does not mention a charge yet.
- **Next:** the desk screens for creating requests, lending and returning are ready to build.

### A spare returned in time is never charged (2027-01-01)

- **Decided by Ameer** (passed on by Planning and Documents, recorded in `docs/DECISIONS.md`): a borrower who returns the spare before the lock is changed pays nothing, even if the lock change goes on because a roommate's key is missing. Housing still has to confirm it. This closes the open question in the entry above.
- **Wording updated:** FD-06f, FD-06g, FD-06h, FD-06l, and step 4 of "Spare not returned" on FD-07a.
