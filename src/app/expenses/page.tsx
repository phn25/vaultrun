import { desc, eq, gte } from "drizzle-orm";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ExpandAll } from "@/components/ExpandAll";
import { Fold } from "@/components/Fold";
import { HomeLink } from "@/components/HomeLink";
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

// The Edit and Receipt buttons inside an opened row
const smallButton =
  "rounded-lg border border-edge bg-page px-4 py-3 font-bold active:bg-edge focus-visible:outline-3 focus-visible:outline-route";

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
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <div className="mx-auto w-full max-w-md lg:max-w-none">
        <HomeLink />
        <div className="mt-2 flex items-end justify-between gap-3">
          <h1 className="font-num text-4xl font-bold">{editing ? "Edit expense" : "Expenses"}</h1>
          {!editing && <ExpandAll />}
        </div>

        {/* Phone: one column. Laptop (lg): form left, latest right */}
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
          {/* key: a different expense = a fresh form, filled with ITS values */}
          {editing ? (
            <EditExpenseForm key={editing.id} today={today} expense={editing} categories={categories} areas={areas} />
          ) : (
            <ExpenseForm today={today} askPasscode={askPasscode} categories={categories} areas={areas} />
          )}

          {/* The 10 latest, folded: tap the title for the list, then a row for its details */}
          <section className="mt-3 lg:mt-4">
            {/* This month's total, right above the list it adds up */}
            <p className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-edge bg-panel px-4 py-3">
              <span className="font-bold">Spent in {monthName}</span>
              <span className="font-num text-3xl font-bold tabular-nums">{dollars(spentThisMonth)}</span>
            </p>
            <Fold
              title={
                <span className="font-bold">
                  Latest expenses <span className="font-normal text-dim">({latest.length})</span>
                </span>
              }
            >
              {latest.length === 0 && <p className="px-4 pb-4 text-dim">No expenses yet. Your latest ones show here.</p>}
              <ul>
                {latest.map((expense) => (
                  <li key={expense.id} className="border-t border-edge">
                    <Fold
                      boxed={false}
                      title={
                        <span className="flex min-w-0 flex-1 items-baseline gap-2">
                          <span className="truncate font-bold">{expense.vendor}</span>
                          <span className="shrink-0 text-sm text-dim">{shortDate(expense.date)}</span>
                          <span className="ml-auto shrink-0 font-num text-lg font-semibold tabular-nums">
                            {dollars(expense.amountCents)}
                          </span>
                        </span>
                      }
                    >
                      <div className="px-4 pb-4 text-sm">
                        <p>{[categoryNames[expense.category], expense.machineName].filter(Boolean).join(", ")}</p>
                        {expense.note && <p className="break-words text-dim">{expense.note}</p>}
                        {/* Edited before? Show when and why, so a changed number never looks like a mystery */}
                        {expense.editedAt && (
                          <p className="break-words text-dim">
                            Edited {expense.editedAt.toLocaleDateString("en-US", { timeZone, month: "short", day: "numeric" })}:{" "}
                            {expense.editNote}
                          </p>
                        )}
                        <div className="mt-3 flex gap-3">
                          <NextLink href={`/expenses?edit=${expense.id}`} className={smallButton}>
                            Edit
                          </NextLink>
                          {/* A plain link, not NextLink: it opens a file, not a page */}
                          {expense.receiptPath && (
                            <a href={`/expenses/receipt/${expense.id}`} target="_blank" className={smallButton}>
                              Receipt
                            </a>
                          )}
                        </div>
                        {expense.receiptPath && <ReadWithAi expenseId={expense.id} askPasscode={askPasscode} />}
                      </div>
                    </Fold>
                  </li>
                ))}
              </ul>
            </Fold>
          </section>
        </div>
      </div>
    </main>
  );
}
