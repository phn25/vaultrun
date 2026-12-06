import NextLink from "next/link";

import { startRun } from "../actions";

export default function StartTodayPage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-page p-4 text-ink sm:p-8">
      <NextLink href="/" className="text-sm text-dim underline">
        ← Home
      </NextLink>
      <h1 className="mt-2 text-2xl font-bold">Start today</h1>

      <form action={startRun} className="mt-6 flex max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Starting odometer</span>
          <input
            name="startOdometer"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            className="rounded-lg border border-edge bg-panel p-3 text-lg"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Cash from home ($)</span>
          <input
            name="cashFromHome"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            className="rounded-lg border border-edge bg-panel p-3 text-lg"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-go p-3 text-lg font-semibold text-go-ink active:scale-[0.98]"
        >
          Start today
        </button>
      </form>
    </main>
  );
}
