import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
// E2E_BASE_URL=https://… runs the suite against a deployment instead of a local server
const REMOTE = process.env.E2E_BASE_URL;
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: REMOTE ?? `http://localhost:${PORT}`, viewport: { width: 1280, height: 720 }, acceptDownloads: true, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } }],
  webServer: REMOTE ? undefined : {
    command: process.env.CI ? `node scripts/gen-data.mjs && next start -p ${PORT}` : `node scripts/gen-data.mjs && next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { LANDED_MODE: "demo" },
  },
});
