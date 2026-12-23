"use server";

import Anthropic from "@anthropic-ai/sdk";

import { aiIsOn } from "@/app/expenses/ai";
import { getRepairSources, MAX_SOURCES } from "@/lib/search-repairs";

import { answerFromSources, type RepairAnswer } from "./ai";

// What "Ask Claude" gets back: an error to show, or the answer (nothing is saved)
export type AskState = {
  error: string | null;
  answer: RepairAnswer | null;
};

// Runs on the server when Riley taps "Ask Claude" on /repairs
export async function askRepairQuestion(_previous: AskState, formData: FormData): Promise<AskState> {
  const question = String(formData.get("question") ?? "").trim();
  const sourceKeys = String(formData.get("sourceKeys") ?? "") // "page-3,note-5" = what's on the screen
    .split(",")
    .filter((key) => /^(page|note)-[1-9]\d{0,8}$/.test(key)) // anything else is ignored
    .slice(0, MAX_SOURCES);
  const problem = (error: string): AskState => ({ error, answer: null });

  // Public demo: every AI call costs money, so it needs the passcode (same one as receipts)
  const demoPasscode = process.env.DEMO_PASSCODE;
  if (demoPasscode && formData.get("passcode") !== demoPasscode) {
    return problem("Wrong demo passcode, so the AI wasn't asked.");
  }
  if (!aiIsOn) return problem("AI answers are off here (no ANTHROPIC_API_KEY on this server).");
  if (!question) return problem("Type a question first.");
  if (question.length > 300) return problem("Question is too long (300 letters max).");

  try {
    // R in RAG: the search already found these pages and notes, so load them by key (Voyage allows few calls a minute).
    // The browser sends only the keys. The text comes from our database, so nobody can slip in their own
    const sources = await getRepairSources(sourceKeys);
    if (sources.length === 0) return problem("Those results are gone. Search again.");

    // G in RAG: Claude writes the answer from those sources
    const answer = await answerFromSources(question, sources);
    if (!answer) return problem("The AI's answer didn't pass our checks. Use the results below.");
    return { error: null, answer };
  } catch (error) {
    console.error(error); // the full details go to the server log (terminal or Vercel Logs)
    if (error instanceof Anthropic.AuthenticationError) {
      return problem("The AI key was refused. Check ANTHROPIC_API_KEY.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return problem("Too many AI tries right now. Wait a minute and try again.");
    }
    return problem("Couldn't get an answer. Try again, or use the results below.");
  }
}
