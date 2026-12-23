"use client"; // runs in the browser, so it can show the answer without a page reload

import { useActionState } from "react";

import { PasscodeInput } from "@/components/PasscodeInput";

import { askRepairQuestion, type AskState } from "./actions";

type Props = {
  question: string; // the question just searched
  sourceKeys: string[]; // the pages and notes it found, best first: "page-3", "note-5"
  askPasscode: boolean; // public demo: the AI needs the passcode
};

const nothingYet: AskState = { error: null, answer: null };

// "Ask Claude" above the results: a short answer, each step with the page or note it came from
export function AskClaude({ question, sourceKeys, askPasscode }: Props) {
  // pending = true from the tap until Claude answers (a few seconds)
  const [{ error, answer }, formAction, pending] = useActionState(askRepairQuestion, nothingYet);

  return (
    <section className="mt-6 rounded-xl border border-ink bg-panel p-3">
      <h2 className="font-bold">Answer from the manuals and your fixes</h2>

      {/* Once Claude has answered, the button goes away: asking again would cost another call */}
      {!answer && (
        <form action={formAction} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="question" value={question} />
          <input type="hidden" name="sourceKeys" value={sourceKeys.join(",")} />
          {askPasscode && <PasscodeInput label="Demo passcode" compact />}
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg border border-ink p-3 font-bold focus-visible:outline-3 focus-visible:outline-route disabled:opacity-70"
          >
            {pending ? "Reading the pages…" : "Ask Claude"}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-2 rounded-lg border border-bad p-2 text-sm text-bad">
          {error}
        </p>
      )}

      {/* Abstain: say so plainly, never fill the gap with a guess */}
      {answer && !answer.found && (
        <p className="mt-2">
          <strong>Not in the manuals or your fixes.</strong> The closest matches are below, but they don&apos;t answer this.
        </p>
      )}

      {answer?.found && (
        <>
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
            {answer.steps.map((step, i) => (
              <li key={i}>
                {step.text}{" "}
                {/* The citation: tap it to jump to that page or note further down */}
                <a href={`#${step.key}`} className="text-sm whitespace-nowrap text-dim underline">
                  {step.cite}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-dim">Written by AI. Check the source before you open the machine.</p>
        </>
      )}
    </section>
  );
}
