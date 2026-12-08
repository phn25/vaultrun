import { expect, test } from "@playwright/test";

// Log an expense and see it at the top of the list
test("log an expense", async ({ page }) => {
  const vendor = `Test parts store ${Date.now()}`; // a new name each time, so we find OUR row

  await page.goto("/expenses");
  await page.getByLabel("Paid to").fill(vendor);
  await page.getByLabel("Amount").fill("34.99");
  await page.getByText("Parts", { exact: true }).click(); // tap the Parts button
  await page.getByRole("button", { name: "Save expense" }).click();

  // A green "Saved" line under the form
  await expect(page.getByRole("status")).toHaveText(`Saved: ${vendor}`);

  // The newest expense is first in the list, with its amount in dollars and cents
  const firstRow = page.getByRole("listitem").first();
  await expect(firstRow).toContainText(vendor);
  await expect(firstRow).toContainText("$34.99");
});

// Attach a receipt, save, then open it again from the list
test("log an expense with a receipt", async ({ page }) => {
  const vendor = `Test receipt store ${Date.now()}`;
  const pdfText = "%PDF-1.4 made-up test receipt"; // a tiny fake PDF, made right here (no test file needed)

  await page.goto("/expenses");
  await page.getByLabel("Receipt (optional)").setInputFiles({
    name: "receipt.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdfText),
  });
  await page.getByLabel("Paid to").fill(vendor);
  await page.getByLabel("Amount").fill("12.50");
  await page.getByText("Supplies", { exact: true }).click();
  await page.getByRole("button", { name: "Save expense" }).click();

  const firstRow = page.getByRole("listitem").first();
  await expect(firstRow).toContainText(vendor);

  // The Receipt link gives back the very same file
  const href = await firstRow.getByRole("link", { name: "Receipt" }).getAttribute("href");
  const response = await page.request.get(href!);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(await response.text()).toBe(pdfText);

  // Read with AI: this fake PDF can't be read, so a friendly message shows instead of a crash
  // (in GitHub Actions there's no API key, so it says the AI is off: also a friendly message)
  await firstRow.getByText("Read with AI").click();
  await firstRow.getByRole("button", { name: "Read receipt" }).click();
  await expect(firstRow.getByRole("alert")).toBeVisible({ timeout: 30_000 });
});
