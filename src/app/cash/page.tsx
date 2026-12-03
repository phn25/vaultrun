import { desc, eq, isNull, or } from "drizzle-orm";
import NextLink from "next/link";
import { connection } from "next/server";

import { cashAtHome } from "@/app/run/bag";
import { db } from "@/db";
import { bankAccounts, cashMoves } from "@/db/schema";

import { moveCash } from "./actions";

// Words for each place, used in the list of moves
const placeNames = { home: "Home", bank: "Bank", run: "Run", machine: "Machine" };

export default async function CashPage() {
  await connection(); // wait for a real visitor, so data is always fresh

  // Every move in or out of home (runs included: cash taken out, leftovers brought back)
  const homeMoves = await db
    .select()
    .from(cashMoves)
    .where(or(eq(cashMoves.fromPlace, "home"), eq(cashMoves.toPlace, "home")));
  const atHome = cashAtHome(homeMoves);

  // The last 5 moves made outside a run (no run id)
  const recent = await db
    .select()
    .from(cashMoves)
    .where(isNull(cashMoves.runId))
    .orderBy(desc(cashMoves.id))
    .limit(5);

  // Main account first, so it is picked by default
  const accounts = await db.select().from(bankAccounts).orderBy(desc(bankAccounts.isMain), bankAccounts.id);
  const mainAccount = accounts.find((account) => account.isMain);

  return (
    <main className="min-h-screen bg-gray-50 p-4 text-gray-900 sm:p-8">
      <NextLink href="/" className="text-sm text-gray-600 underline">
        ← Home
      </NextLink>
      <h1 className="mt-2 text-2xl font-bold">Cash at home</h1>
      <p className="text-3xl font-bold">${atHome.toLocaleString("en-US")}</p>

      <form action={moveCash} className="mt-6 flex max-w-sm flex-col gap-4">
        <h2 className="text-lg font-semibold">Move cash (not on a run)</h2>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Direction</span>
          <select name="direction" required className="rounded-lg border border-gray-300 bg-white p-3 text-lg">
            <option value="bank-to-home">Bank → Home (withdrawal)</option>
            <option value="home-to-bank">Home → Bank (deposit)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Account</span>
          <select
            name="bankAccountId"
            defaultValue={mainAccount?.id}
            required
            className="rounded-lg border border-gray-300 bg-white p-3 text-lg"
          >
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.nickname} ··{account.last4}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Amount ($)</span>
          <input
            name="amount"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            required
            className="rounded-lg border border-gray-300 bg-white p-3 text-lg"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Note (optional)</span>
          <input name="note" className="rounded-lg border border-gray-300 bg-white p-3 text-lg" />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-amber-400 p-3 text-lg font-semibold text-gray-900 hover:bg-amber-500"
        >
          Save move
        </button>
      </form>

      {recent.length > 0 && (
        <section className="mt-8 max-w-sm">
          <h2 className="text-lg font-semibold">Last moves outside a run</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {recent.map((move) => (
              <li key={move.id} className="rounded-lg border border-gray-200 bg-white p-3">
                <p className="font-semibold">
                  {placeNames[move.fromPlace]} → {placeNames[move.toPlace]}: ${move.amount.toLocaleString("en-US")}
                </p>
                <p className="text-sm text-gray-600">
                  {move.createdAt.toLocaleDateString("en-US", { timeZone: "America/New_York" })}
                  {move.note && ` · ${move.note}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
