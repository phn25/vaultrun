import NextLink from "next/link";
import { connection } from "next/server";

import { ExpandAll } from "@/components/ExpandAll";
import { Fold } from "@/components/Fold";
import { HomeLink } from "@/components/HomeLink";
import { dotColors, statusLabels, wordColors } from "@/components/machine-status";
import { db } from "@/db";
import { machines } from "@/db/schema";

import { lastLoads, lastLoadText } from "./last-load";

export default async function MachinesPage() {
  await connection(); // wait for a real visitor, so data is always fresh
  const rows = await db.select().from(machines).orderBy(machines.id);
  const loads = await lastLoads(); // each machine's last load, from the cash moves

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl bg-page p-4 text-ink sm:p-8">
      <HomeLink />
      <div className="mt-2 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Machines</h1>
          <p className="mt-1 text-sm text-dim">{rows.length} machines, with the last load</p>
        </div>
        <ExpandAll />
      </div>

      {/* One line per machine. Tap it: the details drop down right there */}
      <ul className="mt-4 divide-y divide-edge rounded-xl border border-edge bg-panel">
        {rows.map((m) => {
          const lastLoad = lastLoadText(loads.get(m.id));
          return (
            <li key={m.id}>
              <Fold
                boxed={false}
                title={
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span className={`size-2.5 shrink-0 rounded-full ${dotColors[m.status]}`} />
                    <span className="shrink-0 font-bold">{m.name}</span>
                    {/* On a narrow phone the load moves under the status word, so the name is never cut off */}
                    <span className="ml-auto text-right text-sm text-dim">
                      {/* The status word shows only when something is wrong, so problems stand out */}
                      {m.status !== "active" && (
                        <>
                          <span className={`whitespace-nowrap ${wordColors[m.status]}`}>{statusLabels[m.status]} ·</span>{" "}
                        </>
                      )}
                      <span className="whitespace-nowrap">{lastLoad}</span>
                    </span>
                  </span>
                }
              >
                <div className="space-y-1 px-4 pb-4 text-sm">
                  <p className="text-dim">
                    {m.area} · {m.model}
                  </p>
                  <p>
                    Status: <span className={`font-medium ${wordColors[m.status]}`}>{statusLabels[m.status]}</span>
                  </p>
                  <p>
                    Target float: <span className="font-medium">${m.targetFloat.toLocaleString()}</span>
                  </p>
                  <p>
                    Last load: <span className="font-medium">{lastLoad}</span>
                  </p>
                  <NextLink
                    href={`/machines/${m.id}`}
                    className="mt-3 block rounded-lg bg-go p-3 text-center text-base font-bold text-go-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink active:scale-[0.98]"
                  >
                    Full details
                  </NextLink>
                </div>
              </Fold>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
