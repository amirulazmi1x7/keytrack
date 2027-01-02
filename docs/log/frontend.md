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
