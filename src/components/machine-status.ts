import type { MachineStatus } from "@/db/schema";

// How each machine status looks in the app: its word, its dot color, its text color.
// One place, so every page says and shows the same thing (colors are tokens from globals.css)
export const statusLabels: Record<MachineStatus, string> = {
  active: "Running",
  "needs-service": "Needs service",
  offline: "Offline",
};

export const dotColors: Record<MachineStatus, string> = {
  active: "bg-ok",
  "needs-service": "bg-warn",
  offline: "bg-bad",
};

export const wordColors: Record<MachineStatus, string> = {
  active: "text-ok",
  "needs-service": "text-warn",
  offline: "text-bad",
};
