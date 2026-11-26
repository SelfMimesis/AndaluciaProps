import { defineConfig, devices } from "@playwright/test";
const url = process.env.E2E_BASE_URL || "http://127.0.0.1:3000";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: url,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 960 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: {
    command: "pnpm dev --hostname 127.0.0.1",
    url,
    reuseExistingServer: true,
    timeout: 90000,
  },
});
