"use client"; // runs in the browser, so it can show what the server answered

import NextLink from "next/link";
import { useActionState } from "react";

import { SaveButton } from "@/components/SaveButton";

import { updateExpense, type ExpenseFormState } from "./actions";

type Props = {
  today: string; // "2026-12-11"
  // The saved expense, as plain text for the boxes. amount in dollars: "34.99"
  expense: { id: number; date: string; vendor: string; amount: string; category: string; machineId: string; note: string };
  categories: { value: string; label: string }[]; // Parts, Repairs, Supplies, Fuel
  areas: { area: string; machines: { id: string; name: string }[] }[]; // for the machine picker
};

const nothingYet: ExpenseFormState = { error: null, saved: null, values: {} };
const box = "rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim";

// Shown on /expenses in place of the new-expense form when the URL ends in ?edit=12.
// Same boxes, started with what's saved today, plus a reason. The receipt can't be changed here
export function EditExpenseForm({ today, expense, categories, areas }: Props) {
  const [state, formAction] = useActionState(updateExpense, nothingYet);
  // After an error: what Riley typed. Before that: what's saved
  const value = (name: keyof typeof expense) => state.values[name] ?? String(expense[name]);

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="id" value={expense.id} />

      <label className="flex flex-col gap-1">
        <span className="font-bold">Date</span>
        <input
          name="date"
          type="date"
          defaultValue={value("date")}
          max={today}
          required
          className={`${box} [color-scheme:dark]`}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Paid to</span>
        <input name="vendor" defaultValue={value("vendor")} required maxLength={80} className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Amount</span>
        <span className="flex items-center rounded-lg border border-edge bg-panel focus-within:outline-3 focus-within:outline-route">
          <span className="pl-3 font-num text-2xl text-dim">$</span>
          <input
            name="amount"
            type="text"
            inputMode="decimal"
            pattern="\d+(\.\d{1,2})?"
            title="Dollars and cents, like 34.99"
            defaultValue={value("amount")}
            required
            className="w-full bg-transparent p-3 pl-1 font-num text-2xl text-ink outline-none"
          />
        </span>
      </label>

      <fieldset>
        <legend className="mb-1 font-bold">Category</legend>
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
                defaultChecked={value("category") === category.value}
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
        <select key={value("machineId")} name="machineId" defaultValue={value("machineId")} className={box}>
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
        <input name="note" defaultValue={value("note")} placeholder="What it was for" className={box} />
      </label>

      {/* The one new box: a must, so every change has a reason (Riley's books stay honest) */}
      <label className="flex flex-col gap-1">
        <span className="font-bold">Why are you changing it?</span>
        <input
          name="editNote"
          defaultValue={state.values.editNote}
          required
          minLength={3}
          maxLength={200}
          placeholder="Like: typo in the amount"
          className={box}
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg border border-bad p-3 text-bad">
          {state.error}
        </p>
      )}

      <SaveButton label="Save changes" />
      <NextLink href="/expenses" className="py-2 text-center text-dim underline">
        Cancel
      </NextLink>
    </form>
  );
}
