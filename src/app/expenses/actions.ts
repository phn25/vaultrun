"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { expenseCategoryEnum, expenses, type ExpenseCategory } from "@/db/schema";

import { toCents } from "./money";

// Runs on the server when Riley taps "Save expense"
export async function addExpense(formData: FormData) {
  const date = String(formData.get("date") ?? ""); // "2026-12-03"
  const vendor = String(formData.get("vendor") ?? "").trim();
  const amountCents = toCents(String(formData.get("amount") ?? "")); // "34.99" → 3499
  const category = String(formData.get("category") ?? "");
  const machineId = String(formData.get("machineId") ?? ""); // "" = no machine
  const note = String(formData.get("note") ?? "").trim();

  // Never trust the browser: check again here
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
    throw new Error("Pick a date, today or earlier");
  }
  if (vendor === "" || vendor.length > 80) {
    throw new Error("Who did you pay? (up to 80 letters)");
  }
  if (amountCents === null) {
    throw new Error("Amount must be more than $0, with up to 2 cents digits, like 34.99");
  }
  if (!expenseCategoryEnum.enumValues.includes(category as ExpenseCategory)) {
    throw new Error("Pick a category");
  }

  await db.insert(expenses).values({
    date,
    vendor,
    amountCents,
    category: category as ExpenseCategory,
    machineId: machineId || null, // blank = not for one machine
    note: note || null,
  });

  revalidatePath("/expenses"); // the new expense shows at the top of the list
  revalidatePath("/"); // and the month total on home
}
