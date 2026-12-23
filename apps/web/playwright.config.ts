import { defineConfig, devices } from "@playwright/test";
// Runs against a local Supabase stack (`pnpm db:start`) and a production build of the site.
export default defineConfig({
  testDir: "e2e", timeout: 90_000, fullyParallel: true, reporter: "list", use: { baseURL: process.env.E2E_URL ?? "http://localhost:3000", trace: "retain-on-failure", reducedMotion: "reduce", launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] } : {} } as never,
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "phone", use: { ...devices["Pixel 7"] }, grep: /@phone/ }],
  webServer: process.env.E2E_URL ? undefined : { command: "pnpm start", url: "http://localhost:3000", reuseExistingServer: true },
});
