"use client"; // runs in the browser, so it can show what the server answered

import { useActionState, useRef, useState } from "react";

import { Fold } from "@/components/Fold";
import { PasscodeInput } from "@/components/PasscodeInput";
import { SaveButton } from "@/components/SaveButton";

import { addExpense, readNewReceipt, type ExpenseFormState } from "./actions";

type Props = {
  today: string; // "2026-12-06"
  askPasscode: boolean; // public demo: receipts need the passcode
  categories: { value: string; label: string }[]; // Parts, Repairs, Supplies, Fuel
  areas: { area: string; machines: { id: string; name: string }[] }[]; // for the machine picker
};

const maxReceiptBytes = 4 * 1024 * 1024; // 4 MB, same limit the server checks in receipts.ts
const nothingYet: ExpenseFormState = { error: null, saved: null, values: {} };

export function ExpenseForm({ today, askPasscode, categories, areas }: Props) {
  // state = the server's last answer. formAction = what the form sends to (it calls addExpense)
  const [state, formAction] = useActionState(addExpense, nothingYet);
  const typed = state.values; // what Riley typed, handed back after an error ({} after a save)
  const fileInput = useRef<HTMLInputElement>(null); // a handle on the real file box on the page
  const form = useRef<HTMLFormElement>(null); // a handle on the whole form, to fill in its boxes
  const [dragging, setDragging] = useState(false); // true while a file hovers over the drop zone
  const [receipt, setReceipt] = useState<{ name: string; tooBig: boolean } | null>(null); // the picked receipt
  const [aiReading, setAiReading] = useState(false); // true while Claude reads (a few seconds)
  const [aiMessage, setAiMessage] = useState<{ ok: boolean; text: string } | null>(null); // what the AI did

  // A receipt was picked or dropped (or taken away)
  function receiptChanged(input: HTMLInputElement) {
    const file = input.files?.[0];
    const tooBig = file !== undefined && file.size > maxReceiptBytes;
    // Too big? The browser stops the save, before sending anything
    input.setCustomValidity(tooBig ? "Receipt is too big (4 MB max). Pick a smaller one." : "");
    setReceipt(file ? { name: file.name, tooBig } : null);
    setAiMessage(null); // a new receipt: the old AI message no longer applies
  }

  // "Fill in from receipt": Claude reads the picked receipt, then we type its answers into the boxes.
  // Only boxes the AI found get filled; "not found" ones are left as they are. Nothing is saved:
  // Riley checks everything and taps Save expense herself
  async function fillFromReceipt() {
    const formElement = form.current;
    if (!formElement) return;
    setAiReading(true);
    setAiMessage(null);
    // A server action can be called like a normal function. It gets the whole form (receipt + passcode)
    const answer = await readNewReceipt(new FormData(formElement));
    setAiReading(false);

    const reading = answer.reading;
    if (!reading) {
      setAiMessage({ ok: false, text: answer.error ?? "The AI couldn't read this receipt. Type it in by hand." });
      return;
    }

    const box = (name: string) => formElement.elements.namedItem(name) as HTMLInputElement;
    const found: string[] = [];
    const missing: string[] = [];
    if (reading.vendor) {
      box("vendor").value = reading.vendor;
      found.push("Paid to");
    } else missing.push("Paid to");
    if (reading.date && reading.date <= today) {
      box("date").value = reading.date; // a date in the future can't be right, so it counts as not found
      found.push("Date");
    } else missing.push("Date");
    if (reading.total) {
      box("amount").value = reading.total;
      found.push("Amount");
    } else missing.push("Amount");
    if (reading.category) {
      // The 4 category buttons share one name: setting the value picks the matching one
      (formElement.elements.namedItem("category") as RadioNodeList).value = reading.category;
      found.push("Category");
    } else missing.push("Category");

    setAiMessage({
      ok: true,
      text: [
        found.length > 0 && `AI filled in: ${found.join(", ")}.`,
        missing.length > 0 && `Not found: ${missing.join(", ")}. Fill ${missing.length === 1 ? "it" : "them"} in yourself.`,
        "Check everything, then tap Save expense.",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  return (
    <form
      ref={form}
      action={formAction}
      // After a save React empties the form (that fires "reset"): hide the AI button and message too
      onReset={() => {
        setReceipt(null);
        setAiMessage(null);
      }}
      className="mt-4 flex flex-col gap-3"
    >
      {/* One line for the receipt. On a phone, tap it: camera, photos or files.
          On a laptop, tap it or drag a receipt from a folder onto the dashed box */}
      <div
        onDragOver={(event) => {
          event.preventDefault(); // "yes, you may drop here" (without it the browser opens the file)
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault(); // keep the page, don't open the file in the tab
          setDragging(false);
          const input = fileInput.current;
          if (!input || event.dataTransfer.files.length === 0) return;
          input.files = event.dataTransfer.files; // put the dropped file in the file box, as if picked
          receiptChanged(input);
        }}
        className={`rounded-xl border-2 border-dashed ${dragging ? "border-route bg-edge" : "border-edge"}`}
      >
        {/* The whole line is the label, so a tap anywhere opens the file picker */}
        <label className="relative flex cursor-pointer items-center justify-between gap-3 rounded-xl p-3 has-focus-visible:outline-3 has-focus-visible:outline-route">
          <span className="shrink-0 font-bold">{receipt ? "Receipt" : "Add a receipt"}</span>
          {/* sr-only: the browser's own file box is there, but not drawn. Only types the AI can read */}
          <input
            ref={fileInput}
            name="receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={(event) => receiptChanged(event.currentTarget)}
            className="sr-only"
          />
          <span className={`min-w-0 truncate text-sm ${receipt?.tooBig ? "text-bad" : "text-dim"}`}>
            {dragging
              ? "Let go to add this receipt"
              : receipt?.tooBig
                ? "Too big (4 MB max)"
                : (receipt?.name ?? "Photo, screenshot or PDF")}
          </span>
        </label>
      </div>

      {/* The demo passcode is only for receipts and AI, so it waits until one is picked */}
      {askPasscode && receipt && <PasscodeInput label="Demo passcode (only for receipts and AI)" />}

      {/* Only once a receipt is picked. type="button": it reads, it never saves */}
      {receipt && !receipt.tooBig && (
        <button
          type="button"
          onClick={fillFromReceipt}
          disabled={aiReading}
          className="rounded-lg border border-ink p-3 font-bold focus-visible:outline-3 focus-visible:outline-route disabled:opacity-70"
        >
          {aiReading ? "Reading receipt…" : "Fill in from receipt (AI)"}
        </button>
      )}
      {aiMessage && (
        <p
          role={aiMessage.ok ? "note" : "alert"}
          className={`rounded-lg border p-3 ${aiMessage.ok ? "border-edge text-ink" : "border-bad text-bad"}`}
        >
          {aiMessage.text}
        </p>
      )}

      <label className="flex flex-col gap-1">
        <span className="font-bold">Paid to</span>
        <input
          name="vendor"
          defaultValue={typed.vendor}
          required
          maxLength={80}
          placeholder="Store or company"
          className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim"
        />
      </label>

      {/* Two short boxes share one line */}
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-bold">Amount</span>
          {/* "$" sits in front of the box; the box itself always starts empty */}
          <span className="flex flex-1 items-center rounded-lg border border-edge bg-panel focus-within:outline-3 focus-within:outline-route">
            <span className="pl-3 text-lg text-dim">$</span>
            <input
              name="amount"
              type="text"
              inputMode="decimal"
              pattern="\d+(\.\d{1,2})?"
              title="Dollars and cents, like 34.99"
              defaultValue={typed.amount}
              required
              className="w-full bg-transparent p-3 pl-1 text-lg text-ink outline-none"
            />
          </span>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-bold">Date</span>
          {/* The border and padding sit on this outer box: iPhones add a date input's own padding on top of its width */}
          <span className="flex flex-1 items-center rounded-lg border border-edge bg-panel p-3 focus-within:outline-3 focus-within:outline-route">
            <input
              name="date"
              type="date"
              defaultValue={typed.date ?? today}
              max={today}
              required
              className="w-full min-w-0 bg-transparent text-lg text-ink outline-none [color-scheme:dark]"
            />
          </span>
        </label>
      </div>

      <fieldset>
        <legend className="mb-1 font-bold">Category</legend>
        {/* No color on the picked one: in this app, color only means machine status */}
        <div className="grid grid-cols-2 gap-2">
          {categories.map((category) => (
            <label
              key={category.value}
              className="rounded-lg border border-edge bg-panel p-3 text-center text-lg has-checked:border-ink has-checked:bg-edge has-checked:font-bold has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-route"
            >
              <input
                type="radio"
                name="category"
                value={category.value}
                defaultChecked={typed.category === category.value}
                required
                className="sr-only"
              />
              {category.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Machine (optional)</span>
        {/* key: a select only takes a new defaultValue when React builds it fresh */}
        <select
          key={typed.machineId ?? ""}
          name="machineId"
          defaultValue={typed.machineId ?? ""}
          className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink"
        >
          <option value="">No machine</option>
          {areas.map(({ area, machines }) => (
            <optgroup key={area} label={area}>
              {machines.map((machine) => (
                <option key={machine.id} value={machine.id}>
                  {machine.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {/* Rarely needed, so it opens on tap. A closed note is still sent with the form */}
      <Fold title={<span className="font-bold">Add a note</span>}>
        <div className="px-3 pb-3">
          <input
            name="note"
            aria-label="Note (optional)"
            defaultValue={typed.note}
            placeholder="What it was for"
            className="w-full rounded-lg border border-edge bg-page p-3 text-lg text-ink placeholder:text-dim"
          />
        </div>
      </Fold>

      {/* The server's answer, right above the button. role="alert" = screen readers read it out */}
      {state.error && (
        <p role="alert" className="rounded-lg border border-bad p-3 text-bad">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="rounded-lg border border-ok p-3 text-ok">
          Saved: {state.saved}
        </p>
      )}

      <SaveButton />
    </form>
  );
}
