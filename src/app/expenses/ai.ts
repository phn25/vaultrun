import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";

import { expenseCategoryEnum } from "@/db/schema";

import { toCents } from "./money";

// The form the AI must fill in (structured output). null = "not on the receipt".
// Zod describes the form once: the AI gets it as rules, and our code gets a checked, typed answer
const ReceiptReading = z.object({
  vendor: z.string().nullable(),
  date: z.string().nullable(),
  total: z.string().nullable(),
  category: z.enum(expenseCategoryEnum.enumValues).nullable(),
});
export type ReceiptReading = z.infer<typeof ReceiptReading>;

// Tests only: FAKE_AI=1 (playwright.config.ts sets it) swaps Claude for a stand-in answer,
// so tests never call the real AI, cost nothing, and get the same answer every time.
// Category is null on purpose: the tests check that "not found" stays empty
const fakeAi = process.env.FAKE_AI === "1";
const fakeReading: ReceiptReading = { vendor: "Fake AI Parts Store", date: "2026-11-30", total: "42.50", category: null };

// The AI can answer when there's a key, or when the stand-in is on
export const aiIsOn = fakeAi || Boolean(process.env.ANTHROPIC_API_KEY);

// The system prompt: standing instructions, read before every receipt
const rules = `You read receipts for a small ATM business and fill in a form.

Rules:
- Only copy what is printed on the receipt. If a field is missing, cut off or hard to read, set it to null. Never guess.
- vendor: the store or company name, as printed.
- date: the purchase date, written as YYYY-MM-DD. These are US receipts, so the month comes first: 12/05/2026 is 2026-12-05.
- total: the final amount paid, after tax. Digits and a dot only, like 34.99.
- category: parts = ATM parts; repairs = repair work or service calls; supplies = receipt paper, cleaning or office items; fuel = gas or diesel. null if none of these clearly fits.`;

// Sends one receipt file to Claude and returns what it read.
// null = the AI declined or sent back a broken form
export async function readReceiptWithAi(bytes: Uint8Array, contentType: string): Promise<ReceiptReading | null> {
  if (fakeAi) return fakeReading; // tests: no call to Claude

  const client = new Anthropic(); // finds ANTHROPIC_API_KEY by itself
  const data = Buffer.from(bytes).toString("base64"); // the file as plain text, so it fits in the request

  // A PDF goes in as a "document", a photo or screenshot as an "image"
  const file =
    contentType === "application/pdf"
      ? { type: "document" as const, source: { type: "base64" as const, media_type: "application/pdf" as const, data } }
      : {
          type: "image" as const,
          source: { type: "base64" as const, media_type: contentType as "image/jpeg" | "image/png" | "image/webp", data },
        };

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    system: rules,
    messages: [{ role: "user", content: [file, { type: "text", text: "Read this receipt." }] }],
    output_config: {
      effort: "low", // reading a receipt is simple: less thinking, lower cost
      format: betaZodOutputFormat(ReceiptReading), // the form it must fill in
    },
    // If Claude declines for a safety reason, the API retries on a backup model in the same call
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) return null;
  const reading = response.parsed_output;
  const cents = reading.total ? toCents(reading.total) : null; // "$34.99" → 3499

  // Never trust the answer blindly: anything in the wrong shape counts as "not found"
  return {
    vendor: reading.vendor?.trim() || null,
    date: reading.date && /^\d{4}-\d{2}-\d{2}$/.test(reading.date) ? reading.date : null,
    total: cents === null ? null : (cents / 100).toFixed(2), // always "34.99", ready for the amount box
    category: reading.category,
  };
}
