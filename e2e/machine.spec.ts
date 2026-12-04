import { expect, test } from "@playwright/test";

// Machine page: drag the slider and the chart switches between weeks and days
test("withdrawals chart slider", async ({ page }) => {
  await page.goto("/machines/m03");

  // Starts at 12 weeks, one bar per week
  await expect(page.getByText("Show the last 12 weeks")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Withdrawals per week" })).toBeVisible();

  // Slide down to 4 weeks → one bar per day
  await page.getByRole("slider").fill("4");
  await expect(page.getByText("Show the last 4 weeks")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Withdrawals per day" })).toBeVisible();
});
