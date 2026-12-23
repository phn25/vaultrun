"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { machines, repairNotes, statusEnum, type MachineStatus } from "@/db/schema";
import { embedNotes } from "@/lib/repair-notes";

// Runs on the server when Riley taps "Save machine"
export async function updateMachine(formData: FormData) {
  const id = String(formData.get("id") ?? ""); // hidden box: which machine
  const name = String(formData.get("name") ?? "").trim();
  const area = String(formData.get("area") ?? "").trim();
  const model = String(formData.get("model") ?? "").trim();
  const serialNumber = String(formData.get("serialNumber") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  const targetFloat = Number(formData.get("targetFloat"));
  const hasNfc = formData.get("hasNfc") === "yes"; // the radio button she picked

  // Never trust the browser: check again here
  if (name === "" || name.length > 40) {
    throw new Error("Machine name is needed (up to 40 letters)");
  }
  if (area === "" || area.length > 40) {
    throw new Error("Area is needed (up to 40 letters)");
  }
  if (model === "" || model.length > 60) {
    throw new Error("Model is needed (up to 60 letters)");
  }
  if (serialNumber.length > 40) {
    throw new Error("Serial number is up to 40 letters");
  }
  if (!statusEnum.enumValues.includes(status as MachineStatus)) {
    throw new Error("Pick a status");
  }
  if (!Number.isInteger(targetFloat) || targetFloat < 0 || targetFloat % 20 !== 0) {
    throw new Error("Target float is whole dollars in $20 bills, like 8000");
  }

  // SQL: UPDATE machines SET name = …, area = … WHERE id = 'm03'
  // .returning() hands back the changed row, so we know the id was real
  const [saved] = await db
    .update(machines)
    .set({
      name,
      area,
      model,
      serialNumber: serialNumber || null, // blank = "Not set"
      status: status as MachineStatus,
      targetFloat,
      hasNfc,
    })
    .where(eq(machines.id, id))
    .returning({ id: machines.id });

  if (!saved) {
    throw new Error("Machine not found");
  }

  revalidatePath(`/machines/${id}`); // this machine's page shows the new values
  revalidatePath("/machines"); // the list shows the new name and status
  revalidatePath("/"); // home lists machines too
  redirect(`/machines/${id}`); // leave edit mode: back to the details
}

// What the "Save a fix" form gets back: an error or a "saved" message, plus what Riley typed (kept after an error)
export type FixFormState = {
  error: string | null;
  saved: string | null;
  values: { errorCode?: string; problem?: string; fix?: string };
};

// Runs on the server when Riley taps "Save fix"
export async function saveRepairNote(_previous: FixFormState, formData: FormData): Promise<FixFormState> {
  const machineId = String(formData.get("machineId") ?? ""); // hidden box: which machine
  const errorCode = String(formData.get("errorCode") ?? "").trim().toUpperCase(); // "e101" → "E101"
  const problem = String(formData.get("problem") ?? "").trim();
  const fix = String(formData.get("fix") ?? "").trim();
  const refuse = (error: string): FixFormState => ({ error, saved: null, values: { errorCode, problem, fix } });

  // Public demo: a saved note becomes repair advice, so strangers can't add one
  const demoPasscode = process.env.DEMO_PASSCODE;
  if (demoPasscode && formData.get("passcode") !== demoPasscode) {
    return refuse("Wrong demo passcode, so nothing was saved.");
  }
  // Never trust the browser: check again here
  if (errorCode && !/^[A-Z]{1,3}\d{2,5}$/.test(errorCode)) {
    return refuse("An error code looks like E101. Leave the box empty if there was none.");
  }
  if (!problem || problem.length > 300) return refuse("Say what was wrong (up to 300 letters).");
  if (!fix || fix.length > 1000) return refuse("Say what fixed it (up to 1,000 letters).");

  const [machine] = await db.select({ id: machines.id }).from(machines).where(eq(machines.id, machineId));
  if (!machine) return refuse("Machine not found.");

  // 1. Save the note first, so it's safe whatever happens next
  const [note] = await db
    .insert(repairNotes)
    .values({ machineId, errorCode: errorCode || null, problem, fix })
    .returning();

  // 2. Then ask Voyage for its embedding. If Voyage is down, the note stays and pnpm notes:embed fills the gap later
  let saved = "Saved. Repair help can find it now.";
  try {
    await embedNotes([note]);
  } catch (err) {
    console.error(err); // shows in the terminal / Vercel logs
    saved = "Saved, but Repair help may not find it yet.";
  }

  revalidatePath(`/machines/${machineId}`); // the list on this page shows the new fix
  return { error: null, saved, values: {} };
}
