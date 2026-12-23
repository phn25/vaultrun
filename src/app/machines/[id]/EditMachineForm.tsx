import NextLink from "next/link";

import { statusLabels } from "@/components/machine-status";
import { SaveButton } from "@/components/SaveButton";
import { statusEnum, type Machine } from "@/db/schema";

import { updateMachine } from "./actions";

// Same box style as the expense form
const box = "rounded-lg border border-edge bg-panel p-3 text-lg text-ink placeholder:text-dim";
// Same pick-one tile style as the expense categories
const tile =
  "rounded-lg border border-edge bg-panel p-3 text-center text-lg has-checked:border-ink has-checked:bg-edge has-checked:font-bold has-checked:ring-1 has-checked:ring-ink has-checked:ring-inset has-focus-visible:outline-3 has-focus-visible:outline-route";

// Shown on the machine page in place of the details when the URL ends in ?edit=1
export function EditMachineForm({ machine }: { machine: Machine }) {
  return (
    // defaultValue = the box starts filled with what's saved today; Riley changes only what she needs
    <form action={updateMachine} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={machine.id} />

      <label className="flex flex-col gap-1">
        <span className="font-bold">Name</span>
        <input name="name" defaultValue={machine.name} required maxLength={40} className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Area</span>
        <input name="area" defaultValue={machine.area} required maxLength={40} className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Model</span>
        <input name="model" defaultValue={machine.model} required maxLength={60} className={box} />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Serial number (optional)</span>
        <input
          name="serialNumber"
          defaultValue={machine.serialNumber ?? ""}
          maxLength={40}
          placeholder="From the label on the machine"
          className={box}
        />
      </label>

      <fieldset>
        <legend className="mb-1 font-bold">Status</legend>
        <div className="grid grid-cols-3 gap-2">
          {statusEnum.enumValues.map((status) => (
            <label key={status} className={tile}>
              <input
                type="radio"
                name="status"
                value={status}
                defaultChecked={machine.status === status}
                required
                className="sr-only"
              />
              {statusLabels[status]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="font-bold">Target float</span>
        <span className="flex items-center rounded-lg border border-edge bg-panel focus-within:outline-3 focus-within:outline-route">
          <span className="pl-3 font-num text-2xl text-dim">$</span>
          <input
            name="targetFloat"
            type="number"
            inputMode="numeric"
            min={0}
            step={20}
            defaultValue={machine.targetFloat}
            required
            className="w-full bg-transparent p-3 pl-1 font-num text-2xl text-ink outline-none"
          />
        </span>
      </label>

      <fieldset>
        <legend className="mb-1 font-bold">Tap to pay (NFC) reader</legend>
        <div className="grid grid-cols-2 gap-2">
          <label className={tile}>
            <input type="radio" name="hasNfc" value="yes" defaultChecked={machine.hasNfc} className="sr-only" />
            Yes
          </label>
          <label className={tile}>
            <input type="radio" name="hasNfc" value="no" defaultChecked={!machine.hasNfc} className="sr-only" />
            No
          </label>
        </div>
      </fieldset>

      <SaveButton label="Save machine" />
      <NextLink href={`/machines/${machine.id}`} className="py-2 text-center text-dim underline">
        Cancel
      </NextLink>
    </form>
  );
}
