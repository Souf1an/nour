import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end smoke tests against a production build.
 * Locally they drive the installed Google Chrome (no browser download); on CI set
 * PW_BUNDLED=1 after `pnpm exec playwright install chromium`.
 * Point E2E_BASE_URL at a running server to skip the build.
 */
const port = 3100;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    ...(process.env.PW_BUNDLED ? {} : { channel: "chrome" }),
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm build && pnpm start -p ${port}`,
        url: `${baseURL}/en`,
        timeout: 300_000,
        reuseExistingServer: !process.env.CI,
      },
});
