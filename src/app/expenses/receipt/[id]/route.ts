import { eq } from "drizzle-orm";

import { db } from "@/db";
import { expenses } from "@/db/schema";

import { readReceipt } from "../../receipts";

// A route handler: answers GET /expenses/receipt/12 with expense 12's receipt FILE, not a page
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response("No such receipt", { status: 404 });

  // Look up the locker number, then fetch the file from the store
  const [expense] = await db
    .select({ receiptPath: expenses.receiptPath })
    .from(expenses)
    .where(eq(expenses.id, Number(id)));
  const file = expense?.receiptPath ? await readReceipt(expense.receiptPath) : null;
  if (!file) return new Response("No such receipt", { status: 404 });

  return new Response(file.body, {
    headers: {
      "Content-Type": file.contentType, // so the browser shows a photo or a PDF
      "X-Content-Type-Options": "nosniff", // and never guesses a different type
      "Cache-Control": "private, no-cache", // only this browser may keep a copy
    },
  });
}
