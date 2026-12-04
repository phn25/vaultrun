import NextLink from "next/link";

import { lastLoadText, type LastLoad } from "@/app/machines/last-load";
import type { Machine, MachineStatus } from "@/db/schema";

const statusStyles: Record<MachineStatus, string> = {
  active: "bg-edge text-ok",
  "needs-service": "bg-edge text-warn",
  offline: "bg-edge text-bad",
};

export const statusLabels: Record<MachineStatus, string> = {
  active: "Running",
  "needs-service": "Needs service",
  offline: "Offline",
};

export function MachineCard({ machine, lastLoad }: { machine: Machine; lastLoad?: LastLoad }) {
  return (
    <NextLink
      href={`/machines/${machine.id}`}
      className="block rounded-lg border border-edge bg-panel p-4 text-ink active:bg-edge"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{machine.name}</h2>
        <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyles[machine.status]}`}>
          {statusLabels[machine.status]}
        </span>
      </div>
      <p className="mt-1 text-sm text-dim">
        {machine.area} · {machine.model}
      </p>
      <p className="mt-3 text-sm">
        Target float: <span className="font-medium">${machine.targetFloat.toLocaleString()}</span>
      </p>
      <p className="mt-1 text-sm">
        Last load: <span className="font-medium">{lastLoadText(lastLoad)}</span>
      </p>
    </NextLink>
  );
}