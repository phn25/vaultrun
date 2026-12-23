import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, serial, text, timestamp, vector } from "drizzle-orm/pg-core";

// Fixed list for app-defined states (enum = only these values allowed)
export const statusEnum = pgEnum("machine_status", ["active", "needs-service", "offline"]);

export const machines = pgTable("machines", {
  id: text("id").primaryKey(), // "m01"
  name: text("name").notNull(),
  area: text("area").notNull(), // neighborhood; open list, so plain text
  model: text("model").notNull(), // real-world equipment; open list
  serialNumber: text("serial_number"), // from the machine's label; blank until Riley adds it
  hasNfc: boolean("has_nfc").notNull().default(false), // tap-to-pay card reader? existing rows start as "no"
  status: statusEnum("status").notNull().default("active"),
  targetFloat: integer("target_float").notNull(), // whole dollars
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Types derived from the table, so the shape is defined in one place
export type Machine = typeof machines.$inferSelect;
export type MachineStatus = Machine["status"];

// One row per machine per day, from the processor's report (fake in the demo)
export const dailyTransactions = pgTable("daily_transactions", {
  id: serial("id").primaryKey(), // 1, 2, 3… Postgres counts up for us
  machineId: text("machine_id")
    .notNull()
    .references(() => machines.id), // foreign key: must be a real machine id
  date: date("date").notNull(), // "2026-11-24"
  withdrawalCount: integer("withdrawal_count").notNull(), // how many withdrawals that day
  withdrawalAmount: integer("withdrawal_amount").notNull(), // whole dollars taken out
  surchargeRevenue: integer("surcharge_revenue").notNull(), // whole dollars in fees
});

// Fixed list for a run's state ("cancelled" = started by mistake, its cash reversed)
export const runStatusEnum = pgEnum("run_status", ["in-progress", "finished", "cancelled"]);

// One row per day out (a bank-only day counts too)
export const runs = pgTable("runs", {
  id: serial("id").primaryKey(), // 1, 2, 3…
  date: date("date").notNull(), // "2026-11-25"
  startOdometer: integer("start_odometer").notNull(), // typed when she starts
  endOdometer: integer("end_odometer"), // blank until she finishes
  countedLeftover: integer("counted_leftover"), // whole dollars counted in the bag at finish
  differenceNote: text("difference_note"), // why the count differs from expected, or why the run was cancelled
  status: runStatusEnum("status").notNull().default("in-progress"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Run = typeof runs.$inferSelect;

// Riley's bank accounts. Last 4 digits only, never the full number.
export const bankAccounts = pgTable("bank_accounts", {
  id: serial("id").primaryKey(),
  bankName: text("bank_name").notNull(), // "Demo Bank"
  nickname: text("nickname").notNull(), // "Main account"
  last4: text("last4").notNull(), // "0001"
  isMain: boolean("is_main").notNull().default(false), // the one she withdraws from
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BankAccount = typeof bankAccounts.$inferSelect;

// The four places cash can be
export const cashPlaceEnum = pgEnum("cash_place", ["home", "bank", "run", "machine"]);

// Append-only ledger: one row per money move.
// Never updated or deleted. A fix is a new row with a note.
export const cashMoves = pgTable(
  "cash_moves",
  {
    id: serial("id").primaryKey(),
    fromPlace: cashPlaceEnum("from_place").notNull(),
    toPlace: cashPlaceEnum("to_place").notNull(),
    amount: integer("amount").notNull(), // whole dollars, always more than 0
    runId: integer("run_id").references(() => runs.id), // optional: blank when not part of a run
    machineId: text("machine_id").references(() => machines.id), // optional: set when cash goes in or out of a machine
    bankAccountId: integer("bank_account_id").references(() => bankAccounts.id), // optional: set when cash comes from a bank
    note: text("note"), // required by the app for corrections and count differences
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("amount_positive", sql`${table.amount} > 0`)],
);

export type CashMove = typeof cashMoves.$inferSelect;

// Fixed list of expense kinds (the accountant groups them this way)
export const expenseCategoryEnum = pgEnum("expense_category", ["parts", "repairs", "supplies", "fuel"]);

// One row per business purchase. Money in cents: receipts have cents ($34.99 is stored as 3499)
export const expenses = pgTable(
  "expenses",
  {
    id: serial("id").primaryKey(),
    date: date("date").notNull(), // the day she paid, "2026-12-03"
    vendor: text("vendor").notNull(), // who she paid, "AutoZone"
    amountCents: integer("amount_cents").notNull(), // whole cents, always more than 0
    category: expenseCategoryEnum("category").notNull(),
    machineId: text("machine_id").references(() => machines.id), // optional: the machine it was for
    note: text("note"), // optional
    receiptPath: text("receipt_path"), // optional: where the receipt file is kept, "receipts/1f0c….jpg"
    editedAt: timestamp("edited_at", { withTimezone: true }), // empty until the expense is edited
    editNote: text("edit_note"), // why it was last edited, "Typo: it was $43.99"
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("expense_amount_positive", sql`${table.amountCents} > 0`)],
);

export type Expense = typeof expenses.$inferSelect;
export type ExpenseCategory = Expense["category"];

// One row per chunk (a short piece, about one page) of a repair manual, for the repair assistant
export const manualChunks = pgTable(
  "manual_chunks",
  {
    id: serial("id").primaryKey(),
    manual: text("manual").notNull(), // which manual, "Sample ATM Service Manual (made up)"
    model: text("model").notNull(), // which machine model it covers, same words as machines.model
    page: integer("page").notNull(), // page number, so answers can say "see page 4"
    content: text("content").notNull(), // the chunk's text
    embedding: vector("embedding", { dimensions: 1024 }), // its meaning as 1,024 numbers; filled by pnpm manuals:load
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // HNSW index = a map of "which pages are close to which", so meaning search stays fast with thousands of pages.
  // vector_cosine_ops: closeness is measured by cosine distance, the same <=> the search uses
  (table) => [index("manual_chunks_embedding_idx").using("hnsw", table.embedding.op("vector_cosine_ops"))],
);

export type ManualChunk = typeof manualChunks.$inferSelect;

// One row per fix Riley saved on a machine. Repair help searches these together with the manual pages
export const repairNotes = pgTable("repair_notes", {
  id: serial("id").primaryKey(),
  machineId: text("machine_id")
    .notNull()
    .references(() => machines.id), // foreign key: every note belongs to a real machine
  errorCode: text("error_code"), // "E101", in capitals; blank when the screen showed no code
  problem: text("problem").notNull(), // what was wrong
  fix: text("fix").notNull(), // what fixed it
  embedding: vector("embedding", { dimensions: 1024 }), // its meaning; blank until Voyage answers (pnpm notes:embed fills gaps)
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RepairNote = typeof repairNotes.$inferSelect;
