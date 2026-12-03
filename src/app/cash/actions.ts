"use server";

import { eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { cashAtHome } from "@/app/run/bag";
import { db } from "@/db";
import { cashMoves } from "@/db/schema";

// Runs on the server when Riley saves a move between the bank and home (no run)
export async function moveCash(formData: FormData) {
  const direction = String(formData.get("direction") ?? ""); // "bank-to-home" or "home-to-bank"
  const bankAccountId = Number(formData.get("bankAccountId"));
  const amount = Number(formData.get("amount"));
  const note = String(formData.get("note") ?? "").trim();

  // Never trust the browser: check again here
  if (direction !== "bank-to-home" && direction !== "home-to-bank") {
    throw new Error("Pick bank → home or home → bank");
  }
  if (!Number.isInteger(bankAccountId)) {
    throw new Error("Missing bank account");
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Amount must be whole dollars, more than $0");
  }

  // Guard check: she can't deposit more than is at home
  if (direction === "home-to-bank") {
    const homeMoves = await db
      .select()
      .from(cashMoves)
      .where(or(eq(cashMoves.fromPlace, "home"), eq(cashMoves.toPlace, "home")));
    if (amount > cashAtHome(homeMoves)) {
      throw new Error("That is more than the cash at home");
    }
  }

  // One new row, with no run: this move happened outside a run
  await db.insert(cashMoves).values({
    fromPlace: direction === "bank-to-home" ? "bank" : "home",
    toPlace: direction === "bank-to-home" ? "home" : "bank",
    amount,
    bankAccountId,
    note: note || null,
  });

  revalidatePath("/cash"); // new total on this page
  revalidatePath("/"); // and on home
}
