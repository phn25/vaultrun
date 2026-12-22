"use server";

import Anthropic from "@anthropic-ai/sdk";

import { aiIsOn } from "@/app/expenses/ai";
import { getManualPages } from "@/lib/search-manuals";

import { answerFromPages, type RepairAnswer } from "./ai";

// What "Ask Claude" gets back: an error to show, or the answer (nothing is saved)
export type AskState = {
  error: string | null;
  answer: RepairAnswer | null;
};

// Runs on the server when Riley taps "Ask Claude" on /repairs
export async function askRepairQuestion(_previous: AskState, formData: FormData): Promise<AskState> {
  const question = String(formData.get("question") ?? "").trim();
  const pageIds = String(formData.get("pageIds") ?? "") // "3,2,1" = the pages on the screen
    .split(",")
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0)
    .slice(0, 3);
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
    // R in RAG: the search already found these pages, so load them by id (Voyage allows few calls a minute).
    // The browser sends only the ids. The text comes from our database, so nobody can slip in their own
    const pages = pageIds.length > 0 ? await getManualPages(pageIds) : [];
    if (pages.length === 0) return problem("Those pages are gone. Search again.");

    // G in RAG: Claude writes the answer from those pages
    const answer = await answerFromPages(question, pages);
    if (!answer) return problem("The AI's answer didn't pass our checks. Use the pages below.");
    return { error: null, answer };
  } catch (error) {
    console.error(error); // the full details go to the server log (terminal or Vercel Logs)
    if (error instanceof Anthropic.AuthenticationError) {
      return problem("The AI key was refused. Check ANTHROPIC_API_KEY.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      return problem("Too many AI tries right now. Wait a minute and try again.");
    }
    return problem("Couldn't get an answer. Try again, or use the pages below.");
  }
}
