"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { machines, statusEnum, type MachineStatus } from "@/db/schema";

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
