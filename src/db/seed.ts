import { db } from "./index";
import { bankAccounts, cashMoves, dailyTransactions, expenses, machines, repairNotes, runs } from "./schema";

// The 14 fake machines (moved here from src/data/machines.ts)
const fakeMachines: (typeof machines.$inferInsert)[] = [
  { id: "m01", name: "Machine 01", area: "North", model: "Hyosung Halo II", serialNumber: "DEMO-SN-01", hasNfc: true, status: "active", targetFloat: 8000 },
  { id: "m02", name: "Machine 02", area: "North", model: "Genmega G2500", serialNumber: "DEMO-SN-02", status: "active", targetFloat: 8000 },
  { id: "m03", name: "Machine 03", area: "North", model: "Hyosung Halo II", serialNumber: "DEMO-SN-03", status: "needs-service", targetFloat: 8000 },
  { id: "m04", name: "Machine 04", area: "North", model: "Genmega G2500", serialNumber: "DEMO-SN-04", hasNfc: true, status: "active", targetFloat: 6000 },
  { id: "m05", name: "Machine 05", area: "North", model: "Hyosung Halo II", serialNumber: "DEMO-SN-05", status: "active", targetFloat: 8000 },
  { id: "m06", name: "Machine 06", area: "North", model: "Genmega G2500", serialNumber: "DEMO-SN-06", status: "offline", targetFloat: 8000 },
  { id: "m07", name: "Machine 07", area: "North", model: "Hyosung Halo II", serialNumber: "DEMO-SN-07", hasNfc: true, status: "active", targetFloat: 10000 },
  { id: "m08", name: "Machine 08", area: "South", model: "Genmega G2500", serialNumber: "DEMO-SN-08", status: "active", targetFloat: 8000 },
  { id: "m09", name: "Machine 09", area: "South", model: "Hyosung Halo II", serialNumber: "DEMO-SN-09", hasNfc: true, status: "active", targetFloat: 8000 },
  { id: "m10", name: "Machine 10", area: "South", model: "Genmega G2500", serialNumber: "DEMO-SN-10", status: "needs-service", targetFloat: 6000 },
  { id: "m11", name: "Machine 11", area: "South", model: "Hyosung Halo II", serialNumber: "DEMO-SN-11", status: "active", targetFloat: 8000 },
  { id: "m12", name: "Machine 12", area: "South", model: "Genmega G2500", serialNumber: "DEMO-SN-12", hasNfc: true, status: "active", targetFloat: 8000 },
  { id: "m13", name: "Machine 13", area: "South", model: "Hyosung Halo II", serialNumber: "DEMO-SN-13", status: "active", targetFloat: 8000 },
  { id: "m14", name: "Machine 14", area: "South", model: "Genmega G2500", serialNumber: "DEMO-SN-14", status: "active", targetFloat: 8000 },
];

// Fake bank accounts: one main account (Riley withdraws from it) + two others
const fakeBankAccounts: (typeof bankAccounts.$inferInsert)[] = [
  { bankName: "Demo Bank", nickname: "Main account", last4: "0001", isMain: true },
  { bankName: "Demo Bank", nickname: "North machines", last4: "0002" },
  { bankName: "Demo Bank", nickname: "South machines", last4: "0003" },
];

// 6 months of fake daily withdrawals for every machine (busier on Fri and Sat)
function fakeDailyTransactions() {
  const rows: (typeof dailyTransactions.$inferInsert)[] = [];
  const today = new Date();

  for (const machine of fakeMachines) {
    for (let daysAgo = 182; daysAgo >= 1; daysAgo--) {
      const day = new Date(today);
      day.setDate(today.getDate() - daysAgo);

      const weekday = day.getDay(); // 0 = Sunday … 5 = Friday, 6 = Saturday
      const busy = weekday === 5 || weekday === 6 ? 1.6 : 1;
      const count = Math.round((8 + Math.random() * 10) * busy); // 8 to 18 on a normal day
      const averageWithdrawal = 20 * (3 + Math.floor(Math.random() * 3)); // $60, $80 or $100

      rows.push({
        machineId: machine.id,
        date: day.toISOString().slice(0, 10), // "2026-11-24"
        withdrawalCount: count,
        withdrawalAmount: count * averageWithdrawal,
        surchargeRevenue: count * 3, // fake $3 fee per withdrawal
      });
    }
  }
  return rows;
}

// The date a number of days back: daysAgo(2) → "2026-12-02"
function daysAgo(days: number) {
  const day = new Date();
  day.setDate(day.getDate() - days);
  return day.toISOString().slice(0, 10);
}

// A few fake expenses (amounts in cents), dated a few days back so the demo list isn't empty
function fakeExpenses() {
  const rows: (typeof expenses.$inferInsert)[] = [
    { date: daysAgo(2), vendor: "Demo Auto Parts", amountCents: 3499, category: "parts", machineId: "m03", note: "Receipt printer roller" },
    { date: daysAgo(4), vendor: "Demo Gas", amountCents: 4215, category: "fuel" },
    { date: daysAgo(9), vendor: "Demo ATM Service", amountCents: 18500, category: "repairs", machineId: "m10", note: "Card reader fixed" },
    { date: daysAgo(15), vendor: "Demo Office Supply", amountCents: 2399, category: "supplies", note: "Receipt paper, 12 rolls" },
  ];
  return rows;
}

// A few fake repair notes. No embeddings here: pnpm notes:embed fills them in
const fakeRepairNotes: (typeof repairNotes.$inferInsert)[] = [
  { machineId: "m03", errorCode: "E101", problem: "Cash jam, and it came back an hour after I cleared it", fix: "A folded $20 was hiding behind the green handle. Took it out and fanned the notes before loading." },
  { machineId: "m10", errorCode: "E310", problem: "Card reader refused every card", fix: "The cleaning card didn't help. Unplugged the reader cable and pushed it back in until it clicked." },
  { machineId: "m06", problem: "Screen stays black but the fan is running", fix: "The screen's power plug was loose. Pushed it in and the screen came back." },
];

// Fake past runs: one every 3 days for 6 months, North and South taking turns.
// Each run: withdraw at the main account, load every machine in the area that isn't offline, drive 25–60 miles.
function fakeRuns() {
  const list = [];
  let odometer = 41000; // the fake car's odometer 6 months ago
  let area = "North";

  for (let days = 180; days >= 3; days -= 3) {
    const loads = fakeMachines
      .filter((m) => m.area === area && m.status !== "offline")
      .map((m) => ({ machineId: m.id, amount: 1000 * (3 + Math.floor(Math.random() * 5)) })); // $3,000 to $7,000, whole thousands like Riley
    const miles = 25 + Math.floor(Math.random() * 36); // 25 to 60 miles

    list.push({ date: daysAgo(days), startOdometer: odometer, endOdometer: odometer + miles, loads });

    odometer += miles + Math.floor(Math.random() * 120); // plus everyday driving between runs
    area = area === "North" ? "South" : "North"; // the other area next time
  }
  return list;
}

// Fake data only. Real names, locations and cash never go in this repo.
async function main() {
  // Delete children first: a row that points at another table goes before it (foreign key)
  await db.delete(expenses); // points at machines
  await db.delete(repairNotes); // points at machines
  await db.delete(cashMoves); // points at runs, machines and bank accounts
  await db.delete(runs); // also clears test runs typed on the demo
  await db.delete(dailyTransactions);
  await db.delete(machines); // start clean so the seed can be re-run
  await db.delete(bankAccounts);

  const accounts = await db.insert(bankAccounts).values(fakeBankAccounts).returning(); // returning() gives back the saved rows, with their ids
  const mainAccount = accounts.find((account) => account.isMain)!;
  console.log(`Seeded ${fakeBankAccounts.length} bank accounts`);

  await db.insert(machines).values(fakeMachines);
  console.log(`Seeded ${fakeMachines.length} machines`);

  await db.insert(repairNotes).values(fakeRepairNotes);
  console.log(`Seeded ${fakeRepairNotes.length} repair notes`);

  const transactions = fakeDailyTransactions();
  await db.insert(dailyTransactions).values(transactions);
  console.log(`Seeded ${transactions.length} daily transactions`);

  const expenseRows = fakeExpenses();
  await db.insert(expenses).values(expenseRows);
  console.log(`Seeded ${expenseRows.length} expenses`);

  const pastRuns = fakeRuns();
  for (const run of pastRuns) {
    const [saved] = await db
      .insert(runs)
      .values({ date: run.date, startOdometer: run.startOdometer, endOdometer: run.endOdometer, countedLeftover: 0, status: "finished" })
      .returning({ id: runs.id });

    // Same cash moves the app writes: bank → run once, then run → machine per load
    const total = run.loads.reduce((sum, load) => sum + load.amount, 0);
    const moves: (typeof cashMoves.$inferInsert)[] = [
      { fromPlace: "bank", toPlace: "run", amount: total, runId: saved.id, bankAccountId: mainAccount.id },
      ...run.loads.map((load) => ({ fromPlace: "run" as const, toPlace: "machine" as const, amount: load.amount, runId: saved.id, machineId: load.machineId })),
    ];
    await db.insert(cashMoves).values(moves);
  }
  console.log(`Seeded ${pastRuns.length} past runs`);

  await db.$client.end(); // close the connection so the script exits
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});