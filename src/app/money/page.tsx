import { and, eq, gte, sql } from "drizzle-orm";
import NextLink from "next/link";
import { connection } from "next/server";

import { dollars } from "@/app/expenses/money";
import { ExpandAll } from "@/components/ExpandAll";
import { Fold } from "@/components/Fold";
import { HomeLink } from "@/components/HomeLink";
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

  // Which month to show: ?month=2026-11 in the address, or this month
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

  // Profit is computed here, never stored: revenue (dollars) × 100 − expenses (cents)
  const profitOf = (key: string) => (revenue.get(key) ?? 0) * 100 - (spent.get(key) ?? 0);
  const profit = profitOf(picked);
  const tallest = Math.max(1, ...months.map((key) => Math.abs(profitOf(key)))); // the biggest bar = 100% high
  const place = months.indexOf(picked); // 0 = this month, 5 = the oldest one
  const shortName = monthName(picked).split(" ")[0]; // "November"

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <HomeLink />
      <div className="mt-2 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Money</h1>
          <p className="mt-1 text-sm text-dim">
            <span className="block">Revenue = ATM surcharge fees.</span>
            <span className="block">Profit = revenue − expenses.</span>
          </p>
        </div>
        <ExpandAll />
      </div>

      {/* Phone: one column. Laptop (lg): the month left, the bars right */}
      <div className="mt-4 grid gap-3 lg:grid-cols-2 lg:gap-6">
        {/* One month at a time */}
        <section className="rounded-xl border border-edge bg-panel px-4 py-3">
          <div className="flex items-center justify-between">
            <MonthArrow month={months[place + 1]} label="Previous month" sign="‹" />
            <h2 className="font-bold">{monthName(picked)}</h2>
            <MonthArrow month={months[place - 1]} label="Next month" sign="›" />
          </div>
          <p className={`text-center font-num text-4xl font-bold ${profit < 0 ? "text-bad" : "text-ok"}`}>{dollars(profit)}</p>
          <p className="text-center text-sm text-dim">{place === 0 ? "Profit so far" : "Profit"}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-edge pt-2">
            <Fact label="Revenue" value={dollars((revenue.get(picked) ?? 0) * 100)} />
            <Fact label="Expenses" value={dollars(spent.get(picked) ?? 0)} />
            <Fact label="Driven" value={`${(miles.get(picked) ?? 0).toLocaleString()} mi`} />
          </div>
        </section>

        {/* Six bars, oldest first. Each bar is a link that puts its month in the address */}
        <section className="rounded-xl border border-edge bg-panel px-4 py-3">
          <h2 className="text-sm font-bold">Profit by month</h2>
          <ul className="mt-2 grid grid-cols-6 gap-2">
            {[...months].reverse().map((key) => {
              const isPicked = key === picked;
              const loss = profitOf(key) < 0; // a month that lost money gets a red bar and a minus sign
              return (
                <li key={key}>
                  <NextLink
                    href={`/money?month=${key}`}
                    scroll={false} // stay where she is on the page
                    aria-current={isPicked ? "page" : undefined}
                    aria-label={`${monthName(key)}, profit ${dollars(profitOf(key))}`}
                    className="block rounded-lg text-center focus-visible:outline-3 focus-visible:outline-route"
                  >
                    <span className="flex h-32 flex-col justify-end">
                      <span className={`font-num text-sm font-semibold ${isPicked ? "text-ink" : "text-dim"}`}>
                        {thousands(profitOf(key))}
                      </span>
                      <span
                        className={`mx-auto mt-1 w-full max-w-14 rounded-t ${loss ? "bg-bad" : "bg-route"} ${isPicked ? "" : "opacity-40"}`}
                        style={{ height: `${(Math.abs(profitOf(key)) / tallest) * 80}%` }} // 80%: leaves room for the number
                      />
                    </span>
                    <span className={`block border-t border-edge py-1 text-xs ${isPicked ? "font-bold text-ink" : "text-dim"}`}>
                      {monthName(key).slice(0, 3)}
                    </span>
                  </NextLink>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-xs text-dim">Tap a month to see it. {monthName(months[0]).split(" ")[0]} isn&apos;t finished yet.</p>
        </section>

        <div className="lg:col-span-2">
          <Fold title={<span className="font-bold">Profit by machine, {shortName}</span>}>
            <ul className="border-t border-edge">
              {machineRows.map((m) => (
                <ProfitRow
                  key={m.id}
                  name={m.name}
                  cents={(machineRevenue.get(m.id) ?? 0) * 100 - (machineSpent.get(m.id) ?? 0)}
                />
              ))}
              {/* Costs no machine was picked for, so they only take money away */}
              <ProfitRow name="No machine (fuel, supplies)" cents={0 - (machineSpent.get("none") ?? 0)} />
            </ul>
          </Fold>
        </div>
      </div>
    </main>
  );
}

// ‹ or ›. At the first or last month there is nowhere to go, so it's a gray sign instead of a link
function MonthArrow({ month, label, sign }: { month?: string; label: string; sign: string }) {
  const size = "grid size-11 place-items-center text-2xl";
  if (!month) {
    return (
      <span aria-hidden="true" className={`${size} text-dim opacity-40`}>
        {sign}
      </span>
    );
  }
  return (
    <NextLink
      href={`/money?month=${month}`}
      scroll={false}
      aria-label={label}
      className={`${size} rounded-lg text-route active:bg-edge focus-visible:outline-3 focus-visible:outline-route`}
    >
      {sign}
    </NextLink>
  );
}

// One number with a small label under it
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block font-num text-lg font-semibold">{value}</span>
      <span className="text-xs text-dim">{label}</span>
    </span>
  );
}

// One machine: its name and its profit. Green = made money, red = lost money
function ProfitRow({ name, cents }: { name: string; cents: number }) {
  const color = cents < 0 ? "text-bad" : cents > 0 ? "text-ok" : "";
  return (
    <li className="flex items-baseline justify-between gap-3 border-t border-edge px-4 py-2 first:border-t-0">
      <span>{name}</span>
      <span className={`font-num text-lg font-semibold ${color}`}>{dollars(cents)}</span>
    </li>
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

// Short enough to fit above a bar: 1982700 cents → "$19.8k", 28613 → "$286", −45000 → "−$450"
function thousands(cents: number) {
  const amount = Math.abs(cents) / 100;
  const text = amount >= 1000 ? `$${(amount / 1000).toFixed(1)}k` : `$${Math.round(amount)}`;
  return cents < 0 ? `−${text}` : text;
}
