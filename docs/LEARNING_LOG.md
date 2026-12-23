# Learning Log

What I learned building VaultRun, one entry per step. Each entry: what we did, what I learned, why it matters, and how I'd say it in an interview.

---

## 2026-10-19 · Week 1 Session 1: Windows PC setup

### WSL2 + Ubuntu
- WSL2 is a lightweight Linux VM built into Windows.
- Code lives in the Linux home folder (`~/code`), not `/mnt/c`, because Linux reads its own files much faster.
- `apt` installs software; `sudo` runs a command as admin.
- **Why Linux at all?** Production (AWS, Docker, GitHub Actions) is Linux, so developing on Linux avoids path, line-ending and case-sensitivity surprises.
- **Interview:** "I develop in WSL2 so my local environment matches the Linux containers I deploy to."

### Git + SSH
- `git config --global` saves name and email in `~/.gitconfig`. The GitHub no-reply email keeps my personal address out of public history.
- SSH key pair: GitHub holds the public key; the private key (`~/.ssh/id_ed25519`) never leaves the PC.
- **Interview:** "I authenticate to GitHub with an ed25519 SSH key, so no passwords or tokens live in files."

### nvm + Node 24 LTS
- nvm installs Node in my home folder and lets each project pin its version (`.nvmrc`).
- LTS is the long-term-support line meant for production.
- **Interview:** "I pin the Node version per project so dev, CI and production match."

### pnpm
- A package manager like npm, faster and stricter (one shared store, no phantom dependencies).
- `package.json` lists dependencies and scripts; `pnpm install` downloads them, `pnpm dev` runs the dev server.
- npm now asks before running install scripts, a supply-chain defense.

### VS Code + WSL
- The window runs on Windows; the VS Code Server runs in Ubuntu next to the files and tools.
- The "WSL: Ubuntu" badge (bottom left) shows which side I'm on. If it's missing: click the blue `><` button → Connect to WSL, or run `code .` from the Ubuntu terminal.

### Docker Desktop
- An **image** is like a class (files on disk, uses no CPU/RAM); a **container** is like an object made from it (`docker run` ≈ `new`).
- A container is a running program in its own sealed box with its own files, software and network. It's lighter than a VM because it shares the Linux kernel.
- One image runs the same on my PC and on AWS: no more "works on my machine".
- `docker images` lists images; `docker ps -a` lists containers.
- "Permission denied on docker.sock" meant my session started before I joined the `docker` group; `wsl --shutdown` gave a fresh session.
- Daily routine: quit Docker Desktop after each session (hidden-icons ^ arrow near the clock) to free RAM.
- **Interview:** "I run dependencies like Postgres in Docker, so anyone can start the project with one command."

### Q&A
- **What is Next.js?** React builds screens from components; Next.js is the framework on top that adds pages/URLs, a server side and a production build.
- **What are Maven/Gradle?** Java build tools that download a project's libraries, then compile, test and package. pnpm does the same job for JavaScript.

---

## 2026-10-20 · Week 1 Session 2: repo and Next.js app

### Step 1: generate the app
- **What we did:** generated a Next.js + TypeScript app with `pnpm create next-app`.
- `create-next-app` is a starter kit: it sets up folders, config files and libraries, and runs `git init`.
- Flags (`--ts --eslint --tailwind --app --src-dir ...`) answer the setup questions in advance, so the setup is repeatable.
- `node_modules/` holds downloaded libraries and never goes into Git.
- `--import-alias "@/*"` lets me write `@/components/Button` instead of `../../components/Button`.
- **Why it matters:** I start from the framework's recommended setup, not a blank folder.
- **Interview:** "I bootstrapped the app with create-next-app using TypeScript, the App Router and Tailwind, so the project follows the framework's standard layout."

### Step 2: run it
- **What we did:** ran `pnpm dev` and opened http://localhost:3000.
- `pnpm dev` runs the `dev` script from `package.json`: a local development server with hot reload (the page updates when I save).
- WSL forwards `localhost` to Windows, so the Windows browser reaches the Linux server.
- **Why it matters:** edit, save, see is the loop for building every screen.
- **Interview:** "I run the Next.js dev server in WSL2 and test in the Windows browser, with hot reload for fast feedback."

### Step 3: config files
- **What we did:** added `.gitattributes`, `.nvmrc` and `.env.example`.
- `.gitattributes` (`* text=auto eol=lf`) stores text files with Linux line endings, so Windows and Mac don't fight.
- `.nvmrc` pins Node 24; `nvm use` reads it.
- `.env.example` lists required settings with no real values; real values go in `.env.local`, which Git ignores. `!.env.example` in `.gitignore` makes an exception so the example can be committed.
- **Why it matters:** anyone (or CI) can clone the repo and get the same Node version and line endings, and secrets stay out of Git.
- **Interview:** "I pin the runtime and line endings in the repo and keep secrets out of Git with a committed `.env.example` template."

### Q&A
- **page.tsx vs layout.tsx?** The layout is the frame that wraps every page and stays put (header, nav); the page is the content for one URL. The folder decides the URL: `src/app/machines/page.tsx` → `/machines`. Like Ember's `application.hbs` with `{{outlet}}` vs a route template.
- **VS Code terminal or Ubuntu terminal?** Same thing when the WSL badge shows. VS Code is just handier. Use a second tab for Git while `pnpm dev` runs.
- **What are secrets?** Passwords and keys the app uses to reach other services (database password, AI API key, AWS keys). Like house keys: anyone with a copy gets in. Real values go in `.env.local`; `.env.example` lists only the names.

### Step 4: learning log
- **What we did:** added `docs/LEARNING_LOG.md` (this file).
- Docs live at the repo root beside `src/`; `src/` is only for app code that gets built and shipped.
- This log is public; the project memory bank stays private, outside the repo.
- **Interview:** "I keep a learning log in the repo, so the history shows how I picked up each technology."

### Step 5: first commit
- **What we did:** committed the config files and this log.
- `git status` shows **modified** (tracked files that changed) vs **untracked** (new) files.
- `git add` puts changes in the staging area (the box); `git commit` seals it with a label, saved locally only.
- `git log --oneline` lists commits; `HEAD -> main` marks where I am.
- **Interview:** "I make small commits with clear messages, so the history tells the story of the project."

### Step 6: GitHub repo and first push
- **What we did:** created the empty public repo `phn25/vaultrun` and pushed `main`.
- Created it with no README, .gitignore or license, so GitHub's files don't clash with mine.
- Checked first that commits use the no-reply email, since public history is forever.
- `git remote add origin <url>` saves GitHub's address as `origin`; `git push -u origin main` uploads and remembers the link, so next time it's just `git push`.
- **Why it matters:** the code is backed up and the Mac can get it with `git clone`. Habit: `git pull` before starting, commit + push before stopping.
- **Interview:** "The repo has been public since day one, with only fake data and no secrets in its history."
---

## 2026-10-28 · Week 2 Session 1: Machines page

### Session start
- `git pull`, then `pnpm install`, then `pnpm dev`. Keep `pnpm dev` in one terminal tab and use a second tab for Git; Ctrl+C stops it.
- **Interview:** "I start every session by syncing with main, so I never build on stale code."

### TypeScript types
- `type Machine = {...}` describes the shape of an object. A union type (`"active" | "needs-service" | "offline"`) limits a value to fixed strings, so typos are flagged in the editor.
- `.ts` is plain logic/data; `.tsx` is a file with JSX.
- **Interview:** "I model domain data with TypeScript types, so invalid states are caught at compile time."

### Components, props, JSX
- A component is a function that takes props (its inputs, like Ember's `@machine`) and returns JSX: HTML-like markup inside JavaScript. `{ }` holds JavaScript; `className` replaces `class`.
- `Record<K, V>` is a typed map that must have every key (used for status → badge color).
- **Interview:** "I break the UI into small typed components driven by props."

### Pages and lists
- The folder sets the URL: `src/app/machines/page.tsx` → `/machines`. `/` is kept free for the dashboard.
- `machines.map(m => <MachineCard key={m.id} machine={m} />)` turns data into components (like Java's `stream().map()`); `key` lets React tell items apart.
- **Interview:** "I render lists by mapping typed data to reusable components."

### Tailwind + mobile-first
- Utility classes go on the element itself (`p-4`, `mt-4` = 16px; one step = 4px), so there's no separate CSS file to keep in sync.
- No prefix = all sizes (phones first); `sm:` = 640px+, `lg:` = 1024px+, each overriding the smaller rule.
- The parent handles layout; the component handles its own look.
- Test at phone width: DevTools (F12) → device toolbar (Ctrl+Shift+M).
- **Interview:** "I build mobile-first with Tailwind breakpoints and test at phone width first."

### Git
- `git restore <file>` puts a file back to its last committed version.
- **Interview:** "I commit one finished feature at a time with a message that says what it adds."

---

## 2026-10-29 · Week 1 concepts, revisited

### Git remotes
- `origin` is a nickname for the GitHub repo's address, not a branch; `main` is the branch.
- `-u` links local `main` to `origin/main`, so later a plain `git push` / `git pull` works.
- A new file shows as **untracked**; an edited tracked file shows as **changes not staged**.

### Secrets
- Keep `.env*` in `.gitignore` with a `!.env.example` exception; deleting the rule would expose the real `.env`.
- If a key is ever pushed, **revoke it first**. Deleting it in a later commit doesn't help: history keeps it and bots scan GitHub within minutes.

### layout.tsx vs page.tsx
- The layout is the frame on every page and renders `{children}`; each URL's `page.tsx` fills that slot.

### Docker "dependencies"
- Services the app talks to (Postgres, later Redis), not code libraries (pnpm handles those). One command starts them; deleting the container leaves the PC clean.

### nvm + .nvmrc
- `.nvmrc` says `24`; `nvm use` switches to it, so the PC, Mac, CI and server all match. Like a recipe that says "bake at 180°C" so every oven gives the same cake.

- **Interview (dev setup):** "I develop in WSL2 so my environment matches the Linux servers I deploy to. I pin Node 24 with nvm and `.nvmrc`, use pnpm for fast, strict installs, authenticate to GitHub with an SSH key, and keep secrets out of Git with a committed `.env.example`."

---

## 2026-11-01 · Week 2 Session 2: Vercel deploy and lint CI

### Vercel (continuous deployment)
- Vercel is connected to the GitHub repo: it runs `pnpm build` on its servers and hosts the result at a public URL.
- Every push to `main` redeploys automatically. No environment variables yet, because there are no secrets, and the demo uses fake data only.
- Vercel builds *and* hosts; Jenkins only builds what you script. GitHub Actions is the closer Jenkins match.
- **Interview:** "The public demo deploys automatically to Vercel on every push to main, using fake data only."

### CI with GitHub Actions
- CI = an automatic check on every push and pull request, like a head chef checking each dish before it leaves the kitchen. CD = carrying approved dishes out.
- A workflow is a YAML file in `.github/workflows/`. GitHub starts a fresh Linux machine, runs the steps, then throws it away.
- YAML: settings text where indentation shows nesting and `-` starts a list item.
- `ci.yml` uses the same Node (`.nvmrc`), pnpm (`packageManager`) and locked libraries (`--frozen-lockfile`) as my PC.
- **Interview:** "Every push and PR runs lint in GitHub Actions, using the same pinned Node and pnpm versions as local dev."

### ESLint
- Reads code without running it and flags likely bugs: unused variables, a missing `key` in `.map()`, `any` in TypeScript.
- Installed by `create-next-app --eslint` as a devDependency (a tool for building and checking, not shipped to users). Rules come from Next.js's packs in `eslint.config.mjs`.
- No output = pass. TypeScript checks types; ESLint checks patterns.

### Next.js vs React
- React = the building blocks (components). Next.js = the framework around them: URLs from folders, a server side, and a production build.

---

## 2026-11-05 · Week 3 Session 1: Postgres in Docker

- **Feature branches + PRs:** every feature gets its own branch and pull request, so CI (lint) and a Vercel preview run before anything reaches `main`. Squash merge = one clean commit per feature. *Interview:* "Every change goes through a PR with CI checks before it's merged."
- **Environment variables:** `DATABASE_URL` bundles user, password, host, port and database into one string. Real values live in `.env.local` (gitignored); `.env.example` lists only the names.
- **Docker Compose:** a committed recipe for containers. One `db` service runs Postgres 17 + pgvector, reads its settings from `.env.local`, listens only on `127.0.0.1:5432`, and keeps data in a named volume so it survives `docker compose down`. *Interview:* "Local dependencies run in Docker Compose, so setting up the project is one command."
- **psql:** `docker compose exec db psql -U vaultrun -d vaultrun` opens a SQL prompt inside the running container; `\dt` lists tables, `\q` quits.
- **pgvector:** a Postgres add-on for searching by meaning (not a separate database); it will power the repair assistant.
- **ORM choice:** an ORM translates between TypeScript and SQL with typed queries and migrations. Chose **Drizzle** over Prisma: SQL-like queries, schema in plain TypeScript, built-in pgvector support.

---

## 2026-11-07 · Week 3 Session 2: Drizzle, first migration, seed

- **Drizzle ORM:** translates TypeScript into SQL. `drizzle-orm` runs typed queries in the app; `drizzle-kit` is a dev tool that writes and runs migrations. `pg` is the Postgres driver (like JDBC).
  *Interview:* "I use Drizzle ORM with node-postgres, with the schema written in plain TypeScript."
- **dependencies vs devDependencies:** runtime libraries ship with the app; tools stay in development. pnpm blocks install scripts until approved (`pnpm approve-builds`, saved in `pnpm-workspace.yaml`), which defends against supply-chain attacks.
- **Schema:** `src/db/schema.ts` describes the table's shape (like a Hibernate `@Entity`); seed data fills it. Each column has a TypeScript name (`targetFloat`) and a SQL name (`target_float`).
- **Enums vs text:** a Postgres enum works like a `CHECK (status IN (...))` and guards data from every source, not only app code. Use an enum for states the app defines (`status`), and text for real-world lists that grow (areas, models).
  *Interview:* "I used enums only for app-defined states, so new equipment or areas don't need a migration."
- **Migrations:** numbered SQL change scripts in `drizzle/`, committed with the code. Schema = what you want, migration = the step, `migrate` = do it. Re-running is safe; applied files are tracked.
  *Interview:* "Schema changes go through versioned migrations, so every environment gets the same structure."
- **Debugging a hidden error:** when a tool hides the cause, connect with the plain driver to see the real message. Postgres reads `POSTGRES_PASSWORD` only when it first creates its volume.
- **Seed + db client:** `src/db/index.ts` is one shared connection pool. `pnpm db:seed` deletes, then inserts the 14 fake machines, so it's idempotent.
  *Interview:* "An idempotent seed script loads fake demo data, so real data never touches the repo."
- **pnpm build:** type-checks, compiles and pre-renders pages. Vercel runs it with no database, so pages must not query the DB at build time without a hosted database.

---

## 2026-11-12 · Week 4 Session 1: architecture doc, Neon, /machines reads Postgres

### Architecture doc (`docs/01-architecture.md`)
- A one-page map of the system: the parts, how they connect, and **why** each was chosen.
- Each decision is written with its reason **and** the alternative I rejected; the "instead of" shows the trade-off was weighed.
- Why TypeScript everywhere: one language for the app, worker and scripts, and types catch mistakes before the code runs.
- *Interview:* "I keep a short architecture doc in the repo with each major decision, its reason and the alternative I rejected."

### The cast so far
| Name | What it is |
| --- | --- |
| Postgres | the database |
| Docker | runs Postgres on my PC (dev) |
| Neon | runs Postgres in the cloud (public demo) |
| Drizzle | translates between TypeScript and SQL (like JPA/Hibernate, lighter) |
| Migrations | the steps that build the tables |
| Seed | fake starting data for an empty database |
| pnpm scripts | shortcuts in `package.json` that run Drizzle or the seed |
| Vercel | hosts the live demo |

### Neon: a hosted Postgres for the demo
- Vercel can't reach the Docker database on my PC, so the demo needs a database on the internet.
- Same migrations and seed, different `DATABASE_URL`: `VAR=value command` sets a variable for one command only and wins over `.env.local`.
- Separate dev (Docker) and production (Neon) databases: experiments never break the live site.
- `sslmode=verify-full`: encrypt the connection **and** check the server's certificate (its ID) so nothing can pretend to be the database.
- *Interview:* "I develop against Postgres in Docker and deploy to a hosted Postgres; the same Drizzle migrations build both, only DATABASE_URL changes."

### Secrets in Vercel
- Vercel's Environment Variables page is the hosted version of `.env.local`. The value is stored as **Secret** (unreadable after saving) for Production and Preview.
- *Interview:* "Secrets live in the host's environment variables, never in the repo; locally they're in a gitignored .env.local."

### /machines reads from the database
- `Machine` type comes from the table: `typeof machines.$inferSelect` (a row you read). `$inferInsert` is the shape for inserting (DB-filled columns optional). One place defines the shape.
- Before deleting a file, `grep -rn` for everything that imports it, move each use, then delete.
- The page is an async **Server Component**: it queries the DB on the server, so the password never reaches the browser.
- With Next.js 16 Cache Components: `await connection()` = "needs a real request, don't pre-build"; `loading.tsx` is the Suspense fallback shown while the data loads.
- **Partial prerendering (◐):** the frame is pre-built and appears instantly; the DB part streams in fresh on each visit.
- `pnpm dev` builds pages on the fly (forgiving); `pnpm build` builds the whole app optimized and type-checks everything, the same as Vercel does.
- *Interview:* "My pages are server components that query Postgres through Drizzle; with partial prerendering the static shell loads instantly and the data streams in behind a Suspense loading state."

---

## 2026-11-24 · Week 4 Session 2: machine detail page, security patch, serial number

### How the pieces connect
- The code is the same everywhere; only `DATABASE_URL` changes. On my PC it comes from `.env.local` (Docker Postgres); on Vercel it comes from Vercel's environment variables (Neon).
- Vercel runs the app; Neon stores the data. Locally, `pnpm dev` plays Vercel's part and Docker plays Neon's.
- The public demo (Vercel + Neon) only ever holds fake data. Riley's real app will run separately on AWS with its own private database and a login (Sprint 10).
- A push to GitHub starts CI (lint) and a Vercel preview build at the same time; merging to `main` updates the live demo.
- *Interview:* "Same code in every environment; config like DATABASE_URL comes from env vars, so dev uses Docker Postgres and production uses a hosted Postgres."

### Dynamic routes: one page for every machine
- A folder named `[id]` is a fill-in-the-blank: `src/app/machines/[id]/page.tsx` serves `/machines/m01`, `/machines/m02`, and so on.
- `const { id } = await params` reads the value from the URL (Next.js hands `params` over as a promise).
- `eq(machines.id, id)` is Drizzle for `WHERE id = 'm03'`; `const [machine] = ...` takes the first row.
- With partial prefetching on, every page that loads fresh data needs its own `loading.tsx` (a Suspense placeholder), or Next.js warns about "uncached data outside of Suspense".
- *Interview:* "Machine detail is a dynamic route; the server component reads the id from the URL and queries Postgres through Drizzle, with a Suspense loading state."

### notFound()
- `notFound()` hands over to Next.js's built-in 404 page in one line.
- Because the page streams (the frame is sent before the database answers), the status code has already gone out as 200, so Next.js marks the 404 page `noindex` instead.
- *Interview:* "Unknown IDs call notFound(); because the route streams, Next.js serves the 404 page with a noindex tag."

### Links and shared values
- `next/link` (imported here as `NextLink`) switches pages without a full reload and pre-loads the next page, so clicks feel instant.
- `export` works like Java's `public`: every file is private by default. `statusLabels` is exported once from `MachineCard.tsx` and imported by the detail page, so a label changes in one place.
- *Interview:* "Cards use next/link for client-side navigation with prefetching, and shared status labels live in one exported map."

### Security patch in its own pull request
- `pnpm add next@16.4.6 eslint-config-next@16.4.6` upgrades to exact versions and updates the lock file.
- One change per PR: the upgrade got its own branch (`chore/...`), so it's easy to review and easy to undo.
- *Interview:* "Dependency upgrades go in their own PR, so CI checks them in isolation and they're easy to roll back."

### Adding a column safely
- `serialNumber: text("serial_number")` with no `.notNull()` makes an optional column; the page shows "Not set" with `machine.serialNumber ?? "Not set"`.
- `pnpm db:generate` wrote the step (`ALTER TABLE "machines" ADD COLUMN "serial_number" text;`); `pnpm db:migrate` ran it.
- Database first, then code: Neon got the new column before the new code went live. An optional column is safe for the old code, which simply ignores it.
- Fake serials (`DEMO-SN-01` ...) are obviously fake, so they're never mistaken for real ones.
- *Interview:* "I apply additive migrations to the database before deploying the code that uses them, so every deploy is safe to roll out."

---

## 2026-11-24 (evening) · Sprint 2 catch-up: withdrawal history

### Why a withdrawals table
- One row per machine per day: how many withdrawals, dollars taken out, and fee revenue. In the real app it is filled by uploading the processor's report, never typed by hand.
- It is the history the forecast (how much to load) and the cash checks (last load minus withdrawals) are built on.
- *Interview:* "Daily transaction history per machine is the raw material for both the cash forecast and the balance checks."

### Foreign key
- `machineId: text("machine_id").notNull().references(() => machines.id)` means every row must point at a real machine; Postgres refuses `"m99"`.
- The migration Drizzle wrote ends with `FOREIGN KEY ("machine_id") REFERENCES "machines"("id")`.
- Delete order matters: the seed deletes `daily_transactions` before `machines`, because rows that point at a machine block deleting it.
- *Interview:* "Withdrawals reference machines through a foreign key, so the database enforces integrity, not just the app."

### Two names, one table
- `"daily_transactions"` is the table's name inside Postgres; `dailyTransactions` is the exported const my code uses (`db.insert(dailyTransactions)`, `.from(dailyTransactions)`). Like a JPA `@Entity` class mapped to a table.

### Fake history in the seed
- `fakeDailyTransactions()` builds 182 days × 14 machines = 2548 rows, busier on Fridays and Saturdays, with a fake $3 fee per withdrawal.
- *Interview:* "The seed generates six months of realistic fake withdrawals, so the public demo never needs real cash data."

### GROUP BY
- `date_trunc('week', date)` turns each day into the Monday of its week; `GROUP BY` that week with `sum(withdrawal_amount)` squashes 182 daily rows into about 26 weekly totals.
- The database does the adding up, so the page only receives about 26 numbers.
- *Interview:* "The database does the aggregation with GROUP BY, so the page only receives weekly totals instead of every daily row."

### A chart made of plain boxes
- Each bar is a `div` in a fixed-height box; its height is `this week ÷ the biggest week × 100%`, so the biggest week fills the box and the others are drawn relative to it.
- No chart library, nothing extra to download, and it stays a server component.
- *Interview:* "For one simple bar chart I used plain divs sized as a percentage of the max, instead of pulling in a chart library."

### Database first, again
- Neon got the new table and fake rows (` DATABASE_URL="..." pnpm db:migrate` / `db:seed`) before the code that reads them was merged, so the live demo never asked for a missing table.

---

## 2026-11-25 · Sprint 3: runs and the cash ledger

### Append-only ledger
- Every money move is one row in `cash_moves`: from (home / bank / run / machine), to, amount. Rows are never edited or deleted; a mistake is fixed by a new row with a note, like a checkbook.
- Balances (at home, in the bag) are sums of moves, never typed in, so they can't drift from the history.
- *Interview:* "Cash is an append-only ledger: balances are computed from moves, and corrections are new entries with a reason."

### The runs table
- One row per day out (a bank-only day counts too): date, start and end odometer, counted leftover, a note when the count differs, and a `run_status` enum (in-progress / finished).
- End odometer and the count are optional columns, filled in at finish. Miles aren't stored: end − start can always be worked out.
- Cash taken from home is not a column on the run; it's a home → run row in the ledger, so money lives in one place.
- *Interview:* "I don't store values I can compute, like miles from two odometer readings, so they can never disagree."

### Check constraint
- `check("amount_positive", sql\`${table.amount} > 0\`)` makes Postgres refuse a zero or negative amount, even if the app has a bug. The direction (from → to) carries the sign.
- *Interview:* "Key money rules live in the database as constraints, so bad data is refused at the source, not just in the UI."

### Optional foreign key
- `runId` and `machineId` reference real rows but have no `.notNull()`: blank is allowed (a move outside a run), a wrong id is not.

### Why the migration SQL is committed
- `pnpm db:generate` reads `schema.ts` and writes a new SQL file, once. `pnpm db:migrate` runs the committed SQL files a database hasn't had yet; each database keeps a list of the ones it has run.
- So the PC, the Mac, Neon and later AWS all get the exact same changes in the same order.
- *Interview:* "Migrations are committed SQL files, so every environment gets the same changes in the same order."

---

## 2026-11-25 · Week 5 Session 2: Start today screen

### Form validation in the browser
- `type="number"` + `inputMode="numeric"` gives a number keypad on a phone. `required`, `min={0}` and `step={1}` make the browser refuse empty, negative or decimal values before anything is sent.
- Each box's `name` (`startOdometer`, `cashFromHome`) is how the server reads it.
- In JSX, `{0}` means "a JavaScript value", here the number 0.

### Server action
- A function in a file that starts with `"use server"` runs only on the server. The form calls it with `action={startRun}` and the boxes arrive as `FormData` (`formData.get("startOdometer")`).
- The browser only gets a handle to call it, not the code, so the database password never reaches the phone.
- The server checks the numbers again (`Number.isInteger`, not negative), because browser checks can be skipped.
- *Interview:* "Forms post to a server action that validates input on the server and writes to the database; there's no separate API route to maintain."

### Transaction
- `db.transaction(async (tx) => { ... })` saves the `runs` row and the home → run `cash_moves` row together: if one fails, both are undone. Like a bank transfer, money never leaves without arriving.
- `.returning({ id: runs.id })` gets the new run's id back from Postgres in the same insert.
- $0 from home writes no cash row (the database's `amount_positive` check would refuse it, and a $0 move isn't a move).
- *Interview:* "Starting a run writes two rows in one transaction, so a run never exists without its starting cash."

### Redirect
- `redirect("/run/1")` sends the browser to the new run's page after saving. It works by throwing, so it goes after the transaction, not inside a try/catch.

### Dates and time zones
- Vercel's clock runs on UTC, where it's already tomorrow after 7 PM Eastern. `toLocaleDateString("en-CA", { timeZone: "America/New_York" })` gives today's date as `2026-11-25` in Riley's time zone.

### Balance from the ledger
- `/run/[id]` adds up the run's cash moves: into the run = plus, out of the run = minus. "In the bag" is never stored, so it can't drift from the history.
- *Interview:* "Cash on hand is derived from an append-only ledger, not stored in a balance column."

### No migration this time
- The code only used tables Neon already had, so there was no database-first step before merging.

---

## 2026-11-26 · Week 6 Session 1: bank stop

### Bank accounts table
- `bank_accounts` holds Riley's accounts: bank name, nickname, last 4 digits and `is_main`. Only the last 4 digits are stored, never the full number: enough to recognize the account, nothing useful if it leaks.
- `is_main` is a **boolean column** (true or false only). It marks the account she withdraws from (in real life her surcharge account, where the fees land and where she moves the machine accounts' money). It's set once and rarely changes; it only decides which account is picked by default.
- `cash_moves.bank_account_id` is an optional foreign key: filled for bank → run moves, blank for everything else.
- *Interview:* "I store only the last four digits of bank accounts and link each ledger row to its source account with an optional foreign key."

### Seed order and await
- The seed resets the database to the same fake starting point, so it can be run again and again (idempotent).
- Tables are cleared children first: `cash_moves` → `runs` → `daily_transactions` → `machines` → `bank_accounts`. A row that points at another table must go before the row it points at, or Postgres refuses.
- `await` makes each database call finish before the next line starts, so the order really holds.
- Re-seeding the demo also clears test runs strangers typed (the demo is writable until login in Sprint 10).
- *Interview:* "My seed clears tables in foreign-key order and reloads the same fake data, so the demo can be reset safely."

### Hidden input
- A hidden input (`type="hidden" name="runId"`) is a form box the user never sees. It sends the run's id with the form, so the server action knows which run the withdrawal belongs to.
- The server still checks it (`Number.isInteger`), since anything from the browser can be changed.

### revalidatePath
- After saving, `revalidatePath("/run/7")` tells Next.js that page's data changed, so it draws it again with the new totals. No manual refresh.
- After a form action succeeds, React clears the form's boxes, ready for the next entry.
- *Interview:* "The server action writes one ledger row and revalidates the page, so the new balance shows immediately."

### Database first, again
- New table + column = migration 0005. Neon got `pnpm db:migrate` + `pnpm db:seed` before merging, so the live site never asks for a column that doesn't exist yet.

---

## 2026-11-27 · Week 6 Session 2: vaulting stops and Finish run

### searchParams (the URL remembers choices)
- `searchParams` is the part of the address after `?`, like `/run/7?areas=South,North`. The page receives it as a Promise (`await searchParams`), the same way it receives `params`.
- "Are you doing an ATM run today?" and the picked areas live in the URL, not the database: they are screen choices, not records. A refresh keeps them, and no migration was needed.
- Each "+ area" button is just a link (`NextLink`) to the same page with one more area added to the end of the list, so the order she taps = her driving order.
- `NextLink` = Next.js's `Link` component (imported under our own name). It swaps in only what changes instead of reloading the whole page.
- *Interview:* "I kept temporary UI choices in the URL with searchParams, so they survive a refresh and need no database table."

### inArray (WHERE … IN)
- `inArray(machines.area, pickedAreas)` is Drizzle for `WHERE area IN ('South', 'North')`: one query for "machines in any of these areas".
- The result is then sorted by each area's position in `pickedAreas`, so stops follow the driving order.
- *Interview:* "I filtered with a single IN query instead of one query per area."

### Vaulting stop = one ledger row
- Save calls the server action `loadMachine`, which inserts one `cash_moves` row: `run → machine`, the amount she actually put in, with `machine_id`. Same pattern as the bank stop.
- No new column: `cash_moves.machine_id` already existed since Nov 25. Code-only change, so no Neon step.
- After Save, the stop shows "Loaded $X ✓" and the box disappears: cash entries are never edited; a wrong amount will be fixed with a new correction entry.

### How the total redraws
- "In the bag" is never stored. The page adds up the run's cash moves every time: into the run = +, out of the run = −.
- Save → server action writes the row → `revalidatePath("/run/7")` marks that page out of date → Next.js runs the page's server code again (fresh query + sum) → React swaps in only what changed. No React state involved.
- The path names which page to redraw; the `?areas=…` part isn't part of the path, so the picked areas stay.
- Backticks (`` `/run/${runId}` ``) fill in the value; single quotes would not.

### Map (lookup table)
- `new Map<string, number>()` stores machine id → dollars loaded today: `set("m08", 6000)`, `get("m08")`, `has("m09")`.
- Built once from the run's cash moves; each stop asks the Map whether it was loaded. Not the same as `list.map(...)`, which turns each item in a list into something else (like one box per machine).
- *Interview:* "Totals are always derived from an append-only ledger, so the screen can't drift from what's saved."

### Finish run: GET form + db.update
- Finish is its own page, `/run/[id]/finish` (with its own `loading.tsx`).
- Step 1 is a **GET form**: a form with no `action`. It saves nothing; it just puts the typed values in the address (`?end=1085&count=18000`), and the page reads them with `searchParams` to show the comparison. A preview before anything is saved.
- The page compares the count with the expected bag (from the ledger). Same: green "Your count matches". Different: "You counted $X less/more than expected. Count again, or write a note saying why." and the note box is required. "Count again" is just a link back to the empty form.
- "Save and finish" calls the server action `finishRun`, which re-checks everything on the server (odometer not below the start, note present when the count differs) and, in one transaction: **`db.update`** the run row (ending odometer, counted cash, note, status finished) + inserts a new run → home cash move for the counted cash.
- Updating the run row is fine: F10 "never edit" is about cash entries. The money itself still only moves by new rows.
- The "in the bag" sum moved into one shared function, `cashInBag` (`src/app/run/bag.ts`), since the run page, the finish page and the server action all need it.
- A finished run only shows a summary (miles, loaded, from bank, took home, note) with no forms.
- *Interview:* "Finishing a run previews the cash check from URL params, then one transaction closes the run and moves the counted cash home, with a note required when the count is off."

---

## 2026-11-27 · Sprint 3 Session 5: the look and the home dashboard

### Design tokens
- A design token is a named value, like `--go` for "main button color" or `--wordmark` for "font of the VaultRun name". Pages use the name, never a color code.
- All tokens live in `src/app/globals.css`, one block per theme: `[data-theme="interstate"]` (default), `[data-theme="brass"]`, `[data-theme="impeccable"]`. Every block sets the same token names.
- `@theme inline` turns each token into a Tailwind class: `--color-panel: var(--panel)` gives `bg-panel`, `border-panel`, `text-panel`.
- The switch is one attribute on `<html>` in `layout.tsx`: `data-theme="interstate"`. Change one word and every color and the name font change.
- Mixing is a one-line change too: Interstate colors + Impeccable's stencil name font = swap one `--wordmark` line.
- *Interview:* "Colors and fonts are design tokens in one CSS file, mapped to Tailwind classes, so the app can switch themes with a single attribute."

### next/font
- `next/font/google` downloads Google fonts at build time and serves them from our own site: faster, no layout jump, no request to Google from the visitor.
- Each font gets a CSS variable (`variable: "--font-atkinson"`) that the tokens point at. Fonts: Atkinson Hyperlegible (sentences), Barlow Semi Condensed (numbers and headings), Big Shoulders Stencil (the VaultRun name).
- When the page looks stale after a font or CSS change: stop `pnpm dev`, `rm -rf .next` (Next.js's build cache, never in Git), start again.

### Home dashboard
- `src/app/page.tsx` is an async Server Component (+ its own `loading.tsx`): greeting by New York time, miles today and this year from finished runs (end − start odometer), Running / Need service / Offline counts, machines grouped by area with `Map.groupBy`, and a Start today button pinned to the bottom.
- Small helper components (`Stat`, `MachineRow`) keep the page short. No color codes in the page, only token classes.
- No name in the greeting: the repo and demo are public; the name comes with login.

### Impeccable (design skill for Claude Code)
- A skill = written design rules + checks that Claude Code follows when you type `/impeccable <command>`. Installed per project with `npx impeccable install` (telemetry off, design hook on).
- Claude Code runs in the Ubuntu terminal (`claude`), right next to the code.
- `init` wrote `PRODUCT.md` (who Riley is, where she uses the app, hard rules). It then invented its own color scheme from `PRODUCT.md` only, so it wasn't copying ours; it was compared side by side with the two finalists. `document` wrote `DESIGN.md` ("The Highway Sign": the rules of the chosen look). `critique` scored the home screen 20/40 and ranked fixes (run state on home, problem machines first, tap feedback).
- *Interview:* "I used the Impeccable design skill with Claude Code to generate an alternative theme, compared three options on the real screen, recorded the winner as a design system, and got a heuristic review to plan the next fixes."

---

## 2026-11-30 · Sprint 3 Session 6: home fixes (one run at a time, Continue run)

### Guard check (only one open run)
- A guard check sits at the top of a function and stops bad cases before anything is saved.
- `startRun` first asks the database for a run with status `in-progress` (`select ... where status = 'in-progress' limit 1`). If one exists, it `redirect`s to that run instead of inserting a new one.
- Why: two open runs would split the cash in the bag across them, and the Finish count would be wrong.
- Pressing Back or closing the tab never loses a run: it is already saved in the database and stays `in-progress` until Finish.
- *Interview:* "Before inserting, the server action checks for an open run and redirects to it, so the app can never have two runs in progress."

### Conditional button (Continue run)
- Home runs the same "is a run still going?" query. One button, two states: `openRun ? "Continue run" : "Start today"`, and the address the same way (`/run/7` or `/run/start`).
- `a ? b : c` means "if a, use b, otherwise c", and it works inside JSX.
- *Interview:* "The home page is a server component, so it reads the open run straight from the database and picks the button's text and link on the server."

### Small look fixes from the design review
- Problems first: a lookup table gives each status a rank (Offline 0, Needs service 1, Running 2), and each area's list is sorted with `list.sort((a, b) => rank[a] - rank[b])`.
- "Running" everywhere: one shared label table (`statusLabels`), so every page uses the same word.
- Tap and keyboard states: `active:` styles show while a finger presses; `focus-visible:` draws an outline only for keyboard (Tab) users, so touch users don't see boxes everywhere.
- Removed the unused Overpass font: every loaded font costs download time on Riley's phone.
- The yellow "Failed to find font override values" warning in `pnpm dev` is harmless: Next.js has no size data for Big Shoulders Stencil, so it skips building a lookalike backup font.

---

## 2026-12-02 · Sprint 3 Session 7: cancel a run, fix a load, cash outside a run

### Adding an enum value (migration)
- `run_status` is a Postgres enum: a fixed list the database enforces. Added a third value, `cancelled`, in `schema.ts`; `pnpm db:generate` wrote a one-line migration: `ALTER TYPE "public"."run_status" ADD VALUE 'cancelled';`.
- Old rows are untouched; the database still refuses any made-up status.
- Database first: Neon gets the migration before the code is merged.
- *Interview:* "Run status is a Postgres enum, so I extended it with a migration instead of storing free text."

### Reversing entries (cancel a run started by mistake)
- The cash ledger is append-only: rows are never edited or deleted. To undo a run, `cancelRun` writes a mirror row for each of its moves (same amount, opposite direction, note `Cancelled run: <reason>`), then marks the run `cancelled`, all in one transaction.
- After that, every place (home, bag, machine, bank) adds up to what it was before the run, and the history still shows what happened and why.
- The reason is required and kept on the run; the run page then shows "Run cancelled".
- *Interview:* "Cancelling a run doesn't delete anything: it posts reversing entries, like an accountant would, so balances go back and the audit trail stays."

### Correction entries (fix a saved load)
- "Fix amount" under a loaded machine asks for the amount actually put in + why. `fixLoad` works out what the ledger already says for that machine on this run and writes ONE new row for the difference only (too much recorded: machine → bag; too little: bag → machine), with note `Correction: <reason>`.
- Fixing down to $0 means she didn't load it after all, so the stop opens again.
- This is the rule from the $2,040 investigation: never overwrite an amount; a fix is a new entry with a reason.

### `<details>` fold-out box
- `<details>` + `<summary>` is plain HTML: closed until tapped, no JavaScript or React state needed. Used for "Fix amount" and "Started this run by mistake?" so rare actions stay out of the way.
- `key={amountLoaded}` on the box: when the amount changes, React treats it as a new box, so it starts closed again after a fix.

### Cash outside a run
- `/cash` page: Cash at home (every move into home − every move out of home, the same idea as In the bag) and a Move cash form: Bank → Home or Home → Bank, account, amount, optional note. These rows have no run id.
- Guard check: a deposit can't be bigger than the cash at home.
- Home shows Cash at home with a "Move cash →" link.
- *Interview:* "Every balance in the app is a sum over one ledger table, so a bank withdrawal straight to home is just one more row with no run attached."

---

## 2026-12-03 · Sprint 3 Session 8: expense form

### Design brief first (`/impeccable shape`)
- Before any code, `/impeccable shape` interviewed me (machine field, list, fixes) and wrote a design brief: who uses the screen and when, the fields and their rules, what she sees while saving, when empty, with long text. Saved in `docs/design/expenses-brief.md`.
- The brief settled small choices up front: amount box with `$` in front that always starts empty, four category buttons with none picked and no color (color only means machine status), month total + the 10 latest expenses, no editing yet.
- *Interview:* "I shape a screen with a short design brief first, so the code answers agreed questions instead of guesses."

### Money stored in cents
- Receipts have cents, and decimal math in code is inexact (0.1 + 0.2 = 0.30000000000000004). So `expenses.amount_cents` is an integer: $42.17 is stored as 4217.
- `toCents("42.17")` splits the text at the dot instead of multiplying decimals; `dollars(4217)` turns it back into "$42.17" for the screen.
- A check constraint (`amount_cents > 0`) makes the database refuse $0 or less. Cash moves stay whole dollars ($20 bills only).
- *Interview:* "I store money as integer cents, never floats, so totals are exact to the cent."

### Left join
- The list shows each expense with its machine's name. `leftJoin(machines, …)` keeps every expense; when there's no machine, the name comes back empty. An inner join would have hidden general costs like fuel.
- *Interview:* "I list expenses with a LEFT JOIN to machines, so general costs still appear and repair costs carry their machine's name."

### Client component + `useFormStatus`
- Pages are server components: built on the server, sent as finished HTML. A button that changes while you wait has to run in the browser, so `SaveButton.tsx` starts with `"use client"`.
- `useFormStatus()` is a React hook that tells the button its form is being sent (`pending`). The button shows "Saving…" and is disabled, so a second tap on a slow phone can't save the same expense twice.
- Only the button is a client component; the page and its database queries stay on the server.
- *Interview:* "I keep pages as server components and make only the interactive piece a client component, here a submit button that locks itself with useFormStatus."

---

### Same look on every page (design tokens)
- The older pages (`/cash`, `/machines`, machine detail, Start today, the run page, Finish, loading screens) still used Tailwind's default gray/amber classes. They now use the theme tokens from `globals.css`: `bg-gray-50` → `bg-page`, `bg-white` → `bg-panel`, `border-gray-*` → `border-edge`, `text-gray-900` → `text-ink`, `text-gray-600` → `text-dim`, amber button → `bg-go text-go-ink`, red/green → `text-bad` / `text-ok`.
- Tokens are named by their job, not their color, so switching `data-theme` re-colors every page at once.
- `html { color-scheme: dark; }` tells the browser the app is dark, so native parts (date picker, dropdown lists, scrollbars) are dark too.
- VS Code **Replace in Files** (Ctrl+Shift+H) changed the same line in 5 loading files in one go.

---

## 2026-12-04 · Sprint 3 Session 9: Playwright tests + README

### End-to-end test (Playwright)
- An end-to-end test drives a real browser through the app the way a person would: open a page, type, tap, then check what's on the screen. It tests every layer together: page, server action, database.
- Setup: `pnpm add -D @playwright/test` (dev-only tool), `pnpm exec playwright install --with-deps chromium` (its own Chrome + Linux libraries), tests in `e2e/`, run with `pnpm test:e2e`.
- `playwright.config.ts` uses `devices["Pixel 7"]`, so tests run on a phone-sized screen (the app is mobile-first). `workers: 1` runs tests one at a time because they share one database, and only one run can be open.
- *Interview:* "I cover the main user flow with a Playwright end-to-end test on a phone viewport, so a change that breaks starting a run fails the test before it reaches users."

### Locators
- Tests find elements by what a person sees, not by CSS classes: `getByRole("button", { name: "Start today" })`, `getByLabel("Starting odometer")`, `getByText("In the bag")`.
- If a test can't find a button by its name, a screen reader probably can't either, so these tests also check accessibility for free.
- `expect(...)` waits and retries for a few seconds, so there's no need for manual "sleep" calls while the page loads.
- *Interview:* "I write Playwright locators by role and label, the way users and screen readers find things, so tests survive styling changes."

### webServer + test data that cleans up after itself
- The `webServer` setting starts `pnpm dev` before the tests (or reuses it if it's already running), so one command does everything.
- The run test cancels its own run at the end. Cancelling adds reversal rows instead of deleting, so the test can run again and again. Start from a clean database with `pnpm db:seed` (an old open run would make "Start today" jump back to it).
- *Interview:* "My end-to-end tests start the app themselves and leave the data in a state where they can run again."

### README
- The README replaced the create-next-app template: what VaultRun does, what works today, the stack, how to run it locally, how to run the tests, and the fake-data rule.
- *Interview:* "My README lets a reviewer understand the project in a minute and run it locally in five commands."

### Playwright, two more notes (Dec 4)
- 4 tests: home opens; start a run then cancel it; a full run (start → bank stop → load a machine → finish with a matching count); log an expense. The run tests close their own run at the end (cancel or finish).
- Names match on part of the text: `name: "Save"` also found **Save withdrawal**. Narrow it down to one area first: `getByRole("listitem").filter({ hasText: "Machine 01" }).getByRole("button", { name: "Save" })`.

---

## 2026-12-04 (afternoon): last load per machine + Money page (Sprint 3 closes)

**What we built:** 6 months of fake past runs in the seed, each machine's **last load** on `/machines` and `/machines/[id]`, and a **Money** page (`/money`) with revenue, expenses, profit and miles per month, and per machine for a picked month.

**Seed with `returning()`**
- `db.insert(runs).values(...).returning({ id: runs.id })` hands back the new row's id, so the run's cash moves can point at it.
- The fake runs write the same moves the app writes (bank → run, then run → machine), so every page reads them the normal way.
- *Interview:* "My seed builds realistic history through the same ledger rows the app writes, so the demo exercises the real queries."

**CASE WHEN (a signed sum)**
- `sum(case when to_place = 'machine' then amount else -amount end)` adds money going into a machine and subtracts money coming back out (a fix or a cancel).
- Grouped per machine per run, newest first: the first row with more than $0 is the machine's last load. A cancelled run adds up to $0, so it drops out by itself.
- *Interview:* "Because the ledger is append-only, a balance is a signed sum: CASE WHEN turns direction into a plus or minus sign."

**Promise.all**
- The Money page asks Postgres 6 questions. `await Promise.all([...])` sends them all at once and waits for every answer, instead of one after another.
- Like putting 6 orders in at the counter together instead of waiting for each one before ordering the next.
- *Interview:* "Independent queries run in parallel with Promise.all, so the page waits for the slowest one, not the sum of all."

**Computed value (profit)**
- Profit = revenue − expenses, worked out every time the page loads, never saved in a column.
- A stored total could go stale when an expense is added; a computed one can't disagree with its inputs.
- Revenue = ATM surcharge fees (whole dollars), expenses are in cents, so profit is done in cents: `revenue * 100 − expenses`.
- *Interview:* "I don't store derived numbers like profit; I compute them from the source rows so there's one source of truth."

**useState + a range slider (withdrawals chart)**
- The machine page's chart is now a client component (`"use client"`, `WithdrawalsChart.tsx`): the server fetches every day once and hands the list over; the browser groups it.
- `const [weeks, setWeeks] = useState(12)` is a value React remembers. Dragging the `<input type="range">` calls `setWeeks`, and React redraws the bars with no trip to the server.
- Up to 6 weeks the chart shows one bar per day; longer ranges add the days up into Monday-start weeks (a `Map`).
- A client component can't import a file that talks to the database (that code must stay on the server), so the chart keeps its own small `shortDate`.
- *Interview:* "The server component fetches the data, and a small client component holds the slider state with useState, so the chart redraws instantly in the browser."

**Laptop layout: `lg:` breakpoints + rem (PR #26)**
- Every page sits in one centered column: `mx-auto max-w-5xl` for the overview pages (home, machines, machine detail, money, expenses) and `max-w-md` for Riley's run and cash pages.
- `lg:grid lg:grid-cols-2` only kicks in at 1024px and wider, so laptops get two columns (form | list, details | chart) while phones keep the same single column.
- Tailwind sizes text and spacing in rem (relative to the root font size). Raising `html { font-size }` to 112.5% at 1280px and 125% at 1680px scales the whole app on big monitors with two lines of CSS.
- Gotcha: CSS changes only showed after deleting `.next` (Next.js's build cache) and restarting `pnpm dev`.
- *Interview:* "The app is mobile-first; larger screens opt into extra layout with breakpoint prefixes, and because sizing is in rem, one root font-size rule scales the whole UI on big monitors."

---

## 2026-12-04 · Sprint 3 Session 11: Riley's machine edit form

### Boolean column with a default
- New `machines.has_nfc` column (tap-to-pay card reader yes/no): `boolean("has_nfc").notNull().default(false)`. The migration is one line: `ALTER TABLE "machines" ADD COLUMN "has_nfc" boolean DEFAULT false NOT NULL`.
- The default fills every existing row with "no", so the column can be NOT NULL from day one, and the live site keeps working before the new code ships. I ran it on Neon before merging, like every additive migration.
- *Interview:* "I add NOT NULL columns with a default, so existing rows are filled in one step and the migration is safe to run before the code that uses it."

### UPDATE with Drizzle
- Saving the form (server action `updateMachine` in `src/app/machines/[id]/actions.ts`) changes one row: `db.update(machines).set({ ... }).where(eq(machines.id, id)).returning({ id: machines.id })`, which is SQL `UPDATE machines SET ... WHERE id = 'm03'`.
- `.returning()` hands back the changed row; an empty result means the id didn't exist, so the action throws instead of silently doing nothing.
- The server action re-checks every field (name, area, model required; status from the enum; target float whole dollars in $20 steps), because the browser can't be trusted. Machine details are settings, so editing them in place is fine; cash entries stay append-only.
- *Interview:* "Edits to settings are plain UPDATEs with server-side validation; money stays in an append-only ledger."

### Edit in place: `?edit=1` on the machine page
- No separate edit page: the Edit button links to `/machines/m03?edit=1`. The detail page reads `searchParams`; when `edit` is `"1"` it shows `<EditMachineForm>` where the details list was, and the chart stays beside it. Cancel links back to `/machines/m03`.
- Edit mode lives in the URL, not in React state, so the page stays a server component, the back button leaves edit mode, and a saved edit simply redirects to the plain URL.
- *Interview:* "I put edit mode in the URL as a search param, so one server-rendered page handles view and edit with no client state."

### Prefilled forms: `defaultValue` / `defaultChecked`
- The form gets the machine from the page and starts every box with today's value (`defaultValue={machine.name}`, `defaultChecked={machine.status === status}`), so Riley only changes what she needs.
- "Default" means the browser owns the box after that: no React state needed, and the form still posts plain FormData to the server action.
- The `SaveButton` from the expense form got a `label` prop (`"Save machine"`), so both forms share one "Saving…" button.
- *Interview:* "My edit forms are server-rendered with defaultValue, so they need no client state; one shared submit button handles the pending state."

### Test gotcha
- In the e2e test, `getByText("Yes")` can match both the form's Yes button and a "Yes" on a page Next.js keeps in the background. Scoping it with `page.locator("form").getByText("Yes", { exact: true })` makes it exact.
- Dev gotcha: after changing a shared client component (SaveButton), the dev server served the old version and React showed a "hydration failed" error (server said "Save expense", browser said "Save machine"). `rm -rf .next` + restarting `pnpm dev` fixed it.

---

## 2026-12-06 · Sprint 4 Session 1: upload a receipt and keep the file

### Object storage: files in a "Blob store", the locker number in Postgres
- Receipt photos and PDFs don't go in the database. They go in **object storage** (a file locker); the `expenses` table only keeps the locker number in a new optional column, `receipt_path` (migration 0009, run on Neon before merging).
- The demo uses a **private Vercel Blob** store (Vercel Blob runs on Amazon S3 underneath). Private = every read needs a key, so a receipt can't be opened by someone who guesses its URL.
- On Vercel the app gets a short-lived key automatically (Vercel adds `BLOB_STORE_ID` when the store is connected), so there's no long-lived secret to leak. On my PC and in GitHub Actions, receipts save to a gitignored `.receipts/` folder, so test files never mix with the demo.
- All of this lives in one file, `src/app/expenses/receipts.ts` (`saveReceipt`, `readReceipt`). The private AWS version (Sprint 10) swaps the Blob lines for S3 there; nothing else changes.
- Files get random names (`receipts/<uuid>.jpg`): two receipts called `IMG_0001.jpg` never clash, and nobody can guess one.
- *Interview:* "Files go to object storage and the database keeps a pointer. All storage code sits behind two functions, so moving from Vercel Blob to S3 is a one-file change."

### File upload in a server action
- `<input type="file" name="receipt">` inside the same form: the server action gets it from `formData.get("receipt")` as a `File` (an empty one when nothing was picked, so check `size > 0`).
- The server re-checks the type (JPG, PNG, WebP or PDF: the types the AI can read in Session 2) and the size (4 MB max). Server actions accept 1 MB by default, so `next.config.ts` raises `serverActions.bodySizeLimit` to `4.5mb` (Vercel's own request limit is 4.5 MB).
- Order matters: check everything first, then save the file, then insert the row with its `receipt_path`.
- *Interview:* "Uploads go through the same server action as the form fields; the server validates type and size itself instead of trusting the browser's accept list."

### Route handler: a URL that answers with a file
- `src/app/expenses/receipt/[id]/route.ts` exports `GET`. `/expenses/receipt/12` looks up expense 12's `receipt_path`, reads the file from the store, and sends it back with its `Content-Type`, so the browser shows the photo or PDF.
- A page returns HTML; a route handler returns anything (a file, JSON). It's also the place to check access before handing a private file out (the login check goes here in Sprint 10).
- Headers: `X-Content-Type-Options: nosniff` (the browser never guesses another type) and `Cache-Control: private, no-cache` (only this browser may keep a copy).
- *Interview:* "Private files are served through a route handler that looks up the pointer, checks access, and streams the file, instead of exposing storage URLs."

### Demo passcode
- The public demo has no login until Sprint 10, so receipts need a passcode there: `DEMO_PASSCODE` is set in Vercel (Production and Preview) but not on my PC. The form shows the passcode box only when it's set, and the server action refuses a receipt with the wrong passcode. The page only knows *whether* a passcode exists; its value never leaves the server.
- Same switch will guard the AI call in Session 2, so strangers can't spend AI credits.
- Demo receipts are made-up or harmless samples only (fake-data rule).
- *Interview:* "Until auth existed, I gated the costly features of the public demo behind a server-side passcode."

### Friendly form errors: `useActionState`
- Before: a server action that `throw`s shows Next.js's "This page couldn't load" page, and in production the message itself is hidden (only a code). Riley would lose what she typed.
- Now `addExpense` **returns** an answer instead of throwing: `{ error, saved, values }`. The form moved into a small client component, `ExpenseForm.tsx`, that calls `useActionState(addExpense, nothingYet)`: React passes the server's last answer back as `state`, so the form shows the error in red above Save, or a green "Saved: AutoZone" line after a save.
- React clears a form after its action runs, so the action hands back what was typed (`values`) and the boxes use it as their `defaultValue`. The file and the passcode are never handed back. A `<select>` only takes a new `defaultValue` when React builds it fresh, so it gets `key={machineId}`.
- The page (server component) still reads the database and passes the form plain lists (categories, machines by area); the client component never imports database code.
- Too-big receipts are stopped in the browser before upload with `setCustomValidity` (the server's 4.5 MB limit would otherwise answer with an error page); the server still checks size and type too.
- *Interview:* "My server actions return validation errors as state through useActionState, so the form shows friendly messages and keeps the user's input instead of hitting an error page."

---

## 2026-12-08 · Sprint 4 Session 2: Claude reads a saved receipt

### API key + spend limit
- The app calls Claude through the **Anthropic API**, which is prepaid and billed per use (separate from a Claude chat subscription). Auto-reload is off, so the most it can ever spend is what's loaded.
- In the Claude Console I made a **VaultRun workspace** with a **$5/month spend limit**. Keys are scoped to that workspace, so every call from this app counts toward the cap; past it, the API just refuses.
- **One key per place:** `vaultrun-local` in `.env.local` (gitignored) and `vaultrun-vercel` as a Sensitive variable in Vercel (Production + Preview). If one leaks, I delete that one without breaking the other. `.env.example` lists the name `ANTHROPIC_API_KEY` with no value.
- On the public demo, the AI sits behind the same `DEMO_PASSCODE` as receipt uploads, checked on the server **before** the AI call, because every call costs money.
- *Interview:* "Each environment has its own scoped API key in a capped workspace, and the public demo checks a passcode before any paid call, so a leaked key or a stranger has a hard dollar ceiling."

### Calling Claude from a server action
- `src/app/expenses/ai.ts` is the only file that talks to Claude (`@anthropic-ai/sdk`). `readReceiptWithAi(bytes, type)` sends the receipt as **base64** (the file turned into plain text so it fits in a JSON request): a PDF as a `document` block, a photo or screenshot as an `image` block.
- `new Anthropic()` finds `ANTHROPIC_API_KEY` by itself. Next only reads `.env.local` when `pnpm dev` starts, so a new key needs a restart.
- The server action `readWithAi` (in `actions.ts`) checks the passcode, then the key, then loads the file with the existing `readReceipt`, then asks Claude. Errors come back as friendly messages (wrong key, too many tries, damaged file or monthly limit reached), using the SDK's error classes instead of matching error text.
- Model `claude-opus-5-5` with `effort: "low"`: reading a receipt is simple, so less thinking and lower cost (about 1–2 cents a receipt).
- *Interview:* "The model call lives in one server-side module; the key never reaches the browser, and the action validates access before spending anything."

### System prompt: the rules taped to the clerk's desk
- The **system prompt** is standing instructions sent before every receipt: copy only what's printed, use `null` when a field is missing or unclear, **never guess**, plus what each category means.
- First test: a receipt dated `12/05/2026` came back with the date "Not found". Not a bug: it could be Dec 5 (US) or 12 May (most other countries), and the rules said never guess. Fix: one line telling it these are **US receipts, month first**. Lesson: when the AI gets something "wrong", first check whether the instructions left it ambiguous.
- A second test receipt with the date blacked out still says "Not found": the rule works.
- *Interview:* "I debug prompts like code: when the output was wrong, I found the ambiguity in my instructions and gave the model the missing fact instead of loosening the no-guessing rule."

### Structured output with Zod
- Instead of a chatty answer, Claude must fill in a fixed form: `{ vendor, date, total, category }`, each one a value or `null`. The form is written once with **Zod** (`z.object(...)`); the SDK turns it into a JSON schema for the API and gives back a typed, checked `parsed_output`.
- Category uses the same list as the database enum (`expenseCategoryEnum.enumValues`), so the AI can only pick parts, repairs, supplies or fuel (or null).
- I still don't trust the answer blindly: a date that isn't `YYYY-MM-DD` or a total `toCents` can't read becomes "not found", and the total is cleaned to `34.74`, ready for the amount box.
- Nothing is saved: "Read with AI" under an expense only **shows** what was read. The button disappears after an answer so a second tap can't pay for the same read again. Session 3 puts the answer into the form for Riley to confirm.
- *Interview:* "I use structured outputs with a Zod schema so the model returns typed fields I validate, with explicit nulls for 'not found', and a human confirms before anything is saved."

---

## 2026-12-11 · Sprint 4 Session 3: drop a receipt, the AI fills in the form

### Show/Hide on the passcode boxes
- Both demo passcode boxes on `/expenses` now use one shared client component, `src/components/PasscodeInput.tsx`. A `useState` flag flips the box's `type` between `password` (dots) and `text` (letters).
- The Show button is `type="button"`, so tapping it never sends the form, and it sits **beside** the label, not inside it (a tap inside a label jumps into the box).
- `useId()` gives each box a unique id, so `<label htmlFor={id}>` points at the right box even when two are on the page.
- *Interview:* "Repeated UI became one small component with its own state, so a fix lands in both places at once."

### Drag-and-drop events
- The receipt box sits in a dashed **drop zone**. On a laptop, Riley drags a file from a folder onto it; on a phone she taps "Choose file" as before (phones can't drag files).
- `onDragOver` must call `event.preventDefault()` to say "you may drop here", otherwise the browser opens the file in the tab. `onDrop` reads the file from `event.dataTransfer.files`.
- The dropped file goes **into the normal file box** (`input.files = event.dataTransfer.files`), so Save sends it exactly like a picked file. No second upload path.
- A `dragging` state lights the zone up ("Let go to add this receipt").
- *Interview:* "Drag-and-drop feeds the same file input as the picker, so there's one upload path to validate and test."

### Refs: a handle on a real box on the page
- `useRef` gives React code a direct handle on a real element: `fileInput` (to put the dropped file in) and `form` (to fill in its boxes).
- "Fill in from receipt (AI)" calls the new server action `readNewReceipt(new FormData(form))`: a server action can be called like a normal async function. It checks the passcode, the key and the file, then asks Claude (the shared `askClaude` helper, also used by "Read with AI").
- The answer is written into the boxes through the ref (`box("vendor").value = ...`; the 4 category buttons share one name, so setting the group's value picks one). Only fields the AI **found** are filled; "not found" ones are left alone and the message says so. A date in the future counts as not found.
- **Nothing is saved by the AI.** Riley checks the boxes, fixes what's wrong, and taps Save expense herself. After a save, React empties the form (a `reset` event), which also hides the AI button and message.
- *Interview:* "The model pre-fills an editable form but never writes to the database; a human confirms every value, and unknown fields stay blank instead of guessed."

### Test double: a stand-in AI for tests
- Tests must not call the real Claude: it costs money, needs a key (GitHub Actions has none), and could answer differently each time.
- `FAKE_AI=1` makes `readReceiptWithAi` return a fixed answer (vendor, date, total, and **no** category, to test "not found"). `playwright.config.ts` sets it for the app it starts, and now always starts its own app (`reuseExistingServer: false`), so a running `pnpm dev` with the real key is never used by tests. Stop `pnpm dev` before `pnpm test:e2e`.
- New test "fill in an expense from a dropped receipt": sends a real `drop` event with a file, taps Fill in, checks the 3 found boxes are filled and no category is picked, checks nothing was saved yet, picks Supplies, saves.
- **Why not a stub like `sinon.stub(...).returns(...)`?** A stub swaps a function in memory, so it only works when the test and the code run in the same program (QUnit runs inside the browser with the app). Playwright tests run in one program, the app's server in another (`pnpm dev`), and the Claude call happens on the server, so the test can't reach it. The options are a switch the server reads (`FAKE_AI`, simplest) or a fake HTTP server posing as the Anthropic API (`ANTHROPIC_BASE_URL`, no test code in the app, more moving parts). Unit tests (later) can stub like sinon: `vi.mock` / `vi.fn().mockResolvedValue(...)` in Vitest.
- `toPass()` retries a step until it works: right after the page loads, React may not be listening yet.
- *Interview:* "I swap the LLM for a deterministic test double in end-to-end tests, so CI is free, keyless and repeatable, and I test the real model separately by hand. Because the call happens on the server, I fake it at the server, not with an in-test stub."

---

## 2026-12-11 · Sprint 4 Session 4: edit a saved expense

### Audit trail: when and why a number changed
- Two new optional columns on `expenses`: `edited_at` (when) and `edit_note` (why). Migration `0010_expense_edit_note` (named with `pnpm db:generate --name expense_edit_note`, so the file name is readable). Neon was migrated **before** the merge, so the live demo never asks for a column that isn't there.
- The reason is a **must**: the form won't send without it, and the server checks it again (3 to 200 letters). The list shows "Edited Dec 11: Typo: it was $43.99" under the row.
- Expenses are edited in place (they're not cash). Cash entries still never change: a cash fix is a new entry with a reason (F10).
- *Interview:* "Edits to money records carry a required reason and a timestamp, so months later anyone can see why a number changed."

### One set of rules for two forms
- New and edit forms check the same boxes, so the checks moved into one helper, `checkExpenseFields(formData)`, used by both `addExpense` and the new `updateExpense`. It gives back clean values or the first problem's words.
- `updateExpense` = the helper + the reason + `db.update(expenses).set({ ...fields, editedAt: new Date(), editNote }).where(eq(expenses.id, id)).returning()`. No row back = wrong id. Then `revalidatePath` + `redirect("/expenses")` to leave edit mode.
- Edit mode is in the URL, like the machine form: `/expenses?edit=12` swaps the new-expense form for `EditExpenseForm` (boxes start with the saved values via `defaultValue`; `key={id}` gives a fresh form per expense). A wrong id shows the 404 page. The receipt can't be changed here.
- *Interview:* "Create and update share one validation function, so a rule changes in one place and both paths stay consistent."

### Test: find MY row with `filter`
- `page.getByRole("listitem").filter({ hasText: vendor })` narrows the list to the one row with this test's unique vendor name, then `row.getByRole("link", { name: "Edit" })` taps that row's Edit link only.
- The test also checks the browser stops a save with no reason (still on `?edit=`), then saves with one and sees the new amount and the reason in the row.
- *Interview:* "My end-to-end tests create their own uniquely named data and scope locators to it, so they don't depend on what else is in the shared database."

---

## 2026-12-14 · Sprint 5 Session 1: a place to store repair manuals

### Embedding: meaning as numbers
- An **embedding model** (a separate AI, not Claude) reads a piece of text and returns a list of numbers that stands for its meaning. Similar meaning = similar numbers, so "cash jam" and "notes stuck in the dispenser" land close together even with no shared words.
- The length of the list (here **1024**) is fixed by the model, not by the text: 3 lines or a full page both get exactly 1024 numbers. It's a count, with no unit.
- **pgvector** is a Postgres add-on that stores these lists and compares them. Each database switches it on once with `CREATE EXTENSION IF NOT EXISTS vector;` (`\dx` in psql lists what's on). Drizzle only writes SQL for tables, so this went in a **custom migration**: `pnpm db:generate --custom --name enable_pgvector` makes an empty `0011_enable_pgvector.sql` to fill in by hand.
- *Interview:* "I used pgvector inside Postgres instead of a separate vector database, so app data and embeddings share one database, one backup and one set of migrations."

### Vector column and the `manual_chunks` table
- `vector("embedding", { dimensions: 1024 })` in `schema.ts` becomes `"embedding" vector(1024)` in migration `0012_manual_chunks`. Other columns: `manual`, `model`, `page`, `content`, `created_at`.
- `embedding` is optional on purpose: the text goes in first, and the next session adds the numbers. While the column is empty, changing 1024 later is a cheap migration.
- Neon was migrated **before** the merge, like every additive migration.
- *Interview:* "Each chunk row keeps its source and page number next to its embedding, so every answer can cite where it came from."

### Chunk: one page, not one manual
- One embedding for a whole manual would blur every topic into "this is about ATMs." Cutting it into **chunks** (one page each, one row each) lets search find the right page, lets the answer say "see page 3", and means only the 2–3 best pages are sent to Claude (cheaper and more accurate).
- The public repo gets a **made-up** sample manual (`manuals/sample-atm-service-manual.md`, 6 `## Page N` sections = 6 chunks). Real manufacturer manuals go in `manuals/private/`, which `.gitignore` blocks (`git check-ignore -v` proves it).
- Coming in Session 3: error codes like "E101" carry no meaning for an embedding, so search will be **hybrid**: exact keyword match for codes + meaning search, results merged.
- *Interview:* "I chunk by page because retrieval should return the smallest piece that answers the question and can still be cited."

---

## 2026-12-17 · Sprint 5 Session 2: turning manual pages into embeddings

### Embeddings API: why Voyage
- Anthropic has no embeddings model, so VaultRun uses a second AI just for this: **Voyage AI** (`voyage-4-lite`, run by MongoDB; key from MongoDB Atlas → AI Model APIs). Claude still writes the answers; Voyage only turns text into numbers so pgvector can find the right pages first.
- Picked over a free local model because the local one is ~340 MB, too big for a Vercel function, and Voyage is free at this size (200 million free tokens; the sample manual is ~600).
- All calls go through one function, `embed(texts, inputType)` in `src/lib/embeddings.ts`: a plain `fetch` POST with the key in the `Authorization` header. Model and size (1024) are set once there, so switching providers later = change one file + re-run the load script.
- The key lives only in `.env.local` (git-ignored); `.env.example` lists `VOYAGE_API_KEY=` with no value.
- *Interview:* "I used Voyage for embeddings because Anthropic has none, it fits serverless hosting and it's free at this scale; it's wrapped in one function, so the provider is swappable."

### input_type: document vs query
- The same model must embed both the stored pages and the questions, or the numbers can't be compared.
- `input_type: "document"` for manual pages, `"query"` for a question. Voyage tunes each side slightly so a short question lands near the long page that answers it.
- Embeddings are not synonyms: they are one set of scores describing meaning. "cash jam" and "notes stuck in the dispenser" share no words but get similar scores.
- *Interview:* "Stored chunks are embedded as documents and user questions as queries, with the same model and dimension."

### Batch + a re-runnable load script
- `pnpm manuals:load` (`src/db/load-manuals.ts`) reads `manuals/*.md` (and `manuals/private/` on Riley's computer), cuts each file at `## Page N`, and sends all pages of a manual to Voyage in **one request** (a batch: fewer calls, kinder to rate limits).
- It deletes the manual's old rows and inserts the new ones in **one transaction**, so running it twice still leaves exactly 6 rows (checked with `vector_dims(embedding)` = 1024 in psql).
- Neon (the demo database) was loaded with a one-off ` DATABASE_URL="..." pnpm manuals:load` (leading space keeps the password out of shell history; a variable set on the command line wins over `--env-file`).
- Gotcha: `ECONNREFUSED 127.0.0.1:5432` = local Postgres not running → open Docker Desktop, `docker compose up -d`.
- *Interview:* "My load script is idempotent: it replaces a manual's chunks in one transaction, so re-running it after a manual changes never creates duplicates."

---

## 2026-12-19 · Sprint 5 Session 3: hybrid search over the repair manuals

### HNSW index
- An **index** is a separate structure Postgres keeps next to a table (not rows in it). Postgres builds it, keeps it up to date on every insert/delete, and decides by itself when to use it.
- **HNSW** (from pgvector) links each page's embedding to its nearby pages, with a few "highway" layers on top. A search hops from neighbor to closer neighbor instead of measuring the distance to every page. It's approximate but much faster on thousands of pages; with 6 pages Postgres just reads them all.
- In Drizzle: `index("manual_chunks_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops"))` in `schema.ts` → `pnpm db:generate` writes `CREATE INDEX … USING hnsw` (migration 0013). `vector_cosine_ops` = measure closeness with cosine distance (`<=>`), the same as the search.
- *Interview:* "I added a pgvector HNSW index with cosine ops so nearest-neighbor search scales past a full table scan."

### Hybrid search
- Two searches over the same `manual_chunks` table: **meaning search** (`ORDER BY embedding <=> question`, Drizzle's `cosineDistance`) and **code search** (pages whose text contains the exact error code, `ILIKE '%E101%'`).
- Why both: an error code like "E310" has no meaning for an embedding, so meaning search alone can miss it; plain words like "money stuck" have no code, so they need meaning search.
- The question's embedding is never stored: it lives in memory for one search. Only the pages are stored. The search ranks whole rows, so a result is a whole page (`content` column).
- `findErrorCodes()` picks codes out of the question with a regex (1–3 letters + 2–5 digits). No code → no second query.
- *Interview:* "Riley searches by error code, so I built hybrid retrieval: vector similarity plus exact code matching over the same chunks."

### Reciprocal Rank Fusion (RRF)
- Merges two ranked lists: each list gives a page `1 / (60 + place)`; a page found by both lists gets points twice and rises to the top.
- Uses places, not raw scores, because a cosine distance and a yes/no match can't be added. 60 is the standard constant.
- Tested from the terminal first with `pnpm manuals:search "E101 on the screen"` (pages 3 and 2, "meaning + code"), then on the new `/repairs` page (plain GET form, `?q=`).
- This is the **R** (retrieval) in RAG; Session 4 adds the **G**: Claude answers from these pages with page numbers, or says "not in the manuals".
- *Interview:* "I fused the vector and keyword result lists with Reciprocal Rank Fusion, which merges by rank so the two scoring scales never have to match."

---

## 2026-12-21 · Sprint 5 Session 4: Claude answers repair questions with page citations

### Grounding
- Search always returns the closest 3 pages, even when none of them answer the question. "Closest" is not "correct".
- **Grounding** = the model may only answer from the pages we send, like an open-book exam. The rules (system prompt) say "Use only the pages you are given", and the message holds the 3 pages plus the question (`src/app/repairs/ai.ts`).
- This is the **G** (generation) in RAG: `searchManuals()` finds the pages, `answerFromPages()` writes the answer from them.
- *Interview:* "I ground the model in retrieved manual pages, so it answers from our sources instead of general knowledge."

### Citation, checked by code
- Claude fills in a form (structured output, Zod): `found`, plus steps that each carry a `source` number (1, 2 or 3).
- A prompt rule is a strong request, not a guarantee. So the server checks every source number. If one points at a page we never sent, the whole answer is thrown away: a repair with a missing step is worse than no answer.
- The check proves the page exists, not that the step says what the page says. That's why each step links to its page, and why evals come next (Sprint 6).
- The browser sends back only the page **ids**; the server loads the text from our own database. Anyone can change what a browser sends, but this way nobody can slip in their own "manual page".
- Bug found on the first real test: searching again for the answer meant 2 Voyage calls per question, and the free tier allows 3 a minute (`429` = too many requests). Loading the pages by id cut it to 1.
- *Interview:* "Every step cites its source page, and the server rejects the answer if a citation points at a page we never retrieved."

### Abstain
- **Abstain** = say "Not in the manuals" on purpose instead of guessing. `found: false` is part of the form, so "I don't know" is a normal answer, not an error.
- Tested with a question the manual doesn't cover ("how do I change the wifi password").
- *Interview:* "I gave the model an explicit way to say it doesn't know, because a wrong repair step costs more than no answer."

---

## 2026-12-23 · Sprint 5 Session 5: Repair notes, searched together with the manuals

### Graceful degradation
- **Graceful degradation** = when one part breaks, the app does a bit less instead of failing completely.
- Saving a fix has two parts: the database (must work) and the embedding from Voyage (an outside service that can be down or rate limited). So the note is saved **first** and embedded **after** (`saveRepairNote` in `src/app/machines/[id]/actions.ts`).
- If Voyage fails, the note stays and its `embedding` is empty. Search can still find it by its exact error code, just not by meaning.
- *Interview:* "The note is saved before the embedding call, so an outage at the AI provider never loses the user's data."

### Backfill
- **Backfill** = going back to fill in data that older rows are missing.
- `pnpm notes:embed` finds notes with an empty embedding and sends them to Voyage in one batch. It's safe to run again: the first run filled in 3 notes, the second 0.
- *Interview:* "I wrote a backfill script that's safe to re-run, so rows that missed their embedding catch up later."

### One search over two tables
- Notes and manual pages stay in separate tables because they have different fields: a page has a page number, a note belongs to a machine (foreign key).
- What gets embedded is the whole note as one text: error code + problem + fix. So a question about the symptom or about the fix can find it.
- One question = one Voyage call. The same 1,024 numbers are compared with both tables. That's fair because the same model made all of them.
- Each source has a limit (3 pages, 2 notes), so many notes about one error can't push out the manual page.
- "the display is dark" finds the note "Screen stays black but the fan is running" with no words in common.
- *Interview:* "I search two sources with one query embedding, merge the results with RRF, and cap each source so neither crowds out the other."

### Sources aren't equally reliable
- A manual page is official. A note is what worked once, on one machine. The prompt tells Claude to word a note as something to check, and to follow the manual if they disagree.
- Limit found while testing: a page that says "see page 1" doesn't bring page 1 along, so a safety step written only there can be missing from the answer. A good case for the evals in Sprint 6.
- *Interview:* "My assistant cites two kinds of sources, and the prompt ranks the official manual above personal notes."

### Answer first, sources on tap (same day)
- Before: Search showed 5 cards, then a second button asked Claude. Now one tap runs both steps in one server action: search, then Claude. A source opens under its step when its link is tapped.
- The search form used to be a GET form, which puts what you type in the page's address. The new form also carries the demo passcode, and a secret must never be in an address (it ends up in browser history and server logs). A server action sends it in the request body instead.
- If Claude can't answer (wrong passcode, too many requests), the screen shows the closest matches. That's graceful degradation again: a bit less, not nothing.
- The house button is one shared component, `src/components/HomeLink.tsx`, used by 8 pages, so changing the icon later is a one-file edit. An icon has no words, so `aria-label="Home"` gives screen readers (and the browser tests) a name for it.
- The home screen had four copies of the same box. Now it's one component, `src/components/HomeRow.tsx`, used four times with different props (link, icon, title, label). Same look everywhere, and a change happens in one place.
- *Interview:* "The answer comes first and each citation expands in place, so the screen stays simple but every step can still be checked."

### Shorter phone screens (same day, evening)
- **Progressive disclosure:** show what's needed most, and open the rest on tap. Five pages went from 2 to 2.5 phone screens down to about 1 (Home: 1.4, because problem machines always show).
- **`<details>` and `<summary>`:** the browser's own open/close box. No `useState`, no JavaScript, and it works with the keyboard. One small component, `src/components/Fold.tsx`, wraps it, and all five pages reuse it.
- **URL state:** the picked month on Money lives in the address (`/money?month=2026-10`), not in React's memory. Refresh, Back and shared links all land on the same month. The bars are plain links.
- A box inside a closed `<details>` is still part of its form, so a folded note is sent with the expense.
- Status words and colors moved to one file, `src/components/machine-status.ts`, so Home, the list and the machine page can't disagree.
- **Expand all** is one client component, `src/components/ExpandAll.tsx`. Every fold carries a `data-fold` mark, and the button opens the marked ones on its own page (`closest("main")`), so adding it to a page is one line. Icon only on a phone, icon and words on a computer; `sr-only` keeps the words for screen readers.
- Two columns line up when they share a grid: headings in row 1, boxes in row 2.
- A flaky test (passes most times, fails sometimes) had a real cause: it moved the slider before React was listening, then kept setting the same value, which counts as no change. Now it moves away first, so every retry is a real change.
- Tests had to change with the screens: Playwright's `getByRole` skips hidden things, so a test opens a fold first, like a person would.
- *Interview:* "I used progressive disclosure to cut five mobile pages to about one screen each, with native `<details>` so it needed no client-side JavaScript."


### iPhone date box (same day, last fix)
- **`box-sizing`:** decides if padding and border count inside a box's width or get added on top. iPhones add them on top for date inputs, so a `w-full` date box stuck out by 26px (24 of padding, 2 of border) and the page slid sideways.
- The fix: the border and padding sit on an outer box, and the date input inside has none, so there is nothing extra to add.
- Chrome's phone view only changes the screen size. It is still Chrome, so iPhone-only bugs need a real iPhone.
- Page titles, form buttons and money boxes now use the same font and size on every page except Home.
- *Interview:* "A layout bug only showed on a real iPhone, so I measured the overflow, matched it to the padding, and fixed the cause."
- A width limit inside another width limit only shows on some phones: `max-w-sm` (384px) left a gap on a 440px iPhone, but not on a 412px one. Now only the page itself sets the limit.
