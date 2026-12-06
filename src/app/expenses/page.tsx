import { desc, eq, gte } from "drizzle-orm";
import NextLink from "next/link";
import { connection } from "next/server";

import { SaveButton } from "@/components/SaveButton";
import { db } from "@/db";
import { expenseCategoryEnum, expenses, machines, type ExpenseCategory } from "@/db/schema";

import { addExpense } from "./actions";
import { dollars } from "./money";

// Words for each category, shown on the buttons and in the list
const categoryNames: Record<ExpenseCategory, string> = {
  parts: "Parts",
  repairs: "Repairs",
  supplies: "Supplies",
  fuel: "Fuel",
};

// "2026-12-03" → "Dec 3"
function shortDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
}

export default async function ExpensesPage() {
  await connection(); // wait for a real visitor, so data is always fresh

  // Dates where Riley lives, not the server's (Vercel runs on UTC)
  const timeZone = "America/New_York";
  const today = new Date().toLocaleDateString("en-CA", { timeZone }); // "2026-12-03"
  const monthName = new Date().toLocaleDateString("en-US", { timeZone, month: "long" }); // "December"

  // This month's expenses, added up in cents
  const thisMonth = await db.select().from(expenses).where(gte(expenses.date, `${today.slice(0, 7)}-01`));
  const spentThisMonth = thisMonth.reduce((sum, expense) => sum + expense.amountCents, 0);

  // The 10 latest expenses + the name of the machine each one was for.
  // Left join: expenses with no machine stay in the list (machineName comes back null)
  const latest = await db
    .select({
      id: expenses.id,
      date: expenses.date,
      vendor: expenses.vendor,
      amountCents: expenses.amountCents,
      category: expenses.category,
      note: expenses.note,
      receiptPath: expenses.receiptPath,
      machineName: machines.name,
    })
    .from(expenses)
    .leftJoin(machines, eq(expenses.machineId, machines.id))
    .orderBy(desc(expenses.date), desc(expenses.id))
    .limit(10);

  // Machines for the picker, grouped by area: { North: [...], South: [...] }
  const machineRows = await db.select().from(machines).orderBy(machines.area, machines.id);
  const byArea = Map.groupBy(machineRows, (machine) => machine.area);

  // Public demo: receipts need a passcode (true/false only; the passcode itself never leaves the server)
  const askPasscode = Boolean(process.env.DEMO_PASSCODE);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page px-4 pt-5 pb-10 text-ink sm:px-8">
      <div className="mx-auto w-full max-w-sm lg:max-w-none">
        <NextLink href="/" className="text-dim underline">
          ← Home
        </NextLink>
        <h1 className="mt-3 font-num text-4xl font-bold">Expenses</h1>

        {/* Phone: one column. Laptop (lg): form left, this month + latest right */}
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
          <form action={addExpense} className="mt-5 flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-bold">Receipt (optional)</span>
              {/* On a phone this offers the camera, photos or files. Only types the AI can read later */}
              <input
                name="receipt"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="rounded-lg border border-edge bg-panel p-3 text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-edge file:px-3 file:py-2 file:font-bold file:text-ink"
              />
              <span className="text-sm text-dim">Photo, screenshot or PDF, up to 4 MB</span>
            </label>

            {askPasscode && (
              <label className="flex flex-col gap-1">
                <span className="font-bold">Demo passcode (only for receipts)</span>
                <input
                  name="passcode"
                  type="password"
                  autoComplete="off"
                  className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink"
                />
              </label>
            )}

            <label className="flex flex-col gap-1">
              <span className="font-bold">Date</span>
              <input
                name="date"
                type="date"
                defaultValue={today}
                max={today}
                required
                className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink [color-scheme:dark]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-bold">Paid to</span>
              <input
                name="vendor"
                required
                maxLength={80}
                placeholder="Store or company"
                className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-bold">Amount</span>
              {/* "$" sits in front of the box; the box itself always starts empty */}
              <span className="flex items-center rounded-lg border border-edge bg-panel focus-within:outline-3 focus-within:outline-route">
                <span className="pl-3 font-num text-2xl text-dim">$</span>
                <input
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  pattern="\d+(\.\d{1,2})?"
                  title="Dollars and cents, like 34.99"
                  required
                  className="w-full bg-transparent p-3 pl-1 font-num text-2xl text-ink outline-none"
                />
              </span>
            </label>

            <fieldset>
              <legend className="mb-1 font-bold">Category</legend>
              {/* No color on the picked one: in this app, color only means machine status */}
              <div className="grid grid-cols-2 gap-2">
                {expenseCategoryEnum.enumValues.map((category) => (
                  <label
                    key={category}
                    className="rounded-lg border border-edge bg-panel p-3 text-center text-lg has-checked:border-ink has-checked:bg-edge has-checked:font-bold has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-route"
                  >
                    <input type="radio" name="category" value={category} required className="sr-only" />
                    {categoryNames[category]}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="flex flex-col gap-1">
              <span className="font-bold">Machine (optional)</span>
              <select name="machineId" className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink">
                <option value="">No machine</option>
                {[...byArea].map(([area, list]) => (
                  <optgroup key={area} label={area}>
                    {list.map((machine) => (
                      <option key={machine.id} value={machine.id}>
                        {machine.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-bold">Note (optional)</span>
              <input
                name="note"
                placeholder="What it was for"
                className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim"
              />
            </label>

            <SaveButton />
          </form>

          <section className="lg:mt-5">
            <div className="mt-8 rounded-xl border border-edge bg-panel px-3 py-2 lg:mt-0">
              <p className="font-num text-3xl font-bold tabular-nums">{dollars(spentThisMonth)}</p>
              <p className="text-sm text-dim">Spent in {monthName}</p>
            </div>

            <h2 className="mt-6 font-num text-2xl font-bold">Latest expenses</h2>
            {latest.length === 0 ? (
              <p className="mt-2 text-dim">No expenses yet. Your latest ones show here.</p>
            ) : (
              <ul className="mt-2 overflow-hidden rounded-xl border border-edge bg-panel">
                {latest.map((expense) => (
                  <li key={expense.id} className="border-t border-edge px-4 py-3 first:border-t-0">
                    <p className="flex justify-between gap-3">
                      <span className="min-w-0 truncate font-bold">{expense.vendor}</span>
                      <span className="font-num text-xl font-semibold tabular-nums">{dollars(expense.amountCents)}</span>
                    </p>
                    <p className="truncate text-sm text-dim">
                      {[categoryNames[expense.category], shortDate(expense.date), expense.machineName, expense.note]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {/* A plain link, not NextLink: it opens a file, not a page */}
                    {expense.receiptPath && (
                      <a
                        href={`/expenses/receipt/${expense.id}`}
                        target="_blank"
                        className="text-sm text-ink underline"
                      >
                        Receipt
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
