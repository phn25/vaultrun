import { and, eq, gte, or } from "drizzle-orm";
import NextLink from "next/link";
import { connection } from "next/server";

import { dollars } from "@/app/expenses/money";
import { cashAtHome } from "@/app/run/bag";
import { statusLabels } from "@/components/MachineCard";
import { db } from "@/db";
import { cashMoves, expenses, machines, runs, type Machine, type MachineStatus } from "@/db/schema";

// Lower number = shown higher in its area
const problemRank: Record<MachineStatus, number> = {
  offline: 0,
  "needs-service": 1,
  active: 2,
};

// Status dot color for each machine status (tokens from globals.css)
const dotColors: Record<MachineStatus, string> = {
  active: "bg-ok",
  "needs-service": "bg-warn",
  offline: "bg-bad",
};

export default async function Home() {
  await connection(); // wait for a real visitor, so data is always fresh

  // Dates where Riley lives, not the server's (Vercel runs on UTC)
  const timeZone = "America/New_York";
  const now = new Date();
  const today = now.toLocaleDateString("en-CA", { timeZone }); // "2026-11-28"
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const hour = Number(now.toLocaleString("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }));
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const prettyDate = now.toLocaleDateString("en-US", { timeZone, weekday: "long", month: "long", day: "numeric" });

  const machineRows = await db.select().from(machines).orderBy(machines.area, machines.id);
  const finishedRuns = await db
    .select()
    .from(runs)
    .where(and(eq(runs.status, "finished"), gte(runs.date, yearStart)));

  // Miles for one run = end odometer − start odometer
  const milesOf = (run: (typeof finishedRuns)[number]) => (run.endOdometer ?? run.startOdometer) - run.startOdometer;
  const milesToday = finishedRuns.filter((run) => run.date === today).reduce((sum, run) => sum + milesOf(run), 0);
  const milesThisYear = finishedRuns.reduce((sum, run) => sum + milesOf(run), 0);

  // Is a run still going? Then the main button continues it
  const [openRun] = await db
    .select({ id: runs.id })
    .from(runs)
    .where(eq(runs.status, "in-progress"))
    .limit(1);

  // Cash at home = every move into home − every move out of home
  const homeMoves = await db
    .select()
    .from(cashMoves)
    .where(or(eq(cashMoves.fromPlace, "home"), eq(cashMoves.toPlace, "home")));
  const atHome = cashAtHome(homeMoves);

  // Spent this month = this month's expenses added up (stored in cents)
  const monthExpenses = await db.select().from(expenses).where(gte(expenses.date, `${today.slice(0, 7)}-01`));
  const spentCents = monthExpenses.reduce((sum, expense) => sum + expense.amountCents, 0);

  const countOf = (status: MachineStatus) => machineRows.filter((m) => m.status === status).length;

  // Group machines by area: { North: [...], South: [...] }
  const byArea = Map.groupBy(machineRows, (m) => m.area);

  // Problems first inside each area: offline, then needs service, then running
  for (const list of byArea.values()) {
    list.sort((a, b) => problemRank[a.status] - problemRank[b.status]);
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page pb-28 text-ink sm:px-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      {/* Laptop (lg): numbers and boxes left, machines right */}
      <header className="border-b border-edge px-4 pt-5 pb-4 lg:border-b-0">
        <p className="font-wordmark text-2xl">VaultRun</p>
        <h1 className="mt-4 font-num text-4xl font-bold">{greeting}</h1>
        <p className="text-dim">{prettyDate}</p>

        <div className="mt-4 grid grid-cols-2 rounded-xl border border-edge bg-panel">
          <Stat value={`${milesToday.toLocaleString()} mi`} label="Driven today" />
          <Stat value={`${milesThisYear.toLocaleString()} mi`} label={`Driven in ${today.slice(0, 4)}, for taxes`} divider />
        </div>

        <div className="mt-3 grid grid-cols-3 rounded-xl border border-edge bg-panel">
          <Stat value={countOf("active")} label="Running" color="text-ok" />
          <Stat value={countOf("needs-service")} label="Need service" color="text-warn" divider />
          <Stat value={countOf("offline")} label="Offline" color="text-bad" divider />
        </div>

        <NextLink
          href="/cash"
          className="mt-3 flex items-center justify-between rounded-xl border border-edge bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
        >
          <span>
            <span className="block font-num text-2xl font-bold">${atHome.toLocaleString()}</span>
            <span className="text-sm text-dim">Cash at home</span>
          </span>
          <span className="text-dim">Move cash →</span>
        </NextLink>

        <NextLink
          href="/expenses"
          className="mt-3 flex items-center justify-between rounded-xl border border-edge bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
        >
          <span>
            <span className="block font-num text-2xl font-bold">{dollars(spentCents)}</span>
            <span className="text-sm text-dim">Expenses this month</span>
          </span>
          <span className="text-dim">Log expense →</span>
        </NextLink>

        <NextLink
          href="/money"
          className="mt-3 flex items-center justify-between rounded-xl border border-edge bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
        >
          <span>
            <span className="block font-num text-2xl font-bold">Money</span>
            <span className="text-sm text-dim">Revenue, profit and miles by month</span>
          </span>
          <span className="text-dim">See money →</span>
        </NextLink>

        <NextLink
          href="/repairs"
          className="mt-3 flex items-center justify-between rounded-xl border border-edge bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
        >
          <span>
            <span className="block font-num text-2xl font-bold">Repair help</span>
            <span className="text-sm text-dim">Search the manuals by error code or problem</span>
          </span>
          <span className="text-dim">Search →</span>
        </NextLink>
      </header>

      <section className="px-4 pt-5">
        <h2 className="font-num text-3xl font-bold">Your machines</h2>
        <p className="text-dim">Tap a machine for its details.</p>

        {[...byArea].map(([area, list]) => (
          <div key={area} className="mt-4 overflow-hidden rounded-xl border border-edge bg-panel">
            <div className="flex items-baseline justify-between px-4 py-3">
              <h3 className="font-bold">{area}</h3>
              <span className="text-sm text-dim">{list.length} machines</span>
            </div>
            {list.map((m) => (
              <MachineRow key={m.id} machine={m} />
            ))}
          </div>
        ))}
      </section>

      {/* Main button stays at the bottom of the screen, easy to reach with a thumb */}
      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-page from-60% to-transparent px-4 pt-6 pb-4">
        <NextLink
          href={openRun ? `/run/${openRun.id}` : "/run/start"}
          className="mx-auto block max-w-md rounded-2xl bg-go p-4 text-center font-num text-2xl font-bold text-go-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.98]"
        >
          {openRun ? "Continue run" : "Start today"}
        </NextLink>
      </div>
    </main>
  );
}

// One number with a small label under it
function Stat({ value, label, color = "", divider = false }: { value: string | number; label: string; color?: string; divider?: boolean }) {
  return (
    <div className={`px-3 py-2 ${divider ? "border-l border-edge" : ""}`}>
      <p className={`font-num text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-sm text-dim">{label}</p>
    </div>
  );
}

// One machine: number, status dot + word, model, target float
function MachineRow({ machine }: { machine: Machine }) {
  return (
    <NextLink
      href={`/machines/${machine.id}`}
      className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 border-t border-edge px-4 py-3 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
    >
      <span className="font-num text-3xl font-bold">{machine.id.slice(1)}</span>
      <span>
        <span className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${dotColors[machine.status]}`} />
          {statusLabels[machine.status]}
        </span>
        <span className="text-sm text-dim">{machine.model}</span>
      </span>
      <span className="text-right">
        <span className="block font-num text-xl font-semibold">${machine.targetFloat.toLocaleString()}</span>
        <span className="text-xs text-dim">target</span>
      </span>
    </NextLink>
  );
}
