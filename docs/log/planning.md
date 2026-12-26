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
