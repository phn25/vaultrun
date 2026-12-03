"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { cashMoves, runs } from "@/db/schema";

import { cashInBag } from "./bag";

// Runs on the server when the Start today form is submitted
export async function startRun(formData: FormData) {
  const startOdometer = Number(formData.get("startOdometer"));
  const cashFromHome = Number(formData.get("cashFromHome"));

  // Never trust the browser: check the numbers again here
  if (!Number.isInteger(startOdometer) || startOdometer < 0) {
    throw new Error("Starting odometer must be a whole number");
  }
  if (!Number.isInteger(cashFromHome) || cashFromHome < 0) {
    throw new Error("Cash from home must be whole dollars");
  }

  // Only one run at a time: if one is still going, go back to it instead
  const [openRun] = await db
    .select({ id: runs.id })
    .from(runs)
    .where(eq(runs.status, "in-progress"))
    .limit(1);
  if (openRun) {
    redirect(`/run/${openRun.id}`);
  }

  // Today's date where Riley lives, not the server's (Vercel runs on UTC)
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

  // Both rows are saved, or neither is
  const runId = await db.transaction(async (tx) => {
    const [run] = await tx
      .insert(runs)
      .values({ date: today, startOdometer })
      .returning({ id: runs.id });

    // $0 from home = no move (the database refuses amounts of 0)
    if (cashFromHome > 0) {
      await tx.insert(cashMoves).values({
        fromPlace: "home",
        toPlace: "run",
        amount: cashFromHome,
        runId: run.id,
      });
    }

    return run.id;
  });

  redirect(`/run/${runId}`); // go to the new run's page
}

// Runs on the server when Riley saves a bank withdrawal on the run page
export async function withdrawFromBank(formData: FormData) {
  const runId = Number(formData.get("runId")); // from the hidden box
  const bankAccountId = Number(formData.get("bankAccountId"));
  const amount = Number(formData.get("amount"));

  // Never trust the browser: check again here
  if (!Number.isInteger(runId) || !Number.isInteger(bankAccountId)) {
    throw new Error("Missing run or bank account");
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Amount must be whole dollars, more than $0");
  }

  // One new row: money moves from the bank into the bag
  await db.insert(cashMoves).values({
    fromPlace: "bank",
    toPlace: "run",
    amount,
    runId,
    bankAccountId,
  });

  revalidatePath(`/run/${runId}`); // show the new totals right away
}

// Runs on the server when Riley saves a load at a machine (vaulting stop)
export async function loadMachine(formData: FormData) {
  const runId = Number(formData.get("runId")); // from the hidden box
  const machineId = String(formData.get("machineId") ?? ""); // "m03"
  const amount = Number(formData.get("amount")); // what she ACTUALLY put in

  // Never trust the browser: check again here
  if (!Number.isInteger(runId) || machineId === "") {
    throw new Error("Missing run or machine");
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Amount must be whole dollars, more than $0");
  }

  // One new row: money moves from the bag into the machine
  await db.insert(cashMoves).values({
    fromPlace: "run",
    toPlace: "machine",
    amount,
    runId,
    machineId,
  });

  revalidatePath(`/run/${runId}`); // show the new totals right away
}

// Runs on the server when Riley fixes a load she saved with the wrong amount
export async function fixLoad(formData: FormData) {
  const runId = Number(formData.get("runId"));
  const machineId = String(formData.get("machineId") ?? "");
  const correctAmount = Number(formData.get("correctAmount")); // what REALLY went in
  const reason = String(formData.get("reason") ?? "").trim();

  // Never trust the browser: check again here
  if (!Number.isInteger(runId) || machineId === "") {
    throw new Error("Missing run or machine");
  }
  if (!Number.isInteger(correctAmount) || correctAmount < 0) {
    throw new Error("Amount must be whole dollars");
  }
  if (reason === "") {
    throw new Error("A reason is required for a correction");
  }
  const [run] = await db.select().from(runs).where(eq(runs.id, runId));
  if (!run || run.status !== "in-progress") {
    throw new Error("Only loads on a run that is still going can be fixed");
  }

  // What the ledger says went into this machine on this run so far
  const moves = await db
    .select()
    .from(cashMoves)
    .where(and(eq(cashMoves.runId, runId), eq(cashMoves.machineId, machineId)));
  const recorded = moves.reduce((total, move) => {
    if (move.toPlace === "machine") return total + move.amount;
    if (move.fromPlace === "machine") return total - move.amount;
    return total;
  }, 0);

  // The old row stays. One new row moves only the difference:
  // too much recorded → machine back to bag; too little → bag to machine
  const difference = correctAmount - recorded;
  if (difference !== 0) {
    await db.insert(cashMoves).values({
      fromPlace: difference > 0 ? "run" : "machine",
      toPlace: difference > 0 ? "machine" : "run",
      amount: Math.abs(difference),
      runId,
      machineId,
      note: `Correction: ${reason}`,
    });
  }

  revalidatePath(`/run/${runId}`); // show the corrected totals right away
}

// Runs on the server when Riley taps "Save and finish"
export async function finishRun(formData: FormData) {
  const runId = Number(formData.get("runId"));
  const endOdometer = Number(formData.get("endOdometer"));
  const countedLeftover = Number(formData.get("countedLeftover"));
  const note = String(formData.get("note") ?? "").trim();

  const [run] = await db.select().from(runs).where(eq(runs.id, runId));
  if (!run || run.status !== "in-progress") {
    throw new Error("Run not found, or already finished or cancelled");
  }
  // Never trust the browser: check again here
  if (!Number.isInteger(endOdometer) || endOdometer < run.startOdometer) {
    throw new Error("Ending odometer must be a whole number, not less than the starting one");
  }
  if (!Number.isInteger(countedLeftover) || countedLeftover < 0) {
    throw new Error("Counted cash must be whole dollars");
  }

  // Work out what SHOULD be in the bag again, from the ledger
  const moves = await db.select().from(cashMoves).where(eq(cashMoves.runId, runId));
  const expected = cashInBag(moves);
  if (countedLeftover !== expected && note === "") {
    throw new Error("A note is required when the count is different");
  }

  // Close the run and take the counted cash home, together or not at all
  await db.transaction(async (tx) => {
    await tx
      .update(runs)
      .set({ endOdometer, countedLeftover, differenceNote: note || null, status: "finished" })
      .where(eq(runs.id, runId));

    if (countedLeftover > 0) {
      await tx.insert(cashMoves).values({
        fromPlace: "run",
        toPlace: "home",
        amount: countedLeftover,
        runId,
      });
    }
  });

  redirect(`/run/${runId}`); // back to the run, now showing the summary
}

// Runs on the server when Riley cancels a run she started by mistake
export async function cancelRun(formData: FormData) {
  const runId = Number(formData.get("runId"));
  const reason = String(formData.get("reason") ?? "").trim();

  // Never trust the browser: check again here
  if (!Number.isInteger(runId)) {
    throw new Error("Missing run");
  }
  if (reason === "") {
    throw new Error("A reason is required to cancel a run");
  }
  const [run] = await db.select().from(runs).where(eq(runs.id, runId));
  if (!run || run.status !== "in-progress") {
    throw new Error("Only a run that is still going can be cancelled");
  }

  // Every money move this run made so far
  const moves = await db.select().from(cashMoves).where(eq(cashMoves.runId, runId));

  // Nothing is edited or deleted: each move gets a mirror row
  // (same amount, opposite direction), so every place is back where it started
  const reversals = moves.map((move) => ({
    fromPlace: move.toPlace,
    toPlace: move.fromPlace,
    amount: move.amount,
    runId,
    machineId: move.machineId,
    bankAccountId: move.bankAccountId,
    note: `Cancelled run: ${reason}`,
  }));

  // The reversals and the new status are saved together, or not at all
  await db.transaction(async (tx) => {
    if (reversals.length > 0) {
      await tx.insert(cashMoves).values(reversals);
    }
    await tx.update(runs).set({ status: "cancelled", differenceNote: reason }).where(eq(runs.id, runId));
  });

  redirect(`/run/${runId}`); // shows "Run cancelled"
}
