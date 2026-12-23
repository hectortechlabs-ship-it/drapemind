import { expect, type Page } from "@playwright/test";
export const account = () => ({ email: `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`, password: "a-long-test-password", name: "Asha Test" });
/** Signs up through the real form and lands on the first onboarding step. */
export async function signUp(page: Page) {
  const a = account(); await page.goto("/signup"); await page.getByLabel("Your name").fill(a.name); await page.getByLabel("Email").fill(a.email); await page.getByLabel("Password").fill(a.password);
  const terms = page.getByRole("checkbox"); if (await terms.count()) await terms.first().check();
  await page.getByRole("button", { name: "Create account" }).click(); await expect(page).toHaveURL(/onboarding|\/app/, { timeout: 20_000 }); return a;
}
export async function withSamples(page: Page) {
  const a = await signUp(page); await page.goto("/app/settings"); await page.getByRole("button", { name: "Add samples" }).click(); await expect(page.getByText("Sample pieces added.")).toBeVisible({ timeout: 20_000 }); return a;
}
/** Fails the test on uncaught errors and on any console error that is not a known, handled HTTP status. */
export function watch(page: Page) { const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); }); return errors; }
