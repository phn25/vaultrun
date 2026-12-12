import { desc, eq, gte } from "drizzle-orm";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { db } from "@/db";
import { expenseCategoryEnum, expenses, machines, type ExpenseCategory } from "@/db/schema";

import { EditExpenseForm } from "./EditExpenseForm";
import { ExpenseForm } from "./ExpenseForm";
import { dollars } from "./money";
import { ReadWithAi } from "./ReadWithAi";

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

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await connection(); // wait for a real visitor, so data is always fresh
  const { edit } = await searchParams; // "12" when the URL ends in ?edit=12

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
      editedAt: expenses.editedAt,
      editNote: expenses.editNote,
      machineName: machines.name,
    })
    .from(expenses)
    .leftJoin(machines, eq(expenses.machineId, machines.id))
    .orderBy(desc(expenses.date), desc(expenses.id))
    .limit(10);

  // Machines for the picker, grouped by area: { North: [...], South: [...] }
  const machineRows = await db.select().from(machines).orderBy(machines.area, machines.id);
  const byArea = Map.groupBy(machineRows, (machine) => machine.area);
  // Plain lists for the form (it runs in the browser, so it gets data, not database code)
  const areas = [...byArea].map(([area, list]) => ({
    area,
    machines: list.map((machine) => ({ id: machine.id, name: machine.name })),
  }));
  const categories = expenseCategoryEnum.enumValues.map((value) => ({ value, label: categoryNames[value] }));

  // Edit mode: SQL: SELECT * FROM expenses WHERE id = 12. A wrong id in the URL → the 404 page
  let editing = null;
  if (edit !== undefined) {
    const [expense] = /^\d+$/.test(edit) ? await db.select().from(expenses).where(eq(expenses.id, Number(edit))) : [];
    if (!expense) notFound();
    // Plain text for the boxes: 3499 cents → "34.99", no machine → ""
    editing = {
      id: expense.id,
      date: expense.date,
      vendor: expense.vendor,
      amount: (expense.amountCents / 100).toFixed(2),
      category: expense.category,
      machineId: expense.machineId ?? "",
      note: expense.note ?? "",
    };
  }

  // Public demo: receipts need a passcode (true/false only; the passcode itself never leaves the server)
  const askPasscode = Boolean(process.env.DEMO_PASSCODE);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page px-4 pt-5 pb-10 text-ink sm:px-8">
      <div className="mx-auto w-full max-w-sm lg:max-w-none">
        <NextLink href="/" className="text-dim underline">
          ← Home
        </NextLink>
        <h1 className="mt-3 font-num text-4xl font-bold">{editing ? "Edit expense" : "Expenses"}</h1>

        {/* Phone: one column. Laptop (lg): form left, this month + latest right */}
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
          {/* key: a different expense = a fresh form, filled with ITS values */}
          {editing ? (
            <EditExpenseForm key={editing.id} today={today} expense={editing} categories={categories} areas={areas} />
          ) : (
            <ExpenseForm today={today} askPasscode={askPasscode} categories={categories} areas={areas} />
          )}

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
                    {/* Edited before? Show when and why, so a changed number never looks like a mystery */}
                    {expense.editedAt && (
                      <p className="truncate text-sm text-dim">
                        Edited {expense.editedAt.toLocaleDateString("en-US", { timeZone, month: "short", day: "numeric" })}:{" "}
                        {expense.editNote}
                      </p>
                    )}
                    <NextLink href={`/expenses?edit=${expense.id}`} className="mr-4 text-sm text-ink underline">
                      Edit
                    </NextLink>
                    {/* A plain link, not NextLink: it opens a file, not a page */}
                    {expense.receiptPath && (
                      <>
                        <a
                          href={`/expenses/receipt/${expense.id}`}
                          target="_blank"
                          className="text-sm text-ink underline"
                        >
                          Receipt
                        </a>
                        <ReadWithAi expenseId={expense.id} askPasscode={askPasscode} />
                      </>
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
