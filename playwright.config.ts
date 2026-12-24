import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3211);

/** Runs against a production build: `pnpm build` first. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    locale: "ca-ES",
    timezoneId: "Europe/Madrid",
    trace: "retain-on-failure",
  },
  webServer: { command: `pnpm start -p ${port}`, port, reuseExistingServer: true },
});
