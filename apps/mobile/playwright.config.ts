import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: "e2e", fullyParallel: true, workers: 2, reporter: "list", use: { baseURL: process.env.BASE_URL ?? "http://localhost:3100", viewport: { width: 390, height: 844 }, hasTouch: true, launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {} } });
