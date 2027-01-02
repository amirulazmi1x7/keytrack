# Decisions

Kept up to date by the Documents session. "Before 2026-12-26" means the decision was already in `CLAUDE.md` with no date recorded. A dash means the sources don't record it.

## Settled

| Date | Decision | Why | Alternatives |
| --- | --- | --- | --- |
| 2027-01-01 | KeyTrack stores only the packet number, not lock core or fob codes | The codes are sensitive, and the key shop keeps them in its own systems | Store the codes, visible to the key shop only |
| 2027-01-01 | A broken key request goes through four steps: Sent, Received, Ready for pickup, Picked up | It has no scheduling, records or lock change | - |
| 2027-01-01 | The key shop stage is built in four parts: queue, status function and records table, request page, close out | Split where the database work starts | - |
| 2027-01-01 | The `/build-next` skill may commit each page that passes every check, on a feature branch. Pushing, merging and deploying still need Ameer's yes | Work can go on page by page without waiting | Asking before every commit |
| 2027-01-01 | The desk and the key shop can remove the Emergency tag when it no longer applies, and each removal is saved in the request's history. Not built yet | It can stop applying, such as when a missing spare turns up, and nobody can remove it today | Key shop only |
| 2027-01-01 | The desk Home lists are built right after the New request screen | Part of the New request plan Ameer approved, so a new request shows up on Home | Leaving them out of the plan |
| 2027-01-01 | Sidebar links sit in the middle of the page height on every page, including the student pages when they are built | Ameer's choice | Near the top, as the Figma staff frames still show |
| 2027-01-01 | If a borrower returns the spare in time but the lock still changes because a roommate's key is missing, the borrower pays nothing. Housing still has to confirm | Their key came back | - |
| 2026-12-30 | Students still upload photos of a found key, and the desk also checks the real key. The photos are deleted once the request closes | - | No photos, only the desk check |
| 2026-12-30 | A lost spare skips the grace period: when a student says they lost the borrowed spare, the desk marks it missing and can ask for the lock change at once. The grace period still applies while the spare may come back | Waiting only makes sense while the spare may come back | The grace period always applies |
| 2026-12-30 | A room's open request becomes an emergency when a roommate's own key and spare are both gone | - | - |
| 2026-12-30 | The student who borrowed a spare pays for the lock change when it is not returned. Their roommates do not pay. Housing still has to confirm | - | - |
| 2026-12-30 | A spare that is not returned leads to a lock change. The desk reminds the student daily, and can send the request to the key shop after a grace period. Ameer suggested 72 hours after the return time; it is a setting | - | - |
| 2026-12-30 | A request can be cancelled only until the physical lock change, with no charge to the student. The key shop undoes its records | - | Cancelling any time before pickup, as `CLAUDE.md` said then |
| 2026-12-30 | Requests have a third type, `spare_not_returned`. One open lock change per room covers it and lost keys | - | One open lost key request per room |
| 2026-12-30 | Design stays in Figma, with the frosted glass style. Superdesign is not used further | Superdesign is a separate design app, not only a helper for tidying UI | Plain white cards, as in the Superdesign draft |
| 2026-12-30 | A single room has the same key set as a double: keys 1 to 4, paired 1-3 and 2-4. The resident holds key 1 and borrows spare 3; keys 2 and 4 have no holder | That is how the key sets are in the system today | Keys 1 and 2 only |
| 2026-12-30 | The fake data file (`supabase/seed.sql`) is for local use only. The online demo needs its own passwords, kept out of the repo | The repo is public, so the demo password in the file is public too | - |
| 2026-12-30 | Demo data uses real desk and hall names from UW's public pages. People, room assignments, IDs, emails and codes are made up | - | - |
| 2026-12-30 | After every commit, Claude explains in a few plain sentences what changed and what it means for the app, with no quiz. Real decisions are still asked, kept short with a recommendation | Ameer has no time for lengthy questions | Asking one to three understanding questions after each commit (tried first, dropped the same day) |
| 2026-12-29 | Each spare is paired with one resident's own key (double: 1-3 and 2-4; triple and quad follow the same pattern). A student can only borrow their own spare, never a roommate's | - | Lending any spare for the room |
| 2026-12-29 | It is an emergency when a student's own key is lost and their own spare is missing, even if the room has other spares | They can't borrow a roommate's spare | Emergency only when no spare is left, as FD-02f suggests |
| 2026-12-29 | `keys` replaces `spare_keys` and lists every key to a room, own and spare | - | A table for spares only |
| 2026-12-29 | A core change gives every resident of the room a new key. The request closes when all of them have picked it up, and the desk records whether each old key came back | The first table design missed that the whole room swaps keys | A new key only for the student who lost one |
| 2026-12-29 | Only the desk sees how many residents have picked up. The key shop's work ends at "ready for pickup" | - | - |
| 2026-12-29 | KeyTrack stores the code stamped on the key, visible to the desk and key shop but not students. Lock core and fob codes were settled on 2027-01-01 | - | - |
| 2026-12-29 | One open lost key request per room until the lock is changed, and one open broken key request per student | - | One open request per student per issue type |
| 2026-12-29 | Two tables added: `room_key_sets` (Stage 1, now 13 tables) and `key_handouts` (Stage 2). Spare keys belong to a key set, so old spares are retired with the old code | A core change replaces the room's spares too | Spares linked to rooms |
| 2026-12-29 | Keep the free address keytrack-eta.vercel.app for now. Look at a domain again in Stage 3 | Resend needs a domain to email students, and email starts in Stage 3 | Buying a domain now |
| 2026-12-29 | The GitHub repo stays public. Check for private details before each push | - | Making it private |
| 2026-12-29 | Only admins change tables directly, and only places, people, keys and settings. Nobody, admins included, can directly change requests, history, notes or loans; those go through database functions | The functions check the rules and write the history | - |
| 2026-12-29 | New tables are private by default: nobody can read them through the app until access rules are written | - | - |
| 2026-12-29 | Stage 1 table design approved: 12 tables (now 13, see above), listed in the [database log](log/database.md). `record_updates` comes in Stage 2 and `messages` in Stage 5 | - | The data model sketch in `CLAUDE.md` |
| 2026-12-29 | A desk worker can cover several desks, listed in `staff_desks` | - | One desk per worker |
| 2026-12-29 | Mailbox locks are not recorded: no `has_mailbox_core` column | Some halls and rooms have mailboxes and some don't, and the locksmith usually changes both locks where both exist | A column on `rooms`, as in the sketch |
| 2026-12-29 | One spare key at a time per student. A spare marked missing doesn't block a new loan | - | - |
| 2026-12-29 | Desk workers see every hall their desk serves | One desk can serve several halls | Seeing only one hall, as `CLAUDE.md` said |
| 2026-12-29 | Lowell is left out for now. The first version covers the other 20 halls, served by 9 desks | - | Handling Lowell's key cards in the request form |
| 2026-12-29 | Put the start page online early, before logins exist | Learn the Vercel steps while the app is small and needs no database | Waiting until logins work |
| 2026-12-29 | Build without user testing first. Feedback after release goes into updates and regular checks | It is winter break, so desk workers and students are away | Testing with 3 to 5 desk workers and 3 to 5 students before building; the plan is kept for later |
| 2026-12-29 | Stage 1 desk screens are built from FD-02a to FD-02h and FD-03a to FD-03d in the Figma copy. Rules shown in them that Housing has not confirmed stay open. Later updated for the paired spare and whole-room key decisions, with FD-02i to FD-02p added. Ameer has not reviewed the update | - | The original FD-02 and FD-03 |
| 2026-12-28 | "Locked out" is a spare key loan with a return deadline and creates no key shop request. Students are told to try their RA first, outside KeyTrack | - | Sending it to the key shop like a lost key, as the Figma form does |
| 2026-12-28 | Broken key (bent, not working, or fob not working): the student can borrow a loaner key, and the desk alerts the key shop to pick up the broken key for repair | - | - |
| 2026-12-28 | The desk finds a student with one search box, by name or student ID. Results show name, room and the last 4 digits of the ID | Students with the same name can be told apart | The "Wiscard scanned" result in Figma |
| 2026-12-28 | Emergency shows as a red tag beside the real status until the key is picked up, sorted to the top of the desk's list | - | Showing it in place of the status, as Figma does now |
| 2026-12-26 | Main stack: Next.js, TypeScript, Tailwind, Supabase, Vercel, with Vitest and Playwright for tests | Supabase's row-level rules fit three roles seeing different views of the same data | Plain Postgres with our own backend |
| 2026-12-26 | Node 22, and TypeScript 6.0 for now | Current Supabase and Vitest packages need Node 22; the Next.js lint tools don't support TypeScript 7 yet | - |
| 2026-12-26 | Keep the Next.js 16 default caching settings; data loads fresh unless we choose to cache it | Its docs say they become standard in the next major version | - |
| 2026-12-26 | Development database is local Supabase in Docker | Free, safe to reset, no account needed yet | - |
| 2026-12-26 | Email uses Resend, added in Stage 3 with student notifications | - | Supabase SMTP |
| 2026-12-26 | Four project skills installed: `plan-phase`, `execute-phase`, `diagnose`, `verify` | - | `commit-phase`, left out because it merges and pushes to main |
| 2026-12-26 | One session per direction, with shared docs in `docs/` and one writer per file | Each session stays on its own topic | - |
| Before 2026-12-26 | Phase 1 is standalone: key shop staff update Keystone, StarRez, the spreadsheet and Lenel themselves, and tick each off in KeyTrack | - | Connecting to those systems now |
| Before 2026-12-26 | Integrations are Phase 2: read-only StarRez/TMA first, then writes, Lenel last | Lenel needs UW IT, licenses and a security review | - |
| Before 2026-12-26 | The public link uses fake data only, with demo logins per role | Real student data needs UW approval and a separate production setup | - |
| Before 2026-12-26 | No real Wiscard scanning in Phase 1: search or type the student ID | - | - |
| Before 2026-12-26 | Fees show as "$XX" for now | Housing has not confirmed amounts | - |
| Before 2026-12-26 | Each role sees only what it needs: students their own requests, desk workers their own hall (changed 2026-12-29 to every hall their desk serves) | - | - |
| Before 2026-12-26 | Every status change is written to an event log and triggers notifications | - | - |
| Before 2026-12-26 | Emergency is a flag on a request, not a status | - | - |
| Before 2026-12-26 | Core flows are built in the order listed in `CLAUDE.md`, starting with the desk creating a request | - | - |
| Before 2026-12-26 | Design follows the Figma copy linked in `CLAUDE.md`; the original graded file is never edited | - | - |
| Before 2026-12-26 | Visual style: Inter, brand red `#b21e2a`, red sidebar with icon nav, frosted glass on large cards | - | - |
| Before 2026-12-26 | Build step by step: plan before coding, small commits, one feature per branch | Ameer wants to understand each piece | Generating the whole app at once |

## Open

| Question | Options | Needed by | Waiting on |
| --- | --- | --- | --- |
| Whether Vercel previews share the demo database at first | Recommended: yes, since its data is fake. Branches with new tables won't work in preview until those tables reach the demo database | First hosted database | Ameer |
| Whether Housing agrees that the student who borrowed an unreturned spare pays for the lock change, and whether the fee is the same as for a lost key | - | Not recorded | Housing |
| Whether the "3 to 7 days" shown on the screens is right | - | Not recorded | Housing |
| Whether any key rules differ by hall | The policy page (FD-07a) assumes they are the same everywhere | Not recorded | Housing |
| Whether Housing agrees that the borrower pays nothing when their spare comes back in time but the lock still changes because a roommate's key is missing | - | Not recorded | Housing |
| Who can see the found key photos before the request closes | Only that student, the desk and the key shop (suggested by Product design: they show the code stamped on the key) | Stage 3 | Ameer |
| Whether a student's found key report pauses the key shop's work before the desk checks the key | Yes (suggested by Product design) | Stage 3 | Ameer |
| What counts as an emergency | Working rule from Ameer: both the student's own key and the loaner key are missing. To confirm: whether anything else counts, such as a broken lock. UW's maintenance page has a wider list of emergency repairs | Not recorded | Key shop |
| Whether new keys reach the desk before or after a lock change, and who tells the roommates | Old keys stop working once the lock is changed, so roommates need notice | Not recorded | Ameer |
| What the desk does when a student is locked out with no spare to lend: their own key is in the room, and their spare is in there too or missing | For both keys inside, FD-02i says to ask their House Fellow, which is a guess | Not recorded | Ameer |
| Which demo logins visitors to the online demo get | Student, desk and key shop only, with admin kept private (proposed by Operations and Database) | Before the online database is set up | Ameer |
| Who the desk contacts after hours or on a weekend | FD-07 says to call the on-call number posted at the desk. To confirm | Not recorded | Key shop |
| Lockout loan limit, and whether Housing agrees with the lock change after a grace period | Same day (original policy screen FD-07), 36 hours (Ameer's recollection) or 72 hours (undated copies of UW's rules page). None is confirmed. Recommended: keep the limit, the free loan count and fees as settings that are easy to change | Not recorded | Housing |
| Whether all 20 halls use metal keys | - | Not recorded | Housing or key shop |
| Whether the request form asks about mailbox keys | The Stage 1 tables don't record mailbox locks | Not recorded | Key shop |
| Real fee amounts | Copies of UW's rules page list amounts, not confirmed. The app keeps "$XX" | Not recorded | Housing |

Setup and access rule notes that are not decisions yet are in the [planning log](log/planning.md).
