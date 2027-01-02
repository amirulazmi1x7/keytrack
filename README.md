# KeyTrack

KeyTrack is a web app that tracks dorm key replacements at UW-Madison Housing, from the moment a student reports a lost key to the moment they pick up the new one. It lets students, front desk workers and the Housing key shop see the same progress.

It started as a CS 570 (HCI) class project.

## Status

Building Stage 1, where the front desk creates a request. The start page is live at https://keytrack-eta.vercel.app: no database or logins yet. See [where we are](docs/STATUS.md) for the current stage and next step.

The planned public version is a demo with fake data only.

## Run it

You need Node 22 (with [nvm](https://github.com/nvm-sh/nvm), `nvm install 22`).

```bash
nvm use
npm install
npm run dev
```

Then open http://localhost:3000.

## Local database

The app doesn't use the database yet. To run it, start Docker first.

| Command | What it does |
| --- | --- |
| `npx supabase start` | Start the local database |
| `npx supabase stop` | Stop it |
| `npx supabase db reset` | Erase it, rebuild it from the migrations and load the fake data |

You can view the data at http://localhost:54323. The demo logins are in `supabase/seed.sql`. That file is for local use only: never load it into an online database, because its password is public.

Use fake data only, and stop the database on public Wi-Fi: other devices on the same network can reach it.

## Test it

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npx supabase test db` | Database tests. The local database must be running |
| `npm run build` then `npm run test:e2e` | Browser tests, run against the production build |
| `npm run lint` | Check code style and common mistakes |
| `npm run typecheck` | Check types |

The first time you run the browser tests, get the test browser with `npx playwright install chromium`.

## Docs

- [Status](docs/STATUS.md): current stage, next step, what is waiting
- [Decisions](docs/DECISIONS.md): what is settled and what is open
- [Changelog](docs/CHANGELOG.md): what changed, by date
- [Notes](docs/notes/README.md): ideas and interview summaries, with private details removed
- [Work logs](docs/log/): one log per work session
- [Project brief](CLAUDE.md): problem, users, core flows, data model, design
