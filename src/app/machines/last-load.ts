import { desc, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { cashMoves, runs } from "@/db/schema";

// Cash a run put into a machine, after fixes: run → machine counts +, machine → run (a fix or a cancel) counts −
const netLoad = sql<number>`sum(case when ${cashMoves.toPlace} = 'machine' then ${cashMoves.amount} else -${cashMoves.amount} end)::int`;

export type LastLoad = { amount: number; date: string };

// Each machine's last load: { "m01" → { amount: 5000, date: "2026-12-01" } }
export async function lastLoads() {
  // SQL: one row per machine per run, newest run first
  const rows = await db
    .select({ machineId: cashMoves.machineId, date: runs.date, amount: netLoad })
    .from(cashMoves)
    .innerJoin(runs, eq(cashMoves.runId, runs.id))
    .where(isNotNull(cashMoves.machineId))
    .groupBy(cashMoves.machineId, runs.id, runs.date)
    .orderBy(desc(runs.date), desc(runs.id));

  // Newest first, so the first row we meet for a machine is its last load.
  // A cancelled run adds up to $0, so "amount > 0" skips it.
  const latest = new Map<string, LastLoad>();
  for (const row of rows) {
    if (row.machineId && row.amount > 0 && !latest.has(row.machineId)) {
      latest.set(row.machineId, { amount: row.amount, date: row.date });
    }
  }
  return latest;
}

// "2026-12-01" → "Dec 1"
export function shortDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

// What the screen says: "$5,000 on Dec 1", or "None yet"
export function lastLoadText(load: LastLoad | undefined) {
  return load ? `$${load.amount.toLocaleString()} on ${shortDate(load.date)}` : "None yet";
}
