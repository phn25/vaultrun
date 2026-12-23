import { expect, test } from "@playwright/test";

// Riley edits a machine: the form starts filled in, and her changes show on the machine page
test("edit a machine's serial number and tap to pay", async ({ page }) => {
  await page.goto("/machines/m14");
  await expect(page.getByText("Tap to pay (NFC)")).toBeHidden(); // folded away until she taps
  await page.getByText("Model, serial number and more").click();
  await expect(page.getByText("Tap to pay (NFC)")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page).toHaveURL(/\/machines\/m14\?edit=1$/); // same page, now in edit mode
  await expect(page.getByRole("heading", { name: "Edit Machine 14" })).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Machine 14"); // filled in from the database

  await page.getByLabel("Serial number (optional)").fill("E2E-SN-14");
  await page.locator("form").getByText("Yes", { exact: true }).click(); // tap to pay: Yes
  await page.getByRole("button", { name: "Save machine" }).click();

  // Back to the details (edit mode off) with the new values
  await expect(page).toHaveURL(/\/machines\/m14$/);
  await page.getByText("Model, serial number and more").click();
  await expect(page.getByText("E2E-SN-14")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^Yes$/ })).toBeVisible();
});
