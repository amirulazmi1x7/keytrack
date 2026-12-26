# Decisions

Kept up to date by the Documents session. "Before 2026-12-26" means the decision was already in `CLAUDE.md` with no date recorded. A dash means the sources don't record it.

## Settled

| Date | Decision | Why | Alternatives |
| --- | --- | --- | --- |
| 2026-12-26 | Development database is local Supabase in Docker | Free, safe to reset, no account needed yet | - |
| 2026-12-26 | Email uses Resend, added in Stage 3 with student notifications | - | Supabase SMTP |
| 2026-12-26 | Four project skills installed: `plan-phase`, `execute-phase`, `diagnose`, `verify` | - | `commit-phase`, left out because it merges and pushes to main |
| 2026-12-26 | One session per direction, with shared docs in `docs/` and one writer per file | Each session stays on its own topic | - |
| Before 2026-12-26 | Phase 1 is standalone: key shop staff update Keystone, StarRez, the spreadsheet and Lenel themselves, and tick each off in KeyTrack | - | Connecting to those systems now |
| Before 2026-12-26 | Integrations are Phase 2: read-only StarRez/TMA first, then writes, Lenel last | Lenel needs UW IT, licenses and a security review | - |
| Before 2026-12-26 | The public link uses fake data only, with demo logins per role | Real student data needs UW approval and a separate production setup | - |
| Before 2026-12-26 | No real Wiscard scanning in Phase 1: search or type the student ID | - | - |
| Before 2026-12-26 | Fees show as "$XX" for now | Housing has not confirmed amounts | - |
| Before 2026-12-26 | Each role sees only what it needs: students their own requests, desk workers their own hall | - | - |
| Before 2026-12-26 | Every status change is written to an event log and triggers notifications | - | - |
| Before 2026-12-26 | Emergency is a flag on a request, not a status | - | - |
| Before 2026-12-26 | Core flows are built in the order listed in `CLAUDE.md`, starting with the desk creating a request | - | - |
| Before 2026-12-26 | Design follows the Figma copy linked in `CLAUDE.md`; the original graded file is never edited | - | - |
| Before 2026-12-26 | Visual style: Inter, brand red `#b21e2a`, red sidebar with icon nav, frosted glass on large cards | - | - |
| Before 2026-12-26 | Build step by step: plan before coding, small commits, one feature per branch | Ameer wants to understand each piece | Generating the whole app at once |

## Open

| Question | Options | Needed by | Waiting on |
| --- | --- | --- | --- |
| Main stack | Recommended: Next.js, TypeScript, Tailwind, Supabase, Vercel. Supabase's row-level rules fit three roles seeing different views of the same data. Alternative discussed: plain Postgres with our own backend. | Before app setup | Ameer |
| Core and fob codes | Store only the packet number, or store codes visible to the key shop only | Before Stage 2 | Ameer |
| Real fee amounts | - | Not recorded | Housing |

Setup and access rule notes that are not decisions yet are in the [planning log](log/planning.md).
