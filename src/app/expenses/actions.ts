"use server";

import Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { expenseCategoryEnum, expenses, type ExpenseCategory } from "@/db/schema";

import { toCents } from "./money";
import { aiIsOn, readReceiptWithAi, type ReceiptReading } from "./ai";
import { maxReceiptBytes, readReceipt, receiptTypes, saveReceipt } from "./receipts";

// What the form gets back after each save: an error to show, or the vendor just saved.
// values = what Riley typed, so the boxes keep it when there's an error
export type ExpenseFormState = {
  error: string | null;
  saved: string | null;
  values: Record<string, string>;
};

// The boxes both forms share (new expense and edit), read from the form and checked.
// Gives back the clean values, or the words of the first problem found
type ExpenseFields = {
  date: string;
  vendor: string;
  amountCents: number;
  category: ExpenseCategory;
  machineId: string | null;
  note: string | null;
};
function checkExpenseFields(formData: FormData): { fields: ExpenseFields } | { error: string } {
  const date = String(formData.get("date") ?? ""); // "2026-12-03"
  const vendor = String(formData.get("vendor") ?? "").trim();
  const amountCents = toCents(String(formData.get("amount") ?? "")); // "34.99" → 3499
  const category = String(formData.get("category") ?? "");
  const machineId = String(formData.get("machineId") ?? ""); // "" = no machine
  const note = String(formData.get("note") ?? "").trim();

  // Never trust the browser: check again here
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) {
    return { error: "Pick a date, today or earlier." };
  }
  if (vendor === "" || vendor.length > 80) {
    return { error: "Who did you pay? (up to 80 letters)" };
  }
  if (amountCents === null) {
    return { error: "Amount must be more than $0, with up to 2 cents digits, like 34.99." };
  }
  if (!expenseCategoryEnum.enumValues.includes(category as ExpenseCategory)) {
    return { error: "Pick a category." };
  }
  return {
    fields: {
      date,
      vendor,
      amountCents,
      category: category as ExpenseCategory,
      machineId: machineId || null, // blank = not for one machine
      note: note || null,
    },
  };
}

// The text Riley typed, handed back with an error so the boxes keep it (never the file or the passcode)
function typedValues(formData: FormData) {
  const names = ["date", "vendor", "amount", "category", "machineId", "note", "editNote"];
  return Object.fromEntries(names.map((name) => [name, String(formData.get(name) ?? "")]));
}

// Runs on the server when Riley taps "Save expense".
// useActionState calls it with the last answer (_previous) and the form's data
export async function addExpense(_previous: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  const receipt = formData.get("receipt"); // the picked file (an empty file when none was picked)
  const hasReceipt = receipt instanceof File && receipt.size > 0;
  const problem = (error: string): ExpenseFormState => ({ error, saved: null, values: typedValues(formData) });

  const checked = checkExpenseFields(formData);
  if ("error" in checked) return problem(checked.error);
  const { fields } = checked;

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

  await db.insert(expenses).values({ ...fields, receiptPath }); // receiptPath null = no receipt

  revalidatePath("/expenses"); // the new expense shows at the top of the list
  revalidatePath("/"); // and the month total on home
  return { error: null, saved: fields.vendor, values: {} }; // empty values: the form starts fresh
}

// Runs on the server when Riley taps "Save changes" on /expenses?edit=12.
// Same checks as a new expense, plus a reason. The receipt stays as it is
export async function updateExpense(_previous: ExpenseFormState, formData: FormData): Promise<ExpenseFormState> {
  const id = String(formData.get("id") ?? ""); // hidden box: which expense
  const editNote = String(formData.get("editNote") ?? "").trim();
  const problem = (error: string): ExpenseFormState => ({ error, saved: null, values: typedValues(formData) });

  if (!/^\d+$/.test(id)) return problem("No such expense.");
  const checked = checkExpenseFields(formData);
  if ("error" in checked) return problem(checked.error);
  // The reason is a must: months later, Riley (or the accountant) can see why a number changed
  if (editNote.length < 3 || editNote.length > 200) {
    return problem("Say why you're changing it (3 to 200 letters), like \"Typo: it was $43.99\".");
  }

  // SQL: UPDATE expenses SET vendor = …, edited_at = now(), edit_note = … WHERE id = 12
  // .returning() hands back the changed row, so we know the id was real
  const [saved] = await db
    .update(expenses)
    .set({ ...checked.fields, editedAt: new Date(), editNote })
    .where(eq(expenses.id, Number(id)))
    .returning({ id: expenses.id });
  if (!saved) return problem("No such expense.");

  revalidatePath("/expenses"); // the list shows the new values
  revalidatePath("/"); // the month total on home may change
  redirect("/expenses"); // leave edit mode: back to the new-expense form
}

// What "Read with AI" gets back: an error to show, or what the AI read (nothing is saved)
export type AiReadState = {
  error: string | null;
  reading: ReceiptReading | null;
};

// Runs on the server when Riley taps "Read receipt" under a saved expense
export async function readWithAi(_previous: AiReadState, formData: FormData): Promise<AiReadState> {
  const expenseId = String(formData.get("expenseId") ?? "");
  const problem = (error: string): AiReadState => ({ error, reading: null });

  // Public demo: every AI call costs money, so it needs the passcode (same one as receipts)
  const demoPasscode = process.env.DEMO_PASSCODE;
  if (demoPasscode && formData.get("passcode") !== demoPasscode) {
    return problem("Wrong demo passcode, so the AI wasn't asked.");
  }
  if (!aiIsOn) {
    return problem("AI reading is off here (no ANTHROPIC_API_KEY on this server).");
  }

  // Find the expense's receipt file in the store
  if (!/^\d+$/.test(expenseId)) return problem("No such expense.");
  const [expense] = await db
    .select({ receiptPath: expenses.receiptPath })
    .from(expenses)
    .where(eq(expenses.id, Number(expenseId)));
  const file = expense?.receiptPath ? await readReceipt(expense.receiptPath) : null;
  if (!file) return problem("Couldn't find this receipt's file.");
  const bytes = new Uint8Array(await new Response(file.body).arrayBuffer()); // the whole file

  return askClaude(bytes, file.contentType);
}

// Runs on the server when Riley taps "Fill in from receipt" on the expense form.
// The receipt isn't saved yet: it comes straight from the form. Nothing is saved here either:
// the answer only fills the boxes, and Riley still checks them and taps Save
export async function readNewReceipt(formData: FormData): Promise<AiReadState> {
  const receipt = formData.get("receipt"); // the file picked or dropped on the form
  const problem = (error: string): AiReadState => ({ error, reading: null });

  // Same checks as above: passcode first (every AI call costs money), then the key
  const demoPasscode = process.env.DEMO_PASSCODE;
  if (demoPasscode && formData.get("passcode") !== demoPasscode) {
    return problem("Wrong demo passcode, so the AI wasn't asked.");
  }
  if (!aiIsOn) {
    return problem("AI reading is off here (no ANTHROPIC_API_KEY on this server).");
  }

  // Same file checks as Save
  if (!(receipt instanceof File) || receipt.size === 0) return problem("Pick or drop a receipt first.");
  if (!(receipt.type in receiptTypes)) {
    return problem("Receipt must be a photo or screenshot (JPG, PNG, WebP) or a PDF.");
  }
  if (receipt.size > maxReceiptBytes) return problem("Receipt is too big (4 MB max). Pick a smaller one.");

  const bytes = new Uint8Array(await receipt.arrayBuffer());
  return askClaude(bytes, receipt.type);
}

// Shared by both buttons: asks Claude, and turns any failure into a friendly message.
// Not exported, so the browser can't call it directly (only the two actions above can)
async function askClaude(bytes: Uint8Array, contentType: string): Promise<AiReadState> {
  const problem = (error: string): AiReadState => ({ error, reading: null });
  try {
    const reading = await readReceiptWithAi(bytes, contentType);
    if (!reading) return problem("The AI couldn't read this receipt. Type it in by hand.");
    return { error: null, reading };
  } catch (error) {
    console.error(error); // the full details go to the server log (terminal or Vercel Logs)
    if (error instanceof Anthropic.AuthenticationError) {
      return problem("The AI key was refused. Check ANTHROPIC_API_KEY.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return problem("Too many AI tries right now. Wait a minute and try again.");
    }
    if (error instanceof Anthropic.APIError) {
      return problem(`The AI couldn't read this file (error ${error.status}). It may be damaged, or this month's $5 limit is used up.`);
    }
    return problem("Couldn't reach the AI. Try again.");
  }
}
