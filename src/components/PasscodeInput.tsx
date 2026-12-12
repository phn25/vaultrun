"use client"; // runs in the browser, so the Show button can flip the box

import { useId, useState } from "react";

type Props = {
  label: string; // the words above the box
  compact?: boolean; // smaller box (under a saved expense)
};

// A passcode box with a Show/Hide button, so Riley can check what she typed.
// Used by both passcode boxes on /expenses
export function PasscodeInput({ label, compact = false }: Props) {
  const [show, setShow] = useState(false); // false = dots, true = plain letters
  const id = useId(); // a unique id, so the label points at THIS box

  return (
    <div className={`flex flex-col gap-1 ${compact ? "text-sm" : ""}`}>
      {/* The button sits beside the label, not inside it: tapping it must not jump into the box */}
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-bold">
          {label}
        </label>
        <button
          type="button" // a plain button: tapping it never sends the form
          onClick={() => setShow(!show)}
          className="rounded-lg px-2 py-1 text-sm text-ink underline focus-visible:outline-3 focus-visible:outline-route"
        >
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <input
        id={id}
        name="passcode"
        type={show ? "text" : "password"}
        autoComplete="off"
        className={
          compact
            ? "rounded-lg border border-edge bg-page p-2 text-ink"
            : "rounded-lg border border-edge bg-panel p-3 text-lg text-ink"
        }
      />
    </div>
  );
}
