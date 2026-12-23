# VaultRun architecture

VaultRun is a web app for a small ATM business (about 14 machines). It tracks cash runs (loading machines and banking), mileage and expenses, and will predict how much cash to load into each machine. The owner uses it on her phone, a Windows PC and a Mac.

## Diagram

```
Riley's devices (phone PWA, Windows PC, MacBook)
        │ HTTPS
        ▼
Next.js web app (screens, API routes, login) ──► AI model API
        │                      │
        │ read/write           │ add jobs
        ▼                      ▼
PostgreSQL + pgvector     Redis queue
        ▲                      │ worker pulls
        │                      ▼
        └──────────── Worker (TypeScript) ──► S3 (receipt images)
                               └────────────► AI model API
```

## Components

- **Next.js app:** the screens (machines, runs, expenses) and the server code behind them. One codebase serves both the UI and the API, and it installs on a phone as a PWA.
- **PostgreSQL + pgvector:** the main database for machines, runs, cash moves and expenses. pgvector adds vector search: each repair-manual page and repair note is stored with its embedding, and an HNSW index finds similar manual pages fast.
- **Redis queue + worker:** slow jobs (receipt scans, Excel imports) go on a queue, and a separate TypeScript worker processes them, so the app never freezes while waiting. Failed jobs retry up to 3 times.
- **AI model API:** reads receipts into expense entries, answers repair questions from the manuals and repair notes (RAG), and helps plan a run. The AI never saves anything until the user confirms.
- **Embeddings API (Voyage AI):** turns manual pages, repair notes and repair questions into embeddings (1024 numbers each), so results with a similar meaning can be found even when the words differ.
- **File storage:** receipt photos and PDFs. A private Vercel Blob store on the demo; S3 in the private version.

## Key decisions

| Decision | Why | Instead of |
| --- | --- | --- |
| TypeScript everywhere | One language for the app, worker and scripts, and types catch mistakes before they run | Java backend + JS frontend |
| Drizzle ORM | Queries read like SQL, the schema is plain TypeScript, and it supports pgvector natively | Prisma |
| Voyage AI `voyage-4-lite` for embeddings | Claude has no embeddings API; Voyage is the provider Anthropic recommends, with a free tier | A free local model |
| Hybrid search (meaning + exact error code, merged with RRF) | Error codes like E101 must match exactly; similar-meaning search alone can miss them | Vector search only |
| Structured output with a page source per step, checked on the server | One checked shape for both "answer" and "not in the manuals"; a bad citation is caught before anyone sees it | The API's built-in citations (can't be combined with structured output) |
| Postgres in Docker Compose for local dev | Same database version on Windows and Mac with one command, nothing installed directly | Installing Postgres directly |

## Two environments

- **Public demo:** Vercel + Neon Postgres, fake data only.
- **Private (real data):** AWS (EC2 with Docker Compose, RDS, S3), built in Sprint 10, behind a login.

There are two because real machine locations and cash amounts must never be public, but the demo should still show how the app works.

## Status

Updated Dec 23, 2026 (Sprint 5, repair notes). Built and live on the demo:

- **Pages:** home dashboard, machines list and machine page (withdrawals chart, last load, edit in place, saved fixes), the run flow (`/run/start`, then bank stop and machine loads on `/run/[id]`, then `/run/[id]/finish`), cash at home (`/cash`), expenses (`/expenses`: receipt upload, AI pre-fill, edit with a reason), money (`/money`: revenue, expenses, profit and miles per month and per machine) and repair help (`/repairs`: an answer from Claude that cites manual pages and saved fixes; each source opens when its link is tapped).
- **Database tables:** `machines`, `daily_transactions`, `bank_accounts`, `runs`, `cash_moves` (an append-only ledger: a correction is a new row, never an edit), `expenses`, `manual_chunks` (one row per manual page with its embedding and an HNSW index) and `repair_notes` (one row per saved fix, linked to its machine, with an optional embedding), managed with Drizzle migrations.
- **AI:** Claude reads a receipt and returns vendor, date, total and category as structured output (or "Not found"). It fills in the form; the owner saves. The API key sits in a workspace with a monthly spend limit, and the public demo asks for a passcode first.
- **Repair search:** `pnpm manuals:load` cuts each manual in `manuals/` at its page headings and saves every page with its Voyage embedding. A question is embedded once and searched two ways across manual pages and repair notes, by meaning (pgvector cosine distance) and by exact error code. The two lists are merged with reciprocal rank fusion (up to 3 pages and 2 notes). The demo has only a made-up sample manual.
- **Repair notes:** a fix is saved on the machine's page first, then embedded. If Voyage is down, the note stays and `pnpm notes:embed` fills in the embedding later. The demo asks for the passcode before saving one.
- **Repair answers (RAG):** one server action runs the search, sends only the found pages and notes plus the question to Claude, and gets back steps with a source number as structured output. The server checks every source and rejects the whole answer if one points at something it never sent. If the sources don't cover the question, the screen says "Not in the manuals or your fixes". If Claude can't answer (no passcode, too many requests), the screen shows the closest matches instead.
- **Receipt files:** a private Vercel Blob store; the expense row keeps only the file's path.
- **Tests:** Playwright end-to-end tests on a phone-sized screen, run by GitHub Actions on every pull request against a throwaway Postgres, with a stand-in AI so tests never call Claude.

Planned: evals, the cash-load forecast, the queue and worker, then login, S3 and AWS.
