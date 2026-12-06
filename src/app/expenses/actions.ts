"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { expenseCategoryEnum, expenses, type ExpenseCategory } from "@/db/schema";

import { toCents } from "./money";
import { maxReceiptBytes, receiptTypes, saveReceipt } from "./receipts";

// Runs on the server when Riley taps "Save expense"
export async function addExpense(formData: FormData) {
  const date = String(formData.get("date") ?? ""); // "2026-12-03"
  const vendor = String(formData.get("vendor") ?? "").trim();
  const amountCents = toCents(String(formData.get("amount") ?? "")); // "34.99" → 3499
  const category = String(formData.get("category") ?? "");
  const machineId = String(formData.get("machineId") ?? ""); // "" = no machine
  const note = String(formData.get("note") ?? "").trim();
  const receipt = formData.get("receipt"); // the picked file (an empty file when none was picked)
  const hasReceipt = receipt instanceof File && receipt.size > 0;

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
  if (hasReceipt) {
    if (!(receipt.type in receiptTypes)) {
      throw new Error("Receipt must be a photo or screenshot (JPG, PNG, WebP) or a PDF");
    }
    if (receipt.size > maxReceiptBytes) {
      throw new Error("Receipt is too big (4 MB max)");
    }
    // Public demo only (no login until Sprint 10): receipts need the passcode,
    // so strangers can't fill the file store. On my PC DEMO_PASSCODE isn't set, so no check.
    const demoPasscode = process.env.DEMO_PASSCODE;
    if (demoPasscode && formData.get("passcode") !== demoPasscode) {
      throw new Error("Wrong demo passcode, so nothing was saved");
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
}
