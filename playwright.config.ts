import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:3000";

// Tests run against the production build: run `npm run build` first.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: { baseURL: url, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npm run start", url, reuseExistingServer: false },
});
