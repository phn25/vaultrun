// Loads every manual in manuals/ (and manuals/private/ on Riley's computer) into manual_chunks:
// cuts each file at its "## Page N" headings, asks Voyage for the embeddings, saves one row per page.
// Run: pnpm manuals:load   (safe to run again: it replaces a manual's old rows)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { eq } from "drizzle-orm";

import { embed, EMBEDDING_MODEL } from "../lib/embeddings";
import { db } from "./index";
import { manualChunks } from "./schema";

type Page = { page: number; content: string };

// Cuts one manual into pages. Everything before "## Page 1" (title, notes) is skipped
function cutIntoPages(text: string): Page[] {
  const parts = text.split(/^## Page (\d+)/m); // ["intro", "1", "page 1 text", "2", "page 2 text", ...]
  const pages: Page[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    pages.push({ page: Number(parts[i]), content: `## Page ${parts[i]}${parts[i + 1]}`.trim() });
  }
  return pages;
}

// The manual's name is its "# " title line; the machine model is on its "Machine model:" line
function readHeader(text: string, file: string) {
  const manual = text.match(/^# (.+)$/m)?.[1].trim();
  const model = text.match(/^Machine model: (.+?)\.(?:\s|$)/m)?.[1].trim(); // stops at the first full stop
  if (!manual || !model) throw new Error(`${file} needs a "# Title" line and a "Machine model: ..." line`);
  return { manual, model };
}

function manualFiles(): string[] {
  const folders = ["manuals", "manuals/private"].filter((f) => existsSync(f));
  return folders.flatMap((folder) =>
    readdirSync(folder)
      .filter((name) => name.endsWith(".md"))
      .map((name) => join(folder, name)),
  );
}

async function main() {
  const files = manualFiles();
  if (files.length === 0) throw new Error("No .md files in manuals/");

  for (const file of files) {
    const text = readFileSync(file, "utf8");
    const { manual, model } = readHeader(text, file);
    const pages = cutIntoPages(text);
    if (pages.length === 0) throw new Error(`${file} has no "## Page N" headings`);

    // One request for all pages of this manual (a batch), stored as "document"
    const embeddings = await embed(
      pages.map((p) => p.content),
      "document",
    );

    // Replace this manual's old rows, all or nothing
    await db.transaction(async (tx) => {
      await tx.delete(manualChunks).where(eq(manualChunks.manual, manual));
      await tx.insert(manualChunks).values(
        pages.map((p, i) => ({ manual, model, page: p.page, content: p.content, embedding: embeddings[i] })),
      );
    });
    console.log(`${file}: saved ${pages.length} pages of "${manual}" (${EMBEDDING_MODEL})`);
  }

  await db.$client.end(); // close the connection so the script exits
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
