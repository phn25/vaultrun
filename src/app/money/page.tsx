import { and, eq, gte, sql } from "drizzle-orm";
import NextLink from "next/link";
import { connection } from "next/server";

import { dollars } from "@/app/expenses/money";
import { db } from "@/db";
import { dailyTransactions, expenses, machines, runs } from "@/db/schema";

// "2026-12-03" → "2026-12" (the month a date belongs to), done by Postgres
const monthOf = (date: typeof dailyTransactions.date | typeof expenses.date | typeof runs.date) =>
  sql<string>`to_char(${date}, 'YYYY-MM')`;

export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await connection(); // wait for a real visitor, so data is always fresh

  // The last 6 months where Riley lives, newest first: ["2026-12", "2026-11", …]
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); // "2026-12-04"
  const months = lastMonths(today, 6);
  const firstDay = `${months[months.length - 1]}-01`; // "2026-07-01"

  // Which month to split by machine: ?month=2026-11, or this month
  const { month } = await searchParams;
  const picked = month && months.includes(month) ? month : months[0];

  const revenueMonth = monthOf(dailyTransactions.date);
  const expenseMonth = monthOf(expenses.date);
  const runMonth = monthOf(runs.date);

  // Promise.all: send all 6 questions to Postgres at once, then wait for every answer
  const [revenueByMonth, expensesByMonth, milesByMonth, revenueByMachine, expensesByMachine, machineRows] = await Promise.all([
    // Revenue = ATM surcharge fees (whole dollars), per month
    db
      .select({ month: revenueMonth, total: sql<number>`sum(${dailyTransactions.surchargeRevenue})::int` })
      .from(dailyTransactions)
      .where(gte(dailyTransactions.date, firstDay))
      .groupBy(revenueMonth),
    // Expenses (cents), per month
    db
      .select({ month: expenseMonth, total: sql<number>`sum(${expenses.amountCents})::int` })
      .from(expenses)
      .where(gte(expenses.date, firstDay))
      .groupBy(expenseMonth),
    // Miles = end odometer − start odometer of finished runs, per month
    db
      .select({ month: runMonth, total: sql<number>`sum(${runs.endOdometer} - ${runs.startOdometer})::int` })
      .from(runs)
      .where(and(eq(runs.status, "finished"), gte(runs.date, firstDay)))
      .groupBy(runMonth),
    // The picked month, per machine
    db
      .select({ machineId: dailyTransactions.machineId, total: sql<number>`sum(${dailyTransactions.surchargeRevenue})::int` })
      .from(dailyTransactions)
      .where(eq(revenueMonth, picked))
      .groupBy(dailyTransactions.machineId),
    db
      .select({ machineId: expenses.machineId, total: sql<number>`sum(${expenses.amountCents})::int` })
      .from(expenses)
      .where(eq(expenseMonth, picked))
      .groupBy(expenses.machineId),
    db.select({ id: machines.id, name: machines.name }).from(machines).orderBy(machines.id),
  ]);

  // Turn each list into a lookup: { "2026-11" → 1234 }
  const revenue = new Map(revenueByMonth.map((row) => [row.month, row.total]));
  const spent = new Map(expensesByMonth.map((row) => [row.month, row.total]));
  const miles = new Map(milesByMonth.map((row) => [row.month, row.total]));
  const machineRevenue = new Map(revenueByMachine.map((row) => [row.machineId, row.total]));
  const machineSpent = new Map(expensesByMachine.map((row) => [row.machineId ?? "none", row.total])); // "none" = no machine picked

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <NextLink href="/" className="text-sm text-dim hover:underline">
        ← Home
      </NextLink>
      <h1 className="mt-2 text-2xl font-bold">Money</h1>
      <p className="mt-1 text-sm text-dim">Revenue = ATM surcharge fees from the processor reports. Profit = revenue − expenses.</p>

      {/* Phone: one column. Laptop (lg): months left, machines right */}
      <div className="gap-8 lg:grid lg:grid-cols-2 lg:items-start">
        <section>
          <h2 className="mt-6 font-bold">By month</h2>
          <p className="text-sm text-dim">Tap a month to see it by machine.</p>
          <ul className="mt-2 space-y-2">
            {months.map((key) => (
              <li key={key}>
                <NextLink
                  href={`/money?month=${key}`}
                  aria-current={key === picked ? "page" : undefined}
                  className={`block rounded-xl border bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route ${key === picked ? "border-route" : "border-edge"}`}
                >
                  <span className="flex items-baseline justify-between">
                    <span className="font-semibold">{monthName(key)}</span>
                    <span className="text-sm text-dim">{(miles.get(key) ?? 0).toLocaleString()} mi</span>
                  </span>
                  <Money revenueDollars={revenue.get(key) ?? 0} spentCents={spent.get(key) ?? 0} />
                </NextLink>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mt-6 font-bold">By machine, {monthName(picked)}</h2>
          <ul className="mt-2 overflow-hidden rounded-xl border border-edge bg-panel">
            {machineRows.map((m) => (
              <li key={m.id} className="border-t border-edge px-3 py-2 first:border-t-0">
                <span className="font-semibold">{m.name}</span>
                <Money revenueDollars={machineRevenue.get(m.id) ?? 0} spentCents={machineSpent.get(m.id) ?? 0} />
              </li>
            ))}
            <li className="border-t border-edge px-3 py-2">
              <span className="font-semibold">Not tied to a machine</span>
              <span className="block text-sm text-dim">Fuel, supplies and other costs: {dollars(machineSpent.get("none") ?? 0)}</span>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}

// Revenue, expenses and profit side by side. Profit is computed here, never stored.
function Money({ revenueDollars, spentCents }: { revenueDollars: number; spentCents: number }) {
  const profitCents = revenueDollars * 100 - spentCents;
  return (
    <span className="mt-1 grid grid-cols-3 gap-2 text-sm">
      <Amount label="Revenue" cents={revenueDollars * 100} />
      <Amount label="Expenses" cents={spentCents} />
      <Amount label="Profit" cents={profitCents} color={profitCents < 0 ? "text-bad" : "text-ok"} />
    </span>
  );
}

function Amount({ label, cents, color = "" }: { label: string; cents: number; color?: string }) {
  return (
    <span>
      <span className={`block font-num text-lg font-semibold ${color}`}>{dollars(cents)}</span>
      <span className="text-xs text-dim">{label}</span>
    </span>
  );
}

// "2026-12-04", 3 → ["2026-12", "2026-11", "2026-10"]
function lastMonths(today: string, count: number) {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => new Date(Date.UTC(year, month - 1 - i, 1)).toISOString().slice(0, 7));
}

// "2026-11" → "November 2026"
function monthName(key: string) {
  return new Date(`${key}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
