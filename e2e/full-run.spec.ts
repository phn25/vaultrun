import { expect, test } from "@playwright/test";

// A whole ATM run: start → bank stop → load one machine → finish with a matching count
test("full run: bank stop, load a machine, finish", async ({ page }) => {
  // The money tile that shows how much cash is in the bag
  const inTheBag = page.getByText("In the bag").locator("..");

  // 1. Start the run with $3,000 from home
  await page.goto("/run/start");
  await page.getByLabel("Starting odometer").fill("20000");
  await page.getByLabel("Cash from home ($)").fill("3000");
  await page.getByRole("button", { name: "Start today" }).click();
  await expect(inTheBag).toContainText("$3,000");

  // 2. Bank stop: take out $5,000 → $8,000 in the bag
  await page.getByLabel("Amount withdrawn ($)").fill("5000");
  await page.getByRole("button", { name: "Save withdrawal" }).click();
  await expect(inTheBag).toContainText("$8,000");

  // 3. ATM run in the North area: load $6,000 into Machine 01 → $2,000 left
  await page.getByRole("link", { name: "Yes" }).click();
  await page.getByRole("link", { name: "+ North" }).click();
  await page.getByLabel("Amount put in Machine 01 ($)").fill("6000");
  const machine01 = page.getByRole("listitem").filter({ hasText: "Machine 01" }); // only Machine 01's row
  await machine01.getByRole("button", { name: "Save" }).click();
  await expect(machine01).toContainText("Loaded $6,000 ✓");
  await expect(inTheBag).toContainText("$2,000");

  // 4. Finish: 42 miles, and she counts exactly the $2,000 the app expects
  await page.getByRole("link", { name: "Finish run" }).click();
  await page.getByLabel("Ending odometer").fill("20042");
  await page.getByLabel("Cash left in the bag ($)").fill("2000");
  await page.getByRole("button", { name: "Check my count" }).click();
  await expect(page.getByText("Miles today: 42")).toBeVisible();
  await expect(page.getByText("Your count matches: $2,000.")).toBeVisible();
  await page.getByRole("button", { name: "Save and finish" }).click();

  // 5. The summary shows the run is done
  await expect(page.getByRole("heading", { name: "Run complete" })).toBeVisible();
});
