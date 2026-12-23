import { connection } from "next/server";

import { HomeLink } from "@/components/HomeLink";

import { RepairSearch } from "./RepairSearch";

export default async function RepairsPage() {
  await connection(); // wait for a real visitor, so the passcode setting is read live

  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-page p-4 text-ink sm:p-8">
      <HomeLink />
      <h1 className="mt-2 text-2xl font-bold">Repair help</h1>
      <p className="mt-1 text-sm text-dim">Type an error code or what the machine is doing. Claude answers from the manuals and your saved fixes.</p>

      <RepairSearch askPasscode={Boolean(process.env.DEMO_PASSCODE)} />
    </main>
  );
}
