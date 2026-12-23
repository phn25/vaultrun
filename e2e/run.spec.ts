import { expect, test } from "@playwright/test";

// Home page shows the main button
test("home page opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Start today|Continue run/ })).toBeVisible();
});

// Riley's main flow: start a run, see the cash in the bag, then cancel it
test("start a run, then cancel it", async ({ page }) => {
  // 1. Fill in the Start today form, like Riley would
  await page.goto("/run/start");
  await page.getByLabel("Starting odometer").fill("12345");
  await page.getByLabel("Cash from home ($)").fill("3000");
  await page.getByRole("button", { name: "Start today" }).click();

  // 2. The app should open the new run's page and show $3,000 in the bag
  await expect(page).toHaveURL(/\/run\/\d+$/);
  await expect(page.getByText("Starting odometer: 12345")).toBeVisible();
  await expect(page.getByText("In the bag").locator("..")).toContainText("$3,000");
  await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");

  // 3. Clean up: cancel the run, so the next test run starts fresh
  await page.getByText("Started this run by mistake?").click();
  await page.getByLabel("Why are you cancelling?").fill("Playwright test run");
  await page.getByRole("button", { name: "Cancel this run" }).click();
  await expect(page.getByRole("heading", { name: "Run cancelled" })).toBeVisible();
});

// Start today has a way back home (Phuong, Dec 6)
test("Start today links back home", async ({ page }) => {
  await page.goto("/run/start");
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});
