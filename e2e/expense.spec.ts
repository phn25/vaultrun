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

  // Read with AI: tests use the stand-in AI (FAKE_AI=1), so the answer is always the same
  await firstRow.getByText("Read with AI").click();
  await firstRow.getByRole("button", { name: "Read receipt" }).click();
  await expect(firstRow.getByText("Fake AI Parts Store")).toBeVisible();
  await expect(firstRow.getByText("Not found")).toBeVisible(); // the stand-in has no category
});

// Drop a receipt on the form, let the AI fill it in, check, then save
test("fill in an expense from a dropped receipt", async ({ page }) => {
  await page.goto("/expenses");
  const fillButton = page.getByRole("button", { name: "Fill in from receipt (AI)" });
  const fakeRows = page.getByRole("listitem").filter({ hasText: "Fake AI Parts Store" });
  await expect(page.getByRole("heading", { name: "Latest expenses" })).toBeVisible(); // list loaded
  const rowsBefore = await fakeRows.count(); // 0 on a fresh seed; more if tests ran before
  await expect(fillButton).toHaveCount(0); // no receipt yet, so no AI button

  // Drag and drop, the way a laptop does it: a "drop" event carrying a file
  const dataTransfer = await page.evaluateHandle(() => {
    const files = new DataTransfer();
    files.items.add(new File(["made-up receipt picture"], "receipt.png", { type: "image/png" }));
    return files;
  });
  // Drag over the zone until it lights up. toPass = try again until it works: right after the
  // page loads, React may not be listening yet (a real person is never that fast)
  await expect(async () => {
    await page.getByText(/Or drag one here|Let go/).dispatchEvent("dragover", { dataTransfer });
    await expect(page.getByText("Let go to add this receipt")).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.getByText("Let go to add this receipt").dispatchEvent("drop", { dataTransfer });

  await fillButton.click();

  // The boxes the AI found are filled in...
  await expect(page.getByLabel("Paid to")).toHaveValue("Fake AI Parts Store");
  await expect(page.getByLabel("Date")).toHaveValue("2026-11-30");
  await expect(page.getByLabel("Amount")).toHaveValue("42.50");
  // ..."not found" stays empty, and it says so
  await expect(page.locator('input[name="category"]:checked')).toHaveCount(0);
  await expect(page.getByRole("note")).toContainText("Not found: Category");

  // Nothing is saved until Riley taps Save
  await expect(fakeRows).toHaveCount(rowsBefore);

  await page.getByText("Supplies", { exact: true }).click(); // Riley fills in what the AI didn't find
  await page.getByRole("button", { name: "Save expense" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved: Fake AI Parts Store");
  await expect(fillButton).toHaveCount(0); // the form starts fresh
});
