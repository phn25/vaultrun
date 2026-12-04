"use client"; // runs in the browser, so the slider can redraw the bars without asking the server

import { useState } from "react";

type Day = { date: string; amount: number }; // one day's withdrawals, "2026-12-03" → 1240

export function WithdrawalsChart({ days }: { days: Day[] }) {
  const maxWeeks = Math.max(2, Math.ceil(days.length / 7)); // 26 weeks of fake data = about 6 months

  // useState: a value React remembers; calling setWeeks redraws the chart with the new value
  const [weeks, setWeeks] = useState(Math.min(12, maxWeeks)); // start at 12 weeks (about 3 months)

  const shown = days.slice(-weeks * 7); // the last N weeks of days
  const byDay = weeks <= 6; // up to 6 weeks: one bar per day; longer: one bar per week
  const bars = byDay ? shown.map((day) => ({ start: day.date, total: day.amount })) : totalsByWeek(shown);

  const biggest = Math.max(0, ...bars.map((bar) => bar.total));
  const total = shown.reduce((sum, day) => sum + day.amount, 0);
  const unit = byDay ? "day" : "week";

  if (days.length === 0) {
    return <p className="mt-6 text-sm text-dim">No withdrawals yet.</p>;
  }

  return (
    <section className="mt-6 rounded-lg border border-edge bg-panel p-3 lg:mt-0">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Withdrawals per {unit}</h2>
        <span className="font-num text-lg font-semibold">${total.toLocaleString()}</span>
      </div>

      <div className="mt-3 flex h-28 items-end gap-1 lg:h-44">
        {bars.map((bar) => (
          <div
            key={bar.start}
            title={`${byDay ? "" : "Week of "}${shortDate(bar.start)}: $${bar.total.toLocaleString()}`}
            className="flex-1 rounded-t-sm bg-route/80 hover:bg-route"
            style={{ height: `${(bar.total / biggest) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between border-t border-edge pt-1 text-xs text-dim">
        <span>{shortDate(bars[0].start)}</span>
        <span>{shortDate(bars[bars.length - 1].start)}</span>
      </div>
      <p className="mt-1 text-xs text-dim">
        Biggest {unit}: ${biggest.toLocaleString()}
      </p>

      {/* The slider: dragging it calls setWeeks, and React redraws the bars */}
      <label className="mt-4 block text-sm">
        Show the last <span className="font-semibold">{weeks} weeks</span>
        <input
          type="range"
          min={2}
          max={maxWeeks}
          value={weeks}
          onChange={(event) => setWeeks(Number(event.target.value))}
          className="mt-1 block h-8 w-full accent-route"
        />
      </label>
      <div className="flex justify-between text-xs text-dim">
        <span>2 weeks</span>
        <span>{maxWeeks} weeks</span>
      </div>
    </section>
  );
}

// Add up the days into weeks that start on Monday: [{ start: "2026-11-30", total: 8420 }, …]
function totalsByWeek(days: Day[]) {
  const totals = new Map<string, number>();
  for (const day of days) {
    const monday = mondayOf(day.date);
    totals.set(monday, (totals.get(monday) ?? 0) + day.amount);
  }
  return [...totals].map(([start, total]) => ({ start, total }));
}

// "2026-12-03" (a Thursday) → "2026-11-30" (the Monday before)
function mondayOf(isoDate: string) {
  const day = new Date(`${isoDate}T12:00:00Z`);
  const daysSinceMonday = (day.getUTCDay() + 6) % 7; // Monday = 0 … Sunday = 6
  day.setUTCDate(day.getUTCDate() - daysSinceMonday);
  return day.toISOString().slice(0, 10);
}

// "2026-12-03" → "Dec 3" (same as in last-load.ts, which talks to the database, so the browser can't import it)
function shortDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}
