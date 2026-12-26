# Planning log

## 2026-12-26

- **Decided:** development database is local Supabase in Docker. Free, safe to reset, no account needed yet.
- **Decided:** email uses Resend, added when student notifications are built (Stage 3). Sending to real addresses needs a domain.
- **Open:** main stack. Recommended: Next.js, TypeScript, Tailwind, Supabase, Vercel. Main reason for Supabase: row-level rules fit three roles seeing different views of the same data. The alternative discussed was plain Postgres with our own backend.
- **Setup notes:** use Node 22 for this project (the default on this Mac is 20; current Supabase and Vitest packages need 22). Use TypeScript 6.0, because the Next.js lint tools do not support 7 yet.
- **Access rule notes:** row-level rules filter rows, not columns, so staff-only notes and any core codes need their own table. Status changes should go through one database function that checks the move and writes the event log. Only admins may change `role` and `hall_id`.
- **Changed:** installed four skills in `.claude/skills/` (`plan-phase`, `execute-phase`, `diagnose`, `verify`). Left out `commit-phase` because it merges and pushes to main.
- **Changed:** split work into one session per direction, with shared docs in `docs/`.
- **Next:** confirm the stack, then set up the app on a `setup` branch.

### App setup (branch `setup`)

- **Decided:** main stack confirmed by Ameer: Next.js, TypeScript, Tailwind, Supabase, Vercel. Tests: Vitest and Playwright.
- **Changed:** added the app skeleton: temporary start page, Inter, the colors from `CLAUDE.md` as Tailwind names, and a first rule in `src/lib/request-status.ts` (a found key can be reported until the new key is picked up).
- **Kept:** the Next.js 16 default caching settings (`cacheComponents`, `partialPrefetching`), because its docs say they become standard in the next major version. Data is loaded fresh unless we choose to cache it.
- **Checked:** lint, type check, build, 8 unit test cases and 1 browser test pass. The dev server opens in the app's browser pane.
- **Note:** `.claude/launch.json` points at Homebrew's Node 22 on Ameer's Mac, because macOS blocks shell scripts from reading Documents there.
- **Not done:** nothing is pushed or merged. No database, tables or logins yet.
- **Next:** Database session: design the five Stage 1 tables with Ameer, then start local Supabase. Frontend session: shared staff layout. One at a time when changing code.
