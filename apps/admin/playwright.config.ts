import { defineConfig, devices } from "@playwright/test";
// Runs against a local Supabase stack (`pnpm db:start`), with DB_URL able to grant the test role.
export default defineConfig({
  testDir: "e2e", timeout: 90_000, fullyParallel: true, reporter: "list", use: { baseURL: process.env.E2E_URL ?? "http://localhost:3200", trace: "retain-on-failure", reducedMotion: "reduce", launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {} } as never,
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_URL ? undefined : { command: "pnpm start", url: "http://localhost:3200", reuseExistingServer: true },
});
