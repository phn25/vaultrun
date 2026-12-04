import { eq } from "drizzle-orm";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { statusLabels } from "@/components/MachineCard";
import { db } from "@/db";
import { dailyTransactions, machines } from "@/db/schema";

import { lastLoads, lastLoadText } from "../last-load";
import { EditMachineForm } from "./EditMachineForm";
import { WithdrawalsChart } from "./WithdrawalsChart";

export default async function MachineDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  await connection(); // wait for a real visitor, so data is always fresh
  const { id } = await params; // "m03" when the URL is /machines/m03
  const { edit } = await searchParams; // "1" when the URL ends in ?edit=1
  const editing = edit === "1"; // true = show the form instead of the details

  // SQL: SELECT * FROM machines WHERE id = 'm03'
  const [machine] = await db.select().from(machines).where(eq(machines.id, id));

  if (!machine) {
    notFound(); // show the 404 page
  }

  const loads = await lastLoads(); // every machine's last load; we show this one's

  // SQL: SELECT date, withdrawal_amount FROM daily_transactions
  //      WHERE machine_id = 'm03' ORDER BY date
  // The server fetches every day once; the chart (in the browser) groups them for the slider
  const days = await db
    .select({ date: dailyTransactions.date, amount: dailyTransactions.withdrawalAmount })
    .from(dailyTransactions)
    .where(eq(dailyTransactions.machineId, id))
    .orderBy(dailyTransactions.date);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <NextLink href="/machines" className="text-sm text-dim hover:underline">
        ← All machines
      </NextLink>
      <div className="mt-2 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{editing ? `Edit ${machine.name}` : machine.name}</h1>
        {!editing && (
          <NextLink
            href={`/machines/${machine.id}?edit=1`}
            className="rounded-lg border border-edge bg-panel px-4 py-2 font-bold hover:bg-edge focus-visible:outline-3 focus-visible:outline-route"
          >
            Edit
          </NextLink>
        )}
      </div>

      {/* Phone: one column. Laptop (lg): details (or the edit form) left, chart right */}
      <div className="mt-4 gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        {editing ? (
          <EditMachineForm machine={machine} />
        ) : (
          <dl className="divide-y divide-edge rounded-lg border border-edge bg-panel">
            <Row label="Status" value={statusLabels[machine.status]} />
            <Row label="Area" value={machine.area} />
            <Row label="Model" value={machine.model} />
            <Row label="Serial number" value={machine.serialNumber ?? "Not set"} />
            <Row label="Tap to pay (NFC)" value={machine.hasNfc ? "Yes" : "No"} />
            <Row label="Target float" value={`$${machine.targetFloat.toLocaleString()}`} />
            <Row label="Last load" value={lastLoadText(loads.get(machine.id))} />
            <Row label="Machine ID" value={machine.id} />
          </dl>
        )}

        <WithdrawalsChart days={days} />
      </div>
    </main>
  );
}

// One label-left, value-right line in the details list
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 p-3 text-sm">
      <dt className="text-dim">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
