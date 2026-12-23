"use client"; // runs in the browser, so it can show the answer and open sources without a page reload

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { PasscodeInput } from "@/components/PasscodeInput";

import { askRepairQuestion, type AskState, type ShownSource } from "./actions";

const nothingYet: AskState = { error: null, answer: null, sources: [] };

// The whole Repair help screen: one box, one button, then Claude's answer.
// A source stays hidden until Riley taps its link in the answer
export function RepairSearch({ askPasscode }: { askPasscode: boolean }) {
  // pending = true from the tap until the answer is back (a few seconds)
  const [{ error, answer, sources }, formAction, pending] = useActionState(askRepairQuestion, nothingYet);
  const [openStep, setOpenStep] = useState<number | null>(null); // which step's source is open; null = none

  // We send the form ourselves, because React empties the boxes after a normal form action.
  // This way the question and the passcode stay, ready for the next question
  function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setOpenStep(null); // a new question starts with every source closed
    startTransition(() => formAction(formData));
  }

  return (
    <>
      {/* action is the backup: it handles a tap that comes before this page's JavaScript is ready */}
      <form action={formAction} onSubmit={ask} className="mt-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Question</span>
          <input
            name="question"
            type="search"
            placeholder="E101 on the screen"
            required
            maxLength={300}
            className="rounded-lg border border-edge bg-panel p-3 text-lg"
          />
        </label>
        {askPasscode && <PasscodeInput label="Demo passcode" compact />}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-go p-3 text-lg font-semibold text-go-ink active:scale-[0.98] disabled:opacity-70"
        >
          {pending ? "Finding the answer…" : "Search"}
        </button>
      </form>

      {!pending && error && (
        <p role="alert" className="mt-6 rounded-lg border border-bad p-3 text-bad">
          {error}
        </p>
      )}

      {/* No answer from Claude, but the search worked: show what it found instead of nothing */}
      {!pending && !answer && sources.length > 0 && <SourceList sources={sources} />}

      {/* Abstain: say so plainly, never fill the gap with a guess */}
      {!pending && answer && !answer.found && (
        <section className="mt-6 rounded-xl border border-ink bg-panel p-3">
          <p>
            <strong>Not in the manuals or your fixes.</strong>
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer py-2 text-sm text-dim underline">Show the closest matches</summary>
            <SourceList sources={sources} />
          </details>
        </section>
      )}

      {!pending && answer?.found && (
        <section className="mt-6 rounded-xl border border-ink bg-panel p-3">
          <h2 className="font-bold">Answer from the manuals and your fixes</h2>
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
            {answer.steps.map((step, i) => {
              const source = sources.find((s) => s.key === step.key);
              const open = openStep === i;
              return (
                <li key={i}>
                  {step.text}{" "}
                  {/* The citation: tap to open its source right here, tap again to close it */}
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenStep(open ? null : i)}
                    className="py-1 text-sm whitespace-nowrap text-dim underline focus-visible:outline-3 focus-visible:outline-route"
                  >
                    {step.cite}
                  </button>
                  {open && source && <SourceCard source={source} />}
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-dim">Written by AI. Tap a source to check it before you open the machine.</p>
        </section>
      )}
    </>
  );
}

function SourceList({ sources }: { sources: ShownSource[] }) {
  return (
    <div className="mt-3 flex flex-col gap-3">
      {sources.map((source) => (
        <SourceCard key={source.key} source={source} />
      ))}
    </div>
  );
}

// One manual page or one saved fix
function SourceCard({ source }: { source: ShownSource }) {
  return (
    <div className="mt-2 rounded-xl border border-edge bg-page p-3">
      {source.kind === "note" && <p className="text-sm font-bold text-route">Your fix</p>}
      <p className="font-semibold break-words">{source.title}</p>
      <p className="text-sm text-dim">{source.from}</p>
      <p className="mt-2 text-sm break-words whitespace-pre-line">{source.body}</p>
    </div>
  );
}
