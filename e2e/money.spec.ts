import { expect, test } from "@playwright/test";

// Home → Money page: months with revenue, expenses and profit; tap a month to split it by machine
test("money page by month and by machine", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Revenue, profit and miles/ }).click();
  await expect(page.getByRole("heading", { name: "Money", level: 1 })).toBeVisible();

  // 6 month cards, each with a profit number
  const monthCards = page.getByRole("link", { name: /Profit/ });
  await expect(monthCards).toHaveCount(6);

  // Tap the second card (last month) → the machine list switches to that month
  const lastMonth = monthCards.nth(1);
  const monthName = (await lastMonth.locator("span").first().innerText()).split("\n")[0]; // "November 2026"
  await lastMonth.click();
  await expect(page).toHaveURL(/\?month=\d{4}-\d{2}$/);
  await expect(page.getByRole("heading", { name: `By machine, ${monthName}` })).toBeVisible();
  await expect(page.getByText("Machine 01")).toBeVisible();
});
