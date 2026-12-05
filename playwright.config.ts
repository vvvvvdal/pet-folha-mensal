import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5013",
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    // Real WebKit for iPhone-only layout bugs (date and time inputs). Needs the system
    // libraries from `sudo npx playwright install-deps webkit`, so it runs only with PW_WEBKIT=1.
    ...(process.env.PW_WEBKIT
      ? [{ name: "iphone", testMatch: /fields\.spec\.ts/, use: { ...devices["iPhone 13"] } }]
      : []),
  ],
  webServer: {
    command:
      "node node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 -p 5013",
    url: "http://127.0.0.1:5013",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
