import { expect, test } from "@playwright/test";

// Riley fixes a typo in a saved expense: the form starts filled in, a reason is a must,
// and the list shows the new amount with when and why it was edited
test("edit a saved expense with a reason", async ({ page }) => {
  const vendor = `Test edit store ${Date.now()}`; // a new name each time, so we find OUR row

  // First, an expense to fix (typed with the wrong amount)
  await page.goto("/expenses");
  await page.getByLabel("Paid to").fill(vendor);
  await page.getByLabel("Amount").fill("34.99");
  await page.locator("fieldset").getByText("Parts").click();
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(page.getByRole("status")).toHaveText(`Saved: ${vendor}`);

  // Our row in the list (filter = only the list item with our vendor in it)
  const row = page.getByRole("listitem").filter({ hasText: vendor });
  await page.getByText("Latest expenses").click(); // open the list
  await row.getByText(vendor).click(); // open our row
  await row.getByRole("link", { name: "Edit" }).click();

  // Same page, now in edit mode, filled in from the database
  await expect(page).toHaveURL(/\/expenses\?edit=\d+$/);
  await expect(page.getByRole("heading", { name: "Edit expense" })).toBeVisible();
  await expect(page.getByLabel("Paid to")).toHaveValue(vendor);
  await expect(page.getByLabel("Amount")).toHaveValue("34.99");

  // Fix the amount, but forget the reason: the browser stops it (the reason box is required)
  await page.getByLabel("Amount").fill("43.99");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\?edit=\d+$/); // still editing, nothing saved

  // Now with a reason
  await page.getByLabel("Why are you changing it?").fill("Typo: it was $43.99");
  await page.getByRole("button", { name: "Save changes" }).click();

  // Back to the normal page; the row shows the new amount and the reason
  await expect(page).toHaveURL(/\/expenses$/);
  await expect(page.getByRole("heading", { name: "Expenses", exact: true })).toBeVisible();
  await expect(row).toContainText("$43.99"); // the list is still open, the way she left it
  await expect(row).toContainText("Typo: it was $43.99");
  await expect(row).toContainText("Edited");
});

