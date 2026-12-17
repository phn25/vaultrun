// Turns text into embeddings (lists of 1,024 numbers) with Voyage AI.
// Anthropic has no embeddings model; its docs point to Voyage, now run by MongoDB.

// Same model and size for every chunk AND every question, or the numbers can't be compared
export const EMBEDDING_MODEL = "voyage-4-lite";
export const EMBEDDING_SIZE = 1024; // must match vector(1024) in schema.ts

// Tests can point this at a stand-in server; normally it's MongoDB's Voyage endpoint
const baseUrl = process.env.VOYAGE_BASE_URL ?? "https://ai.mongodb.com/v1";

// "document" = a manual page being stored; "query" = Riley's question being searched.
// Voyage tunes the numbers for each side, so questions land near the pages that answer them
type InputType = "document" | "query";

type VoyageResponse = {
  data: { embedding: number[]; index: number }[];
  usage: { total_tokens: number };
};

// Sends many texts in ONE request (a batch) and returns one list of numbers per text, in the same order
export async function embed(texts: string[], inputType: InputType): Promise<number[][]> {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) throw new Error("VOYAGE_API_KEY is missing. Check .env.local");

  const res = await fetch(`${baseUrl}/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      input: texts,
      model: EMBEDDING_MODEL,
      input_type: inputType,
      output_dimension: EMBEDDING_SIZE,
    }),
  });
  if (!res.ok) throw new Error(`Voyage said ${res.status}: ${await res.text()}`);

  const json = (await res.json()) as VoyageResponse;
  console.log(`Voyage used ${json.usage.total_tokens} tokens`);

  // Put the answers back in the order we sent the texts
  return json.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
}
