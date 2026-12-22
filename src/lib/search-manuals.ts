// Hybrid search over the repair manuals: finds the pages that best answer Riley's question.
// Two searches, then one merged list:
//   1. Meaning search: the question's embedding vs every page's embedding (closest first)
//   2. Code search: pages that contain the exact error code from the question, like "E101"
//      (a code has no "meaning" for an embedding, so meaning search alone can miss it)
// The two lists are merged with Reciprocal Rank Fusion (RRF): a page high in BOTH lists wins.
import { cosineDistance, ilike, inArray, isNotNull, or } from "drizzle-orm";

import { db } from "../db";
import { manualChunks } from "../db/schema";
import { embed } from "./embeddings";

// One manual page, as stored
export type ManualPage = {
  id: number;
  manual: string;
  model: string;
  page: number;
  content: string;
};

// A page found by the search, plus how it was found
export type ManualHit = ManualPage & {
  foundBy: ("meaning" | "code")[]; // which search(es) found this page
  score: number; // RRF score: higher = better match (only used to sort)
};

// The columns both functions below read (never the embedding: 1,024 numbers nobody looks at)
const columns = {
  id: manualChunks.id,
  manual: manualChunks.manual,
  model: manualChunks.model,
  page: manualChunks.page,
  content: manualChunks.content,
};

const LIST_SIZE = 10; // how many pages each search hands to the merge
const RRF_K = 60; // standard RRF constant: softens the gap between 1st and 2nd place

// Error codes look like 1–3 letters then 2–5 digits: E101, e205, ERR42. Returned in capitals
export function findErrorCodes(question: string): string[] {
  const codes = question.match(/\b[a-z]{1,3}\d{2,5}\b/gi) ?? [];
  return [...new Set(codes.map((c) => c.toUpperCase()))];
}

export async function searchManuals(question: string, limit = 3): Promise<ManualHit[]> {
  const [questionEmbedding] = await embed([question], "query"); // "query" side, same model as the pages
  const distance = cosineDistance(manualChunks.embedding, questionEmbedding); // SQL: embedding <=> question

  // 1. Meaning search: closest pages first (the HNSW index makes this fast on big manuals)
  const byMeaning = await db
    .select(columns)
    .from(manualChunks)
    .where(isNotNull(manualChunks.embedding))
    .orderBy(distance)
    .limit(LIST_SIZE);

  // 2. Code search: only pages with the exact code in their text, closest meaning first
  const codes = findErrorCodes(question);
  const byCode =
    codes.length === 0
      ? []
      : await db
          .select(columns)
          .from(manualChunks)
          .where(or(...codes.map((code) => ilike(manualChunks.content, `%${code}%`))))
          .orderBy(distance)
          .limit(LIST_SIZE);

  // 3. Merge with RRF: each list gives a page 1 / (60 + its place). Found by both = two shares
  const merged = new Map<number, ManualHit>();
  const addList = (list: typeof byMeaning, source: "meaning" | "code") => {
    list.forEach((row, i) => {
      const hit = merged.get(row.id) ?? { ...row, foundBy: [], score: 0 };
      hit.score += 1 / (RRF_K + i + 1); // place 1 → 1/61, place 2 → 1/62, ...
      hit.foundBy.push(source);
      merged.set(row.id, hit);
    });
  };
  addList(byMeaning, "meaning");
  addList(byCode, "code");

  return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

// Loads pages we already found, by id, in the same order. No Voyage call, just our database
export async function getManualPages(ids: number[]): Promise<ManualPage[]> {
  const rows = await db.select(columns).from(manualChunks).where(inArray(manualChunks.id, ids));
  return ids.flatMap((id) => rows.find((row) => row.id === id) ?? []); // an id that's gone is skipped
}
