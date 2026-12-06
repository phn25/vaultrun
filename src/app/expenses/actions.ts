"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { expenseCategoryEnum, expenses, type ExpenseCategory } from "@/db/schema";

import { toCents } from "./money";
import { maxReceiptBytes, receiptTypes, saveReceipt } from "./receipts";

// What the form gets back after each save: an error to show, or the vendor just saved.
// values = what Riley typed, so the boxes keep it when there's an error
export type ExpenseFormState = {
  error: string | null;
  saved: string | null;
  values: Record<string, string>;
};

// Runs on the server when Riley taps "Save expense".
// useActionState calls it with the last answer (_previous) and the form's data
export async function addExpense(_previous: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  const date = String(formData.get("date") ?? ""); // "2026-12-03"
  const vendor = String(formData.get("vendor") ?? "").trim();
  const amountCents = toCents(String(formData.get("amount") ?? "")); // "34.99" → 3499
  const category = String(formData.get("category") ?? "");
  const machineId = String(formData.get("machineId") ?? ""); // "" = no machine
  const note = String(formData.get("note") ?? "").trim();
  const receipt = formData.get("receipt"); // the picked file (an empty file when none was picked)
  const hasReceipt = receipt instanceof File && receipt.size > 0;

  // Hand the typed text back with an error (never the file or the passcode)
  const values = { date, vendor, amount: String(formData.get("amount") ?? ""), category, machineId, note };
  const problem = (error: string): ExpenseFormState => ({ error, saved: null, values });

  // Never trust the browser: check again here
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
    return problem("Pick a date, today or earlier.");
  }
  if (vendor === "" || vendor.length > 80) {
    return problem("Who did you pay? (up to 80 letters)");
  }
  if (amountCents === null) {
    return problem("Amount must be more than $0, with up to 2 cents digits, like 34.99.");
  }
  if (!expenseCategoryEnum.enumValues.includes(category as ExpenseCategory)) {
    return problem("Pick a category.");
  }
  if (hasReceipt) {
    if (!(receipt.type in receiptTypes)) {
      return problem("Receipt must be a photo or screenshot (JPG, PNG, WebP) or a PDF. Pick it again.");
    }
    if (receipt.size > maxReceiptBytes) {
      return problem("Receipt is too big (4 MB max). Pick a smaller one.");
    }
    // Public demo only (no login until Sprint 10): receipts need the passcode,
    // so strangers can't fill the file store. On my PC DEMO_PASSCODE isn't set, so no check.
    const demoPasscode = process.env.DEMO_PASSCODE;
    if (demoPasscode && formData.get("passcode") !== demoPasscode) {
      return problem("Wrong demo passcode, so nothing was saved. Type it again and pick the receipt again.");
    }
  }

  // Everything checked: keep the file first, then save the expense with its locker number
  const receiptPath = hasReceipt ? await saveReceipt(receipt) : null;

  await db.insert(expenses).values({
    date,
    vendor,
    amountCents,
    category: category as ExpenseCategory,
    machineId: machineId || null, // blank = not for one machine
    note: note || null,
    receiptPath, // null = no receipt
  });

  revalidatePath("/expenses"); // the new expense shows at the top of the list
  revalidatePath("/"); // and the month total on home
  return { error: null, saved: vendor, values: {} }; // empty values: the form starts fresh
}
