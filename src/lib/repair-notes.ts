// Turns a saved repair note into the text we embed, so the search can find it by meaning.
// The save form and pnpm notes:embed both use this, so every note is written the same way
import { eq } from "drizzle-orm";

import { db } from "../db";
import { repairNotes, type RepairNote } from "../db/schema";
import { embed } from "./embeddings";

export function noteText(note: Pick<RepairNote, "errorCode" | "problem" | "fix">): string {
  const code = note.errorCode ? `Error ${note.errorCode}. ` : "";
  return `${code}Problem: ${note.problem}\nWhat fixed it: ${note.fix}`;
}

// Asks Voyage for the notes' embeddings in one request, then saves each one on its row
export async function embedNotes(notes: RepairNote[]): Promise<void> {
  if (notes.length === 0) return;
  const embeddings = await embed(notes.map(noteText), "document"); // stored text = "document", like manual pages

  for (const [i, note] of notes.entries()) {
    await db.update(repairNotes).set({ embedding: embeddings[i] }).where(eq(repairNotes.id, note.id));
  }
}
