import { expect, test } from "@playwright/test";

// A whole ATM run: start → bank stop → load two machines → finish with a matching count
test("full run: bank stop, two machine stops, finish", async ({ page }) => {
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

  // 3. ATM run in the North area: two stops, $3,000 into each machine → $2,000 left
  await page.getByRole("link", { name: "Yes" }).click();
  await page.getByRole("link", { name: "+ North" }).click();

  const machine01 = page.getByRole("listitem").filter({ hasText: "Machine 01" }); // only Machine 01's row
  await machine01.getByLabel("Amount put in Machine 01 ($)").fill("3000");
  await machine01.getByRole("button", { name: "Save" }).click();
  await expect(machine01).toContainText("Loaded $3,000 ✓");
  await expect(inTheBag).toContainText("$5,000");

  const machine02 = page.getByRole("listitem").filter({ hasText: "Machine 02" }); // only Machine 02's row
  await machine02.getByLabel("Amount put in Machine 02 ($)").fill("3000");
  await machine02.getByRole("button", { name: "Save" }).click();
  await expect(machine02).toContainText("Loaded $3,000 ✓");
  await expect(inTheBag).toContainText("$2,000");
  await expect(page.getByText("2 of 7 stops done")).toBeVisible();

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

  // 6. Machine 01's page shows today's $3,000 as its last load
  await page.goto("/machines/m01");
  await expect(page.getByText("Last load").locator("..")).toContainText("$3,000 on");
});
