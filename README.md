# VaultRun

A phone-first web app for a small ATM business (about 14 machines). It tracks cash runs (taking cash from home or the bank and loading it into machines), mileage and expenses, reads receipts with AI, and answers repair questions from the manuals and saved repair notes, with a source on every step. Later it will predict how much cash each machine needs.

**Live demo:** https://vaultrun-six.vercel.app (fake data only)

## What works today

- **Machines:** list grouped by area, a detail page per machine with a weekly withdrawals chart. Each machine shows its last load, and its details (including whether it has a tap-to-pay reader) can be edited right on its page.
- **Runs:** start a run (odometer + cash from home), withdraw from the bank, load machines, finish with a leftover-cash check. Only one run can be open at a time.
- **Cash ledger:** every dollar is a move between places (home, bank, run, machine). Rows are never edited or deleted: a correction or a cancelled run adds new rows that reverse the old ones.
- **Expenses:** log an expense with an optional receipt (photo, PDF or screenshot). Claude reads the receipt and fills in the form; the owner checks it and saves (the AI never saves by itself). A saved expense can be edited, but only with a reason, which stays on the list.
- **Cash at home** page, plus a home dashboard (miles, machine problems, expenses this month).
- **Money:** revenue (ATM surcharge fees), expenses, profit and miles for the last 6 months, and per machine for a picked month.
- **Repair help:** type a problem ("E101 on the screen" or "money stuck inside the machine") and get the best-matching manual pages (up to 3) and saved fixes (up to 2). It uses hybrid search: similar meaning (embeddings + pgvector) plus an exact error-code match, merged with reciprocal rank fusion. Then Claude can answer from those results only: each step links to its page or fix, or it says "Not in the manuals or your fixes". Fixes are saved on each machine's page (problem, error code, what fixed it). The demo uses a made-up sample manual; real manuals stay out of the repo.

## Tech stack

| Part | Choice |
| --- | --- |
| App | Next.js (App Router, server components, server actions), React, TypeScript |
| Styling | Tailwind CSS with design tokens in `src/app/globals.css` |
| Database | PostgreSQL (Docker locally, Neon for the demo), Drizzle ORM + migrations |
| AI | Claude API (`@anthropic-ai/sdk`) with structured output checked by Zod; Voyage AI embeddings (`voyage-4-lite`) for manual search |
| Vector search | pgvector in Postgres with an HNSW index |
| File storage | Private Vercel Blob store for receipts on the demo (a local folder on your computer) |
| Tests | Playwright end-to-end tests on a phone-sized screen |
| Hosting and CI | Vercel (demo); GitHub Actions runs lint and the end-to-end tests on every pull request |

Coming next: evals in CI, a cash-load forecast, Docker and AWS. See [docs/01-architecture.md](docs/01-architecture.md).

## Run it on your computer

You need Node (version in `.nvmrc`), pnpm and Docker Desktop.

1. Copy `.env.example` to `.env.local` and fill in a local database user, password, name and `DATABASE_URL`. Add an `ANTHROPIC_API_KEY` for the receipt reader and repair answers, and a `VOYAGE_API_KEY` for repair search (everything else works without them).
2. Start the database: `docker compose up -d`
3. Install packages: `pnpm install`
4. Create the tables and fake data: `pnpm db:migrate` then `pnpm db:seed`
5. Optional, for repair search: `pnpm manuals:load` (turns the pages in `manuals/` into embeddings), and `pnpm notes:embed` (does the same for repair notes that don't have one yet), then try `pnpm manuals:search "E101 on the screen"`
6. Start the app: `pnpm dev`, then open http://localhost:3000

## Tests

```bash
pnpm exec playwright install --with-deps chromium   # first time only
pnpm test:e2e
```

The tests start their own copy of the app (stop `pnpm dev` first) and use the local database. The AI gives a stand-in answer during tests, so they never call Claude or cost anything. The run test starts a run and then cancels it, so it can run again and again.

## Data and privacy

The repo and the demo only hold invented data: fake machine names, areas and amounts. Real locations and cash amounts never go on GitHub. Secrets live in `.env.local`, which is never committed.

## Learning notes

I'm building VaultRun to learn React, AI engineering and cloud skills. My notes are in [docs/LEARNING_LOG.md](docs/LEARNING_LOG.md).
