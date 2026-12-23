import { expect, test } from "@playwright/test";
import { signUp, watch, withSamples } from "./helpers";
const later = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test("a new person signs up, answers the quiz and reaches their wardrobe @phone", async ({ page }) => {
  const errors = watch(page); await signUp(page); await page.goto("/onboarding");
  await page.getByLabel("City").fill("Surat"); await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "What do you like?" })).toBeVisible(); await page.getByRole("button", { name: "Minimalist" }).click(); await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "What are the rules?" })).toBeVisible(); await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Your sizes" })).toBeVisible(); await page.getByRole("button", { name: "Skip this" }).click();
  for (let i = 0; i < 16; i++) { await expect(page.getByText(`${i + 1} of 16`)).toBeVisible(); await page.getByRole("button", { name: i % 2 ? "Not for me" : "I like this", exact: true }).click(); }
  await page.getByRole("button", { name: "See my Style DNA" }).click(); await expect(page.getByRole("heading", { name: "Your rail is ready" })).toBeVisible();
  await page.getByRole("button", { name: /sample wardrobe/ }).click(); await expect(page).toHaveURL(/\/app$/); await expect(page.getByRole("button", { name: "Wear today" })).toBeVisible({ timeout: 20_000 }); expect(errors).toEqual([]);
});
test("looks can be made, saved, scheduled and worn", async ({ page }) => {
  await withSamples(page); await page.goto("/app/outfits"); await page.getByLabel("Occasion").selectOption("office"); await page.getByRole("button", { name: "Make looks" }).last().click();
  await expect(page.getByRole("button", { name: "Wear today" })).toBeVisible({ timeout: 20_000 }); await page.getByRole("button", { name: "Save", exact: true }).click(); await expect(page.getByText("Saved to your looks.")).toBeVisible();
  await page.getByRole("button", { name: "Schedule" }).click(); await page.getByLabel("Day", { exact: true }).last().fill(later(2)); await page.getByRole("button", { name: "Add to calendar" }).click(); await expect(page.getByText("Added to your calendar.")).toBeVisible();
  await page.getByRole("button", { name: "Wear today" }).click(); await expect(page.getByText("Logged as worn today.")).toBeVisible(); await page.goto("/app"); await expect(page.getByRole("heading", { name: "Recently worn" })).toBeVisible(); await expect(page.locator("ul.scroller li").first()).toBeVisible();
  await page.goto("/app/laundry"); await expect(page.getByRole("heading", { name: /Being worn|Needs washing/ }).first()).toBeVisible();
});
test("a purchase is scored, compared and only enters the wardrobe once bought", async ({ page }) => {
  await withSamples(page); await page.goto("/app/shop");
  for (const [type, price] of [["trousers", "2500"], ["blazer", "7000"]]) { await page.getByRole("button", { name: "Describe it instead" }).click(); await page.getByLabel("Type").selectOption(type); await page.getByLabel("Price").fill(price); await page.getByRole("button", { name: "Should I buy it?" }).click(); await expect(page.getByRole("heading", { name: "How it scored" })).toBeVisible({ timeout: 15_000 }); await page.getByRole("button", { name: "Compare", exact: true }).click(); if (type === "trousers") await page.getByRole("button", { name: "Check something else" }).click(); }
  await page.getByRole("link", { name: "Compare 2" }).click(); await expect(page.getByRole("row", { name: /Verdict/ })).toBeVisible();
  await page.goto("/app/shop"); await page.getByRole("button", { name: /trousers/i }).first().click(); await page.getByRole("button", { name: "I bought it" }).click(); await expect(page.getByText("It is on your rail now.")).toBeVisible(); await page.goto("/app/wardrobe"); await expect(page.getByText("28 pieces")).toBeVisible();
});
test("a photo becomes a cut-out in private storage", async ({ page }) => {
  await signUp(page); await page.goto("/app/wardrobe/add");
  const png = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 700; c.height = 800; const x = c.getContext("2d")!; x.fillStyle = "#f4f4f2"; x.fillRect(0, 0, 700, 800); x.fillStyle = "#1d2a44"; x.fillRect(180, 160, 340, 460); return c.toDataURL("image/png").split(",")[1]; });
  await page.getByTestId("photos").setInputFiles({ name: "shirt.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") }); await expect(page.getByLabel("Compare the photo with the cutout")).toBeVisible({ timeout: 20_000 });
  await page.getByLabel("Name").fill("My navy shirt"); await expect(page.getByText("Navy").first()).toBeVisible(); await page.getByRole("button", { name: "Add to wardrobe" }).click(); await expect(page.getByText("On the rail.")).toBeVisible({ timeout: 15_000 });
  await page.goto("/app/wardrobe"); const img = page.getByRole("img", { name: "My navy shirt" }); await expect(img).toBeVisible(); const src = (await img.getAttribute("src"))!; expect(src).toContain("token="); expect((await page.request.get(src)).status()).toBe(200); expect((await page.request.get(src.replace("/sign/", "/public/").split("?")[0])).ok()).toBe(false);
});
test("trips, events, gaps, planner and fitting room work", async ({ page }) => {
  await withSamples(page); await page.goto("/app/travel"); await page.getByRole("button", { name: "Plan a trip" }).first().click(); await page.getByLabel("Destination").fill("Goa"); await page.getByRole("button", { name: "Pack for me" }).click(); await expect(page.getByRole("heading", { name: "Packing list" })).toBeVisible({ timeout: 45_000 }); await page.getByRole("checkbox").first().check(); await expect(page.getByText(/^1 of/)).toBeVisible();
  await page.goto("/app/calendar"); await page.getByRole("button", { name: "Add event" }).first().click(); await page.getByLabel("What is it?").fill("Riya's reception"); await page.getByRole("button", { name: "Save event" }).click(); await expect(page.getByText("Riya's reception").first()).toBeVisible();
  await page.goto("/app/planner"); await page.getByRole("button", { name: "I have ₹5,000. What should I buy?" }).click(); await expect(page.getByRole("link", { name: "Myntra" }).first()).toBeVisible();
  await page.goto("/app/fitting-room"); await page.getByRole("button", { name: /^Add / }).first().click(); await page.getByLabel("Kind of piece").selectOption("bottom"); await page.getByRole("button", { name: /^Add / }).first().click(); await expect(page.getByText("Colour harmony")).toBeVisible(); await page.getByRole("button", { name: "Save", exact: true }).click(); await page.getByRole("dialog").getByRole("button", { name: "Save" }).click(); await expect(page.getByText("Saved to your looks.")).toBeVisible();
});
test("a shared wardrobe opens for the invited person and closes when access is removed", async ({ browser }) => {
  const a = await (await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] })).newPage(), b = await (await browser.newContext()).newPage(); await withSamples(a); await signUp(b);
  await a.goto("/app/shared"); await a.getByRole("button", { name: "Invite someone" }).click(); await expect(a.getByText(/Link copied/)).toBeVisible(); const link = await a.evaluate(() => navigator.clipboard.readText());
  await b.goto(link); await b.getByRole("button", { name: "Accept" }).click(); await expect(b.getByRole("heading", { name: "You can now dress together" })).toBeVisible(); await b.goto("/app/shared"); await b.getByRole("button", { name: "Dress together" }).click(); await expect(b.getByText(/^Them,/).first()).toBeVisible({ timeout: 15_000 });
  await a.reload(); await a.getByRole("button", { name: "Remove access" }).click(); await expect(a.getByText("Access removed.")).toBeVisible(); await b.reload(); await expect(b.getByText(/When someone sends you a link/)).toBeVisible();
});
test("someone can download their data and erase the account", async ({ page }) => {
  const a = await withSamples(page); await page.goto("/app/settings"); const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download everything" }).click()]); expect(file.suggestedFilename()).toMatch(/^drapemind-.*json$/);
  await page.getByRole("button", { name: "Delete my account" }).click(); await page.getByLabel("Type DELETE to confirm").fill("DELETE"); await page.getByRole("button", { name: "Delete everything" }).click(); await expect(page).toHaveURL(/goodbye/, { timeout: 20_000 });
  await page.goto("/login"); await page.getByLabel("Email").fill(a.email); await page.getByLabel("Password").fill(a.password); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(page.getByText(/incorrect|invalid|match/i)).toBeVisible();
});
test("visitors are sent to sign in, and the contact form reaches us", async ({ page }) => {
  await page.goto("/app/wardrobe"); await expect(page).toHaveURL(/login\?next=/); await page.goto("/contact"); await page.getByLabel("Your email").fill("visitor@example.com"); await page.getByLabel("Subject").fill("Hello"); await page.getByLabel("Message").fill("A question about plans"); await page.getByRole("button", { name: "Send" }).click(); await expect(page.getByText(/Your message is with us/)).toBeVisible();
});
test("a photo of yourself can only be added after agreeing @phone", async ({ page }) => {
  const errors = watch(page); await signUp(page); await page.goto("/app/try-on"); await expect(page.getByRole("heading", { name: "See your clothes on you" })).toBeVisible();
  await expect(page.locator("[inert]")).toHaveCount(1); await page.getByRole("checkbox").check(); await expect(page.locator("[inert]")).toHaveCount(0); await expect(page.getByRole("button", { name: "Take photo" })).toBeEnabled(); expect(errors.filter((e) => !/pose_landmarker|TensorFlow|Failed to fetch/.test(e))).toEqual([]);
});
