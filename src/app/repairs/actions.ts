"use server";

import Anthropic from "@anthropic-ai/sdk";

import { aiIsOn } from "@/app/expenses/ai";
import { searchRepairs, type RepairHit } from "@/lib/search-repairs";

import { answerFromSources, type RepairAnswer } from "./ai";

// The parts of a page or note the screen shows
export type ShownSource = Pick<RepairHit, "key" | "kind" | "title" | "from" | "body">;

// What "Search" gets back: an error to show, Claude's answer, and what the search found (nothing is saved)
export type AskState = {
  error: string | null;
  answer: RepairAnswer | null;
  sources: ShownSource[];
};

// Runs on the server when Riley taps "Search" on /repairs: search first, then Claude, in one go
export async function askRepairQuestion(_previous: AskState, formData: FormData): Promise<AskState> {
  const question = String(formData.get("question") ?? "").trim();
  if (!question) return { error: "Type a question first.", answer: null, sources: [] };
  if (question.length > 300) return { error: "Question is too long (300 letters max).", answer: null, sources: [] };

  // R in RAG: find the best manual pages and saved fixes (one Voyage call)
  let hits: RepairHit[];
  try {
    hits = await searchRepairs(question);
  } catch (error) {
    console.error(error); // shows in the terminal / Vercel logs
    return { error: "Search isn't working right now. Try again in a minute.", answer: null, sources: [] };
  }
  if (hits.length === 0) {
    return { error: "Nothing to search yet: no manual pages and no saved fixes.", answer: null, sources: [] };
  }

  const sources = hits.map(({ key, kind, title, from, body }) => ({ key, kind, title, from, body }));
  // From here on the search worked. If Claude can't answer, Riley still gets what it found
  const onlySources = (error: string): AskState => ({
    error: `${error} Here are the closest matches.`,
    answer: null,
    sources,
  });

  // Public demo: every AI call costs money, so it needs the passcode (same one as receipts)
  const demoPasscode = process.env.DEMO_PASSCODE;
  if (demoPasscode && formData.get("passcode") !== demoPasscode) {
    return onlySources("Claude's answer needs the right demo passcode.");
  }
  if (!aiIsOn) return onlySources("AI answers are off here (no ANTHROPIC_API_KEY on this server).");

  try {
    // G in RAG: Claude writes the answer from those sources
    const answer = await answerFromSources(question, hits);
    if (!answer) return onlySources("The AI's answer didn't pass our checks.");
    return { error: null, answer, sources };
  } catch (error) {
    console.error(error); // the full details go to the server log (terminal or Vercel Logs)
    if (error instanceof Anthropic.AuthenticationError) {
      return onlySources("The AI key was refused. Check ANTHROPIC_API_KEY.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return onlySources("Too many AI tries right now. Wait a minute and try again.");
    }
    return onlySources("Claude couldn't answer this time.");
  }
}
