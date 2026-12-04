import { expect, test } from "@playwright/test";

// Log an expense and see it at the top of the list
test("log an expense", async ({ page }) => {
  const vendor = `Test parts store ${Date.now()}`; // a new name each time, so we find OUR row

  await page.goto("/expenses");
  await page.getByLabel("Paid to").fill(vendor);
  await page.getByLabel("Amount").fill("34.99");
  await page.getByText("Parts", { exact: true }).click(); // tap the Parts button
  await page.getByRole("button", { name: "Save expense" }).click();

  // The newest expense is first in the list, with its amount in dollars and cents
  const firstRow = page.getByRole("listitem").first();
  await expect(firstRow).toContainText(vendor);
  await expect(firstRow).toContainText("$34.99");
});
