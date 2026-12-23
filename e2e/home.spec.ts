import { expect, test, type Page } from "@playwright/test";

// Tap "Expand all" until the page answers. toPass = try again until it works: right after
// the page loads, React may not be listening yet (a real person is never that fast)
async function expandAll(page: Page) {
  const expand = page.getByRole("button", { name: "Expand all" });
  await expect(async () => {
    if (await expand.isVisible()) await expand.click();
    await expect(page.getByRole("button", { name: "Collapse all" })).toBeVisible({ timeout: 1000 });
  }).toPass();
}

// Home: problem machines always show, running ones open on tap
test("home shows problems first and opens the running machines on tap", async ({ page }) => {
  await page.goto("/");
  const machineLinks = page.locator('a[href^="/machines/m"]'); // every machine row on the page
  const running = machineLinks.filter({ hasText: "Running" });

  await expect(machineLinks.filter({ hasText: "Offline" }).first()).toBeVisible();
  await expect(running.first()).toBeHidden(); // folded away

  await page.getByText(/^\d+ running$/).first().click();
  await expect(running.first()).toBeVisible();
});

// Start today / Continue run stays on the screen, at the top of the page and after scrolling down
test("the main button on home stays pinned while scrolling", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("link", { name: /Start today|Continue run/ });
  await expect(button).toBeInViewport({ ratio: 1 }); // ratio 1 = all of it, not just an edge

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(button).toBeInViewport({ ratio: 1 });
});

// On a computer, one button opens every area, and closes them again
test("expand all on a computer screen", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 }); // a laptop screen, just for this test
  await page.goto("/");
  const running = page.locator('a[href^="/machines/m"]').filter({ hasText: "Running" });
  const total = await running.count(); // all of them, folded away or not
  await expect(running.filter({ visible: true })).toHaveCount(0);

  await expandAll(page);
  await expect(running.filter({ visible: true })).toHaveCount(total);

  await page.getByRole("button", { name: "Collapse all" }).click();
  await expect(running.filter({ visible: true })).toHaveCount(0);
});

// Same button on the other four pages, at phone size, where it's only an icon.
// After one tap, no Fold on the page is closed
for (const path of ["/machines", "/machines/m03", "/money", "/expenses"]) {
  test(`expand all works on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("details[data-fold]:not([open])").first()).toBeAttached(); // some are closed

    await expandAll(page);
    await expect(page.locator("details[data-fold]:not([open])")).toHaveCount(0);
  });
}

// Machines list: one line each; tap a line for its details, then the green button for its page
test("machines list opens a machine's details, then its page", async ({ page }) => {
  await page.goto("/machines");
  const machine03 = page.getByRole("listitem").filter({ hasText: "Machine 03" });
  await expect(machine03.getByText("Target float:")).toBeHidden();

  await machine03.getByText("Machine 03").click();
  await expect(machine03.getByText("Target float:")).toBeVisible();

  await machine03.getByRole("link", { name: "Full details" }).click();
  await expect(page).toHaveURL(/\/machines\/m03$/);
  await expect(page.getByRole("heading", { name: "Machine 03" })).toBeVisible();
});
