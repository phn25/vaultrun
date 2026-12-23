"use client"; // runs in the browser, so it can show what the server answered

import { useActionState } from "react";

import { PasscodeInput } from "@/components/PasscodeInput";
import { SaveButton } from "@/components/SaveButton";

import { saveRepairNote, type FixFormState } from "./actions";

const box = "rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim";
const nothingYet: FixFormState = { error: null, saved: null, values: {} };

// "Save a fix" on the machine page. Repair help searches what's saved here
export function FixForm({ machineId, askPasscode }: { machineId: string; askPasscode: boolean }) {
  // state = the server's last answer. formAction = what the form sends to (it calls saveRepairNote)
  const [state, formAction] = useActionState(saveRepairNote, nothingYet);
  const typed = state.values; // handed back after an error, empty after a save

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4 lg:mt-0">
      <h2 className="text-xl font-bold">Save a fix</h2>
      <input type="hidden" name="machineId" value={machineId} />

      <label className="flex flex-col gap-1">
        <span className="font-bold">Error code (optional)</span>
        <input name="errorCode" defaultValue={typed.errorCode} maxLength={8} placeholder="E101" className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">What was wrong?</span>
        <input name="problem" defaultValue={typed.problem} required maxLength={300} className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">What fixed it?</span>
        <textarea name="fix" defaultValue={typed.fix} required maxLength={1000} rows={3} className={box} />
      </label>

      {askPasscode && <PasscodeInput label="Demo passcode" />}

      {state.error && (
        <p role="alert" className="rounded-lg border border-bad p-3 text-bad">
          {state.error}
        </p>
      )}
      {state.saved && (
        <p role="status" className="rounded-lg border border-edge p-3">
          {state.saved}
        </p>
      )}

      <SaveButton label="Save fix" />
    </form>
  );
}
