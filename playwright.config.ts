import { defineConfig, devices } from "@playwright/test";

// Playwright settings: where the tests live, which browser, and how to start the app
export default defineConfig({
  testDir: "./e2e", // our end-to-end tests live in this folder
  workers: 1, // one test at a time: they share one database (and only one run can be open)
  use: {
    baseURL: "http://localhost:3000", // so tests can say page.goto("/run/start")
    ...devices["Pixel 7"], // a phone-sized Chrome screen: Riley uses the app on her phone
    trace: "retain-on-failure", // if a test fails, keep a step-by-step recording to look at
  },
  // Start the app before the tests (or reuse it if `pnpm dev` is already running)
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: false, // always its own app, with the stand-in AI (stop pnpm dev first)
    timeout: 120_000, // the first start can be slow
    env: { FAKE_AI: "1" }, // the AI gives a stand-in answer in tests (see src/app/expenses/ai.ts)
  },
});
