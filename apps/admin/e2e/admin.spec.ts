import { execFileSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", KEY = process.env.SUPABASE_KEY!, DB = process.env.DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const sql = (q: string) => execFileSync("psql", [DB, "-v", "ON_ERROR_STOP=1", "-qAtc", q], { encoding: "utf8" }).trim();
async function person(role?: string) {
  const email = `staff-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`, password = "a-long-test-password";
  const r = await fetch(`${URL_}/auth/v1/signup`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) }), { user } = await r.json() as { user: { id: string } };
  if (role) sql(`insert into public.admin_roles (user_id, role) values ('${user.id}', '${role}')`); return { email, password, id: user.id };
}
const signIn = async (page: Page, p: { email: string; password: string }) => { await page.goto("/"); await page.getByLabel("Email").fill(p.email); await page.getByLabel("Password").fill(p.password); await page.getByRole("button", { name: "Sign in" }).click(); };
test("an ordinary account sees nothing", async ({ page }) => { await signIn(page, await person()); await expect(page.getByRole("heading", { name: "Staff only" })).toBeVisible(); });
test("support staff only get support pages, on screen and in the database", async ({ page }) => {
  const p = await person("support"); await signIn(page, p); await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible(); await expect(page.getByRole("link", { name: "Payments" })).toHaveCount(0); await page.goto("/payments"); await expect(page.getByText("Not part of your role")).toBeVisible();
  const { access_token } = await (await fetch(`${URL_}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(p) })).json() as { access_token: string }, h = { apikey: KEY, Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" };
  expect((await fetch(`${URL_}/rest/v1/rpc/admin_payments`, { method: "POST", headers: h, body: "{}" })).status).toBe(403);
  await fetch(`${URL_}/rest/v1/rpc/admin_set`, { method: "POST", headers: h, body: JSON.stringify({ target: "flag", key: "vision", value: false }) }); expect(sql("select enabled from public.feature_flags where key = 'vision'")).toBe("t");
  expect(await (await fetch(`${URL_}/rest/v1/clothing_items?select=id`, { headers: h })).json()).toEqual([]);
});
test("an owner can run every page and the changes are recorded", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); const p = await person("owner"), subject = `Help ${Date.now()}`; sql(`insert into public.support_tickets (email, subject, message) values ('a@example.com', '${subject}', 'Please help me.')`);
  await signIn(page, p); await expect(page.getByText("New this week")).toBeVisible(); const shot = async (n: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${n}.png`, fullPage: false }); }; await shot("a-overview");
  await page.getByRole("link", { name: "People" }).click(); await page.getByLabel("Name or email").fill(p.email); await expect(page.getByRole("row")).toHaveCount(2); await shot("a-people");
  await page.getByRole("link", { name: "Support" }).click(); const t = page.getByRole("listitem").filter({ hasText: subject }); await t.getByRole("button", { name: "Resolve" }).click(); await expect(t).toHaveCount(0); await shot("a-support");
  for (const [l, h] of [["Payments", "Payments"], ["Failed jobs", "Failed jobs"]]) { await page.getByRole("link", { name: l }).click(); await expect(page.getByRole("heading", { name: h })).toBeVisible(); await expect(page.getByText("Loading…")).toHaveCount(0); }
  await page.getByRole("link", { name: "Plans and limits" }).click(); await page.getByRole("button", { name: "Save Premium" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await shot("a-plans");
  await page.getByRole("link", { name: "Switches" }).click(); const box = page.getByRole("checkbox", { name: /Virtual try-on/ }); await expect(box).toBeChecked(); await box.click(); await expect(box).not.toBeChecked(); await box.click(); await expect(box).toBeChecked(); await shot("a-switches");
  await page.getByRole("link", { name: "Announce" }).click(); await page.getByLabel("Title").fill("Test note"); await page.getByLabel("Message").fill("Only a local test."); await page.getByRole("button", { name: "Send" }).click(); await page.getByRole("button", { name: "Yes, send to everyone" }).click(); await expect(page.getByText("Sent to everyone.")).toBeVisible();
  await page.getByRole("link", { name: "Audit log" }).click(); await expect(page.getByText("admin.announce").first()).toBeVisible(); await expect(page.getByText("admin.plan").first()).toBeVisible(); await shot("a-log"); expect(errors).toEqual([]);
});
