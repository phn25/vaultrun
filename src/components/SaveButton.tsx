"use client"; // runs in the browser, so it can see the form being sent

import { useFormStatus } from "react-dom";

// Turns into "Saving…" and locks while the form is being sent,
// so a second tap can't save the same thing twice.
// label = the button's words; "Save expense" unless a page passes its own
export function SaveButton({ label = "Save expense" }: { label?: string }) {
  const { pending } = useFormStatus(); // true from the tap until the server answers

  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-14 w-full rounded-2xl bg-go p-3 font-num text-2xl font-bold text-go-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.98] disabled:opacity-70"
    >
      {pending ? "Saving…" : label}
    </button>
  );
}
