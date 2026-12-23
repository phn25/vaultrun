import { desc, eq } from "drizzle-orm";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ExpandAll } from "@/components/ExpandAll";
import { Fold } from "@/components/Fold";
import { HomeLink, MachinesLink } from "@/components/HomeLink";
import { statusLabels } from "@/components/machine-status";
import { db } from "@/db";
import { dailyTransactions, machines, repairNotes } from "@/db/schema";

import { lastLoads, lastLoadText } from "../last-load";
import { EditMachineForm } from "./EditMachineForm";
import { FixForm } from "./FixForm";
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

  // This machine's saved fixes, newest first (never the embedding: 1,024 numbers nobody looks at)
  const fixes = await db
    .select({
      id: repairNotes.id,
      errorCode: repairNotes.errorCode,
      problem: repairNotes.problem,
      fix: repairNotes.fix,
      createdAt: repairNotes.createdAt,
    })
    .from(repairNotes)
    .where(eq(repairNotes.machineId, id))
    .orderBy(desc(repairNotes.createdAt))
    .limit(10);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <nav className="flex gap-3">
        <HomeLink />
        <MachinesLink />
      </nav>
      <div className="mt-2 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{editing ? `Edit ${machine.name}` : machine.name}</h1>
        {!editing && (
          <div className="flex gap-3">
            <ExpandAll />
            <NextLink
              href={`/machines/${machine.id}?edit=1`}
              className="rounded-lg border border-edge bg-panel px-4 py-2 font-bold hover:bg-edge focus-visible:outline-3 focus-visible:outline-route"
            >
              Edit
            </NextLink>
          </div>
        )}
      </div>

      {/* Phone: one column. Laptop (lg): details (or the edit form) left, chart right */}
      <div className="mt-4 gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        {editing ? (
          <EditMachineForm machine={machine} />
        ) : (
          <div className="divide-y divide-edge rounded-xl border border-edge bg-panel">
            {/* Always visible: what Riley checks most */}
            <dl className="divide-y divide-edge">
              <Row label="Status" value={statusLabels[machine.status]} />
              <Row label="Last load" value={lastLoadText(loads.get(machine.id))} />
              <Row label="Target float" value={`$${machine.targetFloat.toLocaleString()}`} />
            </dl>
            {/* Opens on tap: what she needs once in a while */}
            <Fold boxed={false} title={<span className="text-sm font-bold">Model, serial number and more</span>}>
              <dl className="divide-y divide-edge border-t border-edge">
                <Row label="Area" value={machine.area} />
                <Row label="Model" value={machine.model} />
                <Row label="Serial number" value={machine.serialNumber ?? "Not set"} />
                <Row label="Tap to pay (NFC)" value={machine.hasNfc ? "Yes" : "No"} />
                <Row label="Machine ID" value={machine.id} />
              </dl>
            </Fold>
          </div>
        )}

        <WithdrawalsChart days={days} />
      </div>

      {/* Fixes: what went wrong here before and what solved it. Hidden while editing the machine */}
      {!editing && (
        <section className="mt-4 grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-6">
          <Fold
            title={
              <span className="font-bold">
                Fixes <span className="font-normal text-dim">({fixes.length})</span>
              </span>
            }
          >
            {fixes.length === 0 && <p className="px-4 pb-4 text-dim">No fixes saved for this machine yet.</p>}
            <ul>
              {fixes.map((note) => (
                <li key={note.id} className="border-t border-edge px-4 py-3">
                  <p className="font-bold break-words">
                    {note.errorCode && `${note.errorCode}: `}
                    {note.problem}
                  </p>
                  <p className="mt-1 break-words whitespace-pre-line">{note.fix}</p>
                  <p className="mt-1 text-sm text-dim">
                    {note.createdAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/New_York" })}
                  </p>
                </li>
              ))}
            </ul>
          </Fold>
          <Fold title={<span className="font-bold">Save a fix</span>}>
            <FixForm machineId={machine.id} askPasscode={Boolean(process.env.DEMO_PASSCODE)} />
          </Fold>
        </section>
      )}
    </main>
  );
}

// One label-left, value-right line in the details list
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <dt className="text-dim">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
