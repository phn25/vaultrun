import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod";

import type { ManualPage } from "@/lib/search-manuals";

// The form Claude must fill in (structured output, same idea as the receipt reader).
// source = which of the pages we sent it used: 1, 2 or 3
const AnswerForm = z.object({
  found: z.boolean(), // false = the pages don't answer the question
  steps: z.array(z.object({ text: z.string(), source: z.number().int() })),
});

// What the screen gets: every step carries the page it came from (the citation).
// found: false = "not in the manuals"
export type RepairAnswer = {
  found: boolean;
  steps: { text: string; chunkId: number; page: number; manual: string }[];
};

// Grounding: Claude may only use the pages we send, not what it remembers about ATMs
const rules = `You help the owner of a small ATM business fix her machines. You get a few pages from repair manuals and one question.

Rules:
- Use only the pages you are given. Never add steps, part names, settings or numbers from your own knowledge, even if you are sure.
- If the pages don't answer the question, set found to false and steps to an empty list. A page about a similar topic is not an answer.
- If they do, set found to true and answer in 1 to 8 short steps, in the order she should do them. Use simple words.
- Each step comes from one page. Put that page's source number in source.
- Keep every safety warning the pages give for this job, such as turning the power off first.`;

// Asks Claude to answer the question from these pages only.
// null = Claude declined, or the answer failed our checks
export async function answerFromPages(question: string, pages: ManualPage[]): Promise<RepairAnswer | null> {
  const form = process.env.FAKE_AI === "1" ? fakeAnswer(question) : await askClaude(question, pages);
  if (!form) return null;
  if (!form.found) return { found: false, steps: [] };

  // Check the citations: every step must point at a page we really sent.
  // One bad citation = throw the whole answer away. A repair with a missing step is worse than no answer
  const steps = [];
  for (const { text, source } of form.steps) {
    const page = pages[source - 1]; // source 1 = the first page in the list
    if (!page) return null;
    steps.push({ text, chunkId: page.id, page: page.page, manual: page.manual });
  }
  return steps.length > 0 ? { found: true, steps } : null; // "found" with no steps makes no sense
}

async function askClaude(question: string, pages: ManualPage[]) {
  const client = new Anthropic(); // finds ANTHROPIC_API_KEY by itself

  // The pages as plain text, each with its source number so Claude can point at it
  const sources = pages
    .map((page, i) => `<page source="${i + 1}" manual="${page.manual}" model="${page.model}">\n${page.content}\n</page>`)
    .join("\n\n");

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-6",
    max_tokens: 8000,
    system: rules,
    messages: [{ role: "user", content: `${sources}\n\nQuestion: ${question}` }],
    output_config: {
      effort: "low", // three short pages: less thinking, lower cost
      format: betaZodOutputFormat(AnswerForm), // the form it must fill in
    },
    // If Claude declines for a safety reason, the API retries on a backup model in the same call
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });

  if (response.stop_reason !== "end_turn") return null; // declined or cut off: don't trust half an answer
  return response.parsed_output;
}

// Tests only (FAKE_AI=1): no call to Claude. A question with "wifi" plays the "not in the manuals" case
function fakeAnswer(question: string): z.infer<typeof AnswerForm> {
  if (/wifi/i.test(question)) return { found: false, steps: [] };
  return { found: true, steps: [{ text: "Fake AI step: turn the power off.", source: 1 }] };
}
