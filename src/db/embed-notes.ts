// Backfill: gives an embedding to every repair note that doesn't have one yet
// (seeded notes, or notes saved while Voyage was down).
// Run: pnpm notes:embed   (safe to run again: notes that have one are skipped)
import { isNull } from "drizzle-orm";

import { embedNotes } from "../lib/repair-notes";
import { db } from "./index";
import { repairNotes } from "./schema";

async function main() {
  // SQL: SELECT * FROM repair_notes WHERE embedding IS NULL LIMIT 100
  const waiting = await db.select().from(repairNotes).where(isNull(repairNotes.embedding)).limit(100);
  await embedNotes(waiting);
  console.log(`Filled in ${waiting.length} repair notes`);

  await db.$client.end(); // close the connection so the script exits
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
