// Hybrid search for Repair help: finds the manual pages AND Riley's own repair notes that best fit her question.
// Two searches, each over both tables, then one merged list:
//   1. Meaning search: the question's embedding vs every page's and note's embedding (closest first)
//   2. Code search: pages and notes with the exact error code from the question, like "E101"
//      (a code has no "meaning" for an embedding, so meaning search alone can miss it)
// The two lists are merged with Reciprocal Rank Fusion (RRF): something high in BOTH lists wins.
import { cosineDistance, desc, eq, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";

import { db } from "../db";
import { machines, manualChunks, repairNotes } from "../db/schema";
import { embed } from "./embeddings";
import { noteText } from "./repair-notes";

// One thing the search can find: a manual page or a repair note, in the same shape
export type RepairSource = {
  key: string; // "page-3" or "note-5": says which table and which row
  kind: "page" | "note";
  title: string; // "Page 3: Clearing a cash jam (E101)" or "E101: Cash jam came back"
  from: string; // the manual's name, or "Machine 03, Dec 23, 2026"
  cite: string; // the short name for a citation: "Page 3" or "Fix on Machine 03"
  model: string; // which machine model it is about
  body: string; // the text shown under the title
  content: string; // the full text Claude reads
};

// Something the search found, plus how it was found
export type RepairHit = RepairSource & {
  foundBy: ("meaning" | "code")[]; // which search(es) found it
  score: number; // RRF score: higher = better match (only used to sort)
};

const LIST_SIZE = 10; // how many results each search hands to the merge
const RRF_K = 60; // standard RRF constant: softens the gap between 1st and 2nd place
const MAX_PAGES = 3; // each kind has its own limit, so many notes can't push out
const MAX_NOTES = 2; // the manual page that says "turn the power off first"
export const MAX_SOURCES = MAX_PAGES + MAX_NOTES;

// The columns we read from each table (never the embedding: 1,024 numbers nobody looks at)
const pageColumns = {
  id: manualChunks.id,
  manual: manualChunks.manual,
  model: manualChunks.model,
  page: manualChunks.page,
  content: manualChunks.content,
};
const noteColumns = {
  id: repairNotes.id,
  machine: machines.name, // from the machines table, through a join
  model: machines.model,
  errorCode: repairNotes.errorCode,
  problem: repairNotes.problem,
  fix: repairNotes.fix,
  createdAt: repairNotes.createdAt,
};

type PageRow = { id: number; manual: string; model: string; page: number; content: string };
type NoteRow = {
  id: number;
  machine: string;
  model: string;
  errorCode: string | null;
  problem: string;
  fix: string;
  createdAt: Date;
};

// These two turn a row from either table into the same shape
function pageSource(row: PageRow): RepairSource {
  const [firstLine, ...rest] = row.content.split("\n"); // first line = "## Page 3: Clearing a cash jam (E101)"
  return {
    key: `page-${row.id}`,
    kind: "page",
    title: firstLine.replace(/^## /, ""),
    from: row.manual,
    model: row.model,
    cite: `Page ${row.page}`,
    body: rest.join("\n").trim(),
    content: row.content,
  };
}

function noteSource(row: NoteRow): RepairSource {
  const date = row.createdAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/New_York" });
  return {
    key: `note-${row.id}`,
    kind: "note",
    title: row.errorCode ? `${row.errorCode}: ${row.problem}` : row.problem,
    from: `${row.machine}, ${date}`,
    model: row.model,
    cite: `Fix on ${row.machine}`,
    body: row.fix,
    content: noteText(row),
  };
}

// Error codes look like 1–3 letters then 2–5 digits: E101, e205, ERR42. Returned in capitals
export function findErrorCodes(question: string): string[] {
  const codes = question.match(/\b[a-z]{1,3}\d{2,5}\b/gi) ?? [];
  return [...new Set(codes.map((c) => c.toUpperCase()))];
}

export async function searchRepairs(question: string): Promise<RepairHit[]> {
  // One Voyage call. The same list of numbers is compared with both tables
  const [questionEmbedding] = await embed([question], "query");
  const pageDistance = sql<number | null>`${cosineDistance(manualChunks.embedding, questionEmbedding)}`; // SQL: embedding <=> question
  const noteDistance = sql<number | null>`${cosineDistance(repairNotes.embedding, questionEmbedding)}`;

  // 1. Meaning search in each table: closest first
  const closePages = await db
    .select({ ...pageColumns, distance: pageDistance })
    .from(manualChunks)
    .where(isNotNull(manualChunks.embedding))
    .orderBy(pageDistance)
    .limit(LIST_SIZE);
  const closeNotes = await db
    .select({ ...noteColumns, distance: noteDistance })
    .from(repairNotes)
    .innerJoin(machines, eq(repairNotes.machineId, machines.id))
    .where(isNotNull(repairNotes.embedding))
    .orderBy(noteDistance)
    .limit(LIST_SIZE);

  // 2. Code search in each table: only rows with the exact code.
  // A note without an embedding yet can still be found here (its distance is empty, so it goes last)
  const codes = findErrorCodes(question);
  const codePages =
    codes.length === 0
      ? []
      : await db
          .select({ ...pageColumns, distance: pageDistance })
          .from(manualChunks)
          .where(or(...codes.map((code) => ilike(manualChunks.content, `%${code}%`))))
          .orderBy(pageDistance)
          .limit(LIST_SIZE);
  const codeNotes =
    codes.length === 0
      ? []
      : await db
          .select({ ...noteColumns, distance: noteDistance })
          .from(repairNotes)
          .innerJoin(machines, eq(repairNotes.machineId, machines.id))
          .where(inArray(repairNotes.errorCode, codes))
          .orderBy(noteDistance, desc(repairNotes.createdAt))
          .limit(LIST_SIZE);

  // Pages and notes in one list, closest first. Fair, because the same model made all the numbers
  const together = (pages: typeof closePages, notes: typeof closeNotes) =>
    [
      ...pages.map((row) => ({ source: pageSource(row), distance: row.distance ?? Infinity })),
      ...notes.map((row) => ({ source: noteSource(row), distance: row.distance ?? Infinity })),
    ].sort((a, b) => (a.distance === b.distance ? 0 : a.distance - b.distance));

  // 3. Merge with RRF: each list gives 1 / (60 + its place). Found by both = two shares
  const merged = new Map<string, RepairHit>();
  const addList = (list: ReturnType<typeof together>, foundBy: "meaning" | "code") => {
    list.forEach(({ source }, i) => {
      const hit = merged.get(source.key) ?? { ...source, foundBy: [], score: 0 };
      hit.score += 1 / (RRF_K + i + 1); // place 1 → 1/61, place 2 → 1/62, ...
      hit.foundBy.push(foundBy);
      merged.set(source.key, hit);
    });
  };
  addList(together(closePages, closeNotes), "meaning");
  addList(together(codePages, codeNotes), "code");

  // Best first, but at most 3 pages and 2 notes
  const best = [...merged.values()].sort((a, b) => b.score - a.score);
  const pages = best.filter((hit) => hit.kind === "page").slice(0, MAX_PAGES);
  const notes = best.filter((hit) => hit.kind === "note").slice(0, MAX_NOTES);
  return [...pages, ...notes].sort((a, b) => b.score - a.score);
}

// Loads what the search already found, by key, in the same order. No Voyage call, just our database
export async function getRepairSources(keys: string[]): Promise<RepairSource[]> {
  const ids = (kind: string) =>
    keys.filter((key) => key.startsWith(`${kind}-`)).map((key) => Number(key.slice(kind.length + 1))); // "note-5" → 5

  const pages = await db.select(pageColumns).from(manualChunks).where(inArray(manualChunks.id, ids("page")));
  const notes = await db
    .select(noteColumns)
    .from(repairNotes)
    .innerJoin(machines, eq(repairNotes.machineId, machines.id))
    .where(inArray(repairNotes.id, ids("note")));

  const sources = [...pages.map(pageSource), ...notes.map(noteSource)];
  return keys.flatMap((key) => sources.find((source) => source.key === key) ?? []); // one that's gone is skipped
}
