"use client"; // runs in the browser, so it can show what the AI read

import { useActionState } from "react";

import { readWithAi, type AiReadState } from "./actions";

type Props = {
  expenseId: number;
  askPasscode: boolean; // public demo: the AI needs the passcode
};

const nothingYet: AiReadState = { error: null, reading: null };
const categoryNames: Record<string, string> = { parts: "Parts", repairs: "Repairs", supplies: "Supplies", fuel: "Fuel" };

// "Read with AI" under one saved expense: asks Claude what the receipt says and shows it.
// Saves nothing (Session 3 will use the answer to fill in the expense form)
export function ReadWithAi({ expenseId, askPasscode }: Props) {
  // pending = true from the tap until the AI answers (a few seconds)
  const [state, formAction, pending] = useActionState(readWithAi, nothingYet);
  const reading = state.reading;

  // What to show for each field. null = the AI said it's not on the receipt
  const rows = reading
    ? [
        ["Paid to", reading.vendor],
        ["Date", reading.date],
        ["Amount", reading.total && `$${reading.total}`],
        ["Category", reading.category && categoryNames[reading.category]],
      ]
    : [];

  return (
    // <details> opens and closes by itself, no React state needed
    <details className="mt-1">
      <summary className="cursor-pointer text-sm text-ink underline">Read with AI</summary>

      {/* Once the AI has answered, the button goes away: asking again would cost another call */}
      {!reading && (
        <form action={formAction} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="expenseId" value={expenseId} />
          {askPasscode && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-bold">Demo passcode</span>
              <input
                name="passcode"
                type="password"
                autoComplete="off"
                className="rounded-lg border border-edge bg-page p-2 text-ink"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg border border-ink p-2 font-bold focus-visible:outline-3 focus-visible:outline-route disabled:opacity-70"
          >
            {pending ? "Reading…" : "Read receipt"}
          </button>
        </form>
      )}

      {state.error && (
        <p role="alert" className="mt-2 rounded-lg border border-bad p-2 text-sm text-bad">
          {state.error}
        </p>
      )}

      {reading && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-dim">{label}</dt>
              {/* Not found = shown as such, never filled in with a guess */}
              <dd className={value ? "font-bold" : "text-dim italic"}>{value ?? "Not found"}</dd>
            </div>
          ))}
        </dl>
      )}
    </details>
  );
}
