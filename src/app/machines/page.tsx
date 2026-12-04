import NextLink from "next/link";
import { connection } from "next/server";

import { MachineCard } from "@/components/MachineCard";
import { db } from "@/db";
import { machines } from "@/db/schema";

import { lastLoads } from "./last-load";

export default async function MachinesPage() {
  await connection(); // wait for a real visitor, so data is always fresh
  const rows = await db.select().from(machines).orderBy(machines.id);
  const loads = await lastLoads(); // each machine's last load, from the cash moves

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <NextLink href="/" className="text-sm text-dim hover:underline">
        ← Home
      </NextLink>
      <h1 className="mt-2 text-2xl font-bold">Machines</h1>
      <p className="mt-1 text-sm text-dim">{rows.length} machines</p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((m) => (
          <MachineCard key={m.id} machine={m} lastLoad={loads.get(m.id)} />
        ))}
      </div>
    </main>
  );
}