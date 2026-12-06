"use client"; // runs in the browser, so it can show what the server answered

import { useActionState } from "react";

import { SaveButton } from "@/components/SaveButton";

import { addExpense, type ExpenseFormState } from "./actions";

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

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="font-bold">Receipt (optional)</span>
        {/* On a phone this offers the camera, photos or files. Only types the AI can read later */}
        <input
          name="receipt"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          // Too big? The browser says so right away, before sending anything
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.setCustomValidity(
              file && file.size > maxReceiptBytes ? "Receipt is too big (4 MB max). Pick a smaller one." : "",
            );
          }}
          className="rounded-lg border border-edge bg-panel p-3 text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-edge file:px-3 file:py-2 file:font-bold file:text-ink"
        />
        <span className="text-sm text-dim">Photo, screenshot or PDF, up to 4 MB</span>
      </label>

      {askPasscode && (
        <label className="flex flex-col gap-1">
          <span className="font-bold">Demo passcode (only for receipts)</span>
          <input
            name="passcode"
            type="password"
            autoComplete="off"
            className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink"
          />
        </label>
      )}

      <label className="flex flex-col gap-1">
        <span className="font-bold">Date</span>
        <input
          name="date"
          type="date"
          defaultValue={typed.date ?? today}
          max={today}
          required
          className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink [color-scheme:dark]"
        />
      </label>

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

      <label className="flex flex-col gap-1">
        <span className="font-bold">Amount</span>
        {/* "$" sits in front of the box; the box itself always starts empty */}
        <span className="flex items-center rounded-lg border border-edge bg-panel focus-within:outline-3 focus-within:outline-route">
          <span className="pl-3 font-num text-2xl text-dim">$</span>
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            pattern="\d+(\.\d{1,2})?"
            title="Dollars and cents, like 34.99"
            defaultValue={typed.amount}
            required
            className="w-full bg-transparent p-3 pl-1 font-num text-2xl text-ink outline-none"
          />
        </span>
      </label>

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

      <label className="flex flex-col gap-1">
        <span className="font-bold">Note (optional)</span>
        <input
          name="note"
          defaultValue={typed.note}
          placeholder="What it was for"
          className="rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim"
        />
      </label>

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
