import { expect, test } from "@playwright/test";
import { watch, withSamples } from "./helpers";
const APP = ["", "/wardrobe", "/wardrobe/add", "/outfits", "/fitting-room", "/saved", "/recreate", "/try-on", "/shop", "/compare", "/gaps", "/planner", "/wishlist", "/calendar", "/travel", "/laundry", "/analytics", "/challenges", "/shared", "/stylist", "/more", "/profile", "/colours", "/style-dna", "/subscription", "/settings", "/help", "/notifications"].map((p) => "/app" + p);
const PUBLIC = ["/", "/features", "/how-it-works", "/demo", "/pricing", "/about", "/faq", "/contact", "/privacy", "/terms", "/login", "/signup", "/forgot"];
const overflow = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
test("every signed-in page opens cleanly and fits the screen @phone", async ({ page }, info) => {
  test.setTimeout(180_000); const errors = watch(page); await withSamples(page);
  for (const p of APP) { await page.goto(p); await expect(page.locator("h1").first()).toBeVisible({ timeout: 15_000 }); await page.waitForTimeout(500); expect.soft(await page.evaluate(overflow), `${p} scrolls sideways`).toBeLessThanOrEqual(1); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}${p.replace(/\//g, "_")}.png`, fullPage: true }); expect.soft(errors.splice(0), p).toEqual([]); }
});
test("every public page opens cleanly and fits the screen @phone", async ({ page }, info) => {
  const errors = watch(page);
  for (const p of PUBLIC) { await page.goto(p); await expect(page.locator("h1").first()).toBeVisible(); await page.waitForTimeout(300); expect.soft(await page.evaluate(overflow), `${p} scrolls sideways`).toBeLessThanOrEqual(1); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${info.project.name}_public${p.replace(/\//g, "_")}.png`, fullPage: true }); expect.soft(errors.splice(0), p).toEqual([]); }
});
