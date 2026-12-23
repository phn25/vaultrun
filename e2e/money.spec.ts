import { expect, test } from "@playwright/test";

// Home → Money page: this month on top, six bars below; tap a bar to see that month, open the list by machine
test("money page by month and by machine", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Revenue, profit and miles/ }).click();
  await expect(page.getByRole("heading", { name: "Money", level: 1 })).toBeVisible();

  // 6 bars, one per month, and this month's profit isn't final yet
  const bars = page.getByRole("link", { name: /, profit / }); // "November 2026, profit $19,013.00"
  await expect(bars).toHaveCount(6);
  await expect(page.getByText("Profit so far")).toBeVisible();

  // The list by machine is folded away until she taps it
  await expect(page.getByText("Machine 01")).toBeHidden();
  await page.getByText(/^Profit by machine/).click();
  await expect(page.getByText("Machine 01")).toBeVisible();

  // Tap the bar before the last one (last month) → the month goes in the address, and the whole page switches
  const lastMonth = bars.nth(4);
  const monthName = (await lastMonth.getAttribute("aria-label"))!.split(",")[0]; // "November 2026"
  await lastMonth.click();
  await expect(page).toHaveURL(/\?month=\d{4}-\d{2}$/);
  await expect(page.getByRole("heading", { name: monthName })).toBeVisible();
  await expect(page.getByText(`Profit by machine, ${monthName.split(" ")[0]}`)).toBeVisible();
  await expect(page.getByText("Machine 01")).toBeVisible(); // still open

  // The arrow goes forward again
  await page.getByRole("link", { name: "Next month" }).click();
  await expect(page.getByText("Profit so far")).toBeVisible();
});
