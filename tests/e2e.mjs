// End-to-end smoke test (Playwright). Usage: BASE=http://localhost:3123 node tests/e2e.mjs [screenshotDir]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright"); // pre-installed globally in CI image; or `npm i -D playwright`

const BASE = process.env.BASE ?? "http://localhost:3000";
const shots = process.argv[2];
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 15"], colorScheme: "dark" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("dialog", (d) => d.accept(d.type() === "prompt" ? "My lunch" : undefined));
const shot = async (n) => shots && page.screenshot({ path: `${shots}/${n}.png` });
const step = (m) => console.log("✓", m);

await page.goto(BASE);
await page.getByRole("button", { name: "Let's begin" }).click();
await page.getByPlaceholder("Your name").fill("Asha");
await page.getByRole("button", { name: "Continue" }).click();
await page.getByPlaceholder("Skip if you prefer").fill("62");
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Football" }).click();
await page.getByRole("button", { name: "knees" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Continue" }).click();
await page.getByRole("button", { name: "Create my plan" }).click();
await page.getByText("Asha", { exact: false }).first().waitFor();
step("onboarding → home");
await shot("01-home-empty");

// Hydration
await page.getByRole("button", { name: "+250" }).click();
await page.getByRole("button", { name: "+500" }).click();
await page.getByText("0.75 L").waitFor();
step("water 750 ml reflected in ring");

// Meal via search
await page.locator(".nav").getByRole("button", { name: "Scan" }).click();
await page.getByRole("button", { name: /Search foods/ }).click();
await page.getByPlaceholder("e.g. ugali, chapati, mango").fill("ugali");
await page.getByRole("button", { name: /Ugali \(maize\)/ }).click();
await page.getByText("Confirm your meal").waitFor();
await page.getByPlaceholder("Add a food (search)…").fill("Maharage (bean stew)");
await page.getByRole("button", { name: "Add", exact: true }).click();
await shot("02-meal-editor");
await page.getByRole("button", { name: "Log meal" }).click();
await page.getByText(/Ugali \(maize\), Maharage/).waitFor();
// ugali plate 350 g = 392 kcal; maharage bowl 250 g = 350 kcal → 742
await page.getByText(/742 kcal/).first().waitFor();
step("meal logged; deterministic total 742 kcal");
await shot("03-diary");

// Activity
await page.locator(".nav").getByRole("button", { name: "Train" }).click();
await page.getByRole("button", { name: "Sports & activities" }).click();
await page.getByPlaceholder(/Search .* activities/).fill("Football (soccer)");
await page.getByRole("button", { name: /Football \(soccer\), match/ }).click();
await page.getByRole("button", { name: "Log activity" }).click();
await page.getByText("Recent activity").waitFor();
step("activity logged with MET estimate");

// Guided workout (5 min), click through all blocks
await page.getByRole("button", { name: "Today's plan" }).click();
await page.getByRole("button", { name: "5", exact: true }).click();
await shot("04-train-plan");
await page.getByRole("button", { name: /Start guided workout/ }).click();
await shot("05-workout-mode");
for (let i = 0; i < 60; i++) {
  if (await page.getByText("Workout complete!").isVisible()) break;
  const done = page.getByRole("button", { name: "✓ Done" });
  if (await done.isVisible()) await done.click(); else await page.getByRole("button", { name: "Next" }).click();
}
await page.getByText("Workout complete!").waitFor();
await page.getByRole("button", { name: "Just right" }).click();
await shot("06-workout-done");
await page.getByRole("button", { name: "Save to history" }).click();
step("workout completed and saved");

// Home reflects workout
await page.locator(".nav").getByRole("button", { name: "Home" }).click();
await page.getByText(/1 workout ·/).waitFor();
step("home shows 1 workout");
await shot("07-home-filled");

// Insights + weekly report
await page.locator(".nav").getByRole("button", { name: "Insights" }).click();
await page.getByText("Days with records").waitFor();
await shot("08-insights");
await page.getByRole("button", { name: "Weekly report" }).click();
await page.getByText("1. Overview").waitFor();
await page.getByText(/missing data, not inactivity/).waitFor();
await page.getByText(/First Workout|Completed 1 guided workout/).first().waitFor();
step("weekly report generated from records");
await shot("09-report");
await page.getByRole("dialog", { name: "ALMAT Weekly Intelligence" }).getByRole("button", { name: "✕" }).click();

// Chat honest unconfigured state
await page.locator(".nav").getByRole("button", { name: "ALMAT" }).click();
await page.getByText("ALMAT AI isn't connected yet").waitFor();
step("chat shows honest not-configured state");
await shot("10-chat");

// Persistence across reload
await page.reload();
await page.locator(".nav").getByRole("button", { name: "Scan" }).click();
await page.getByText(/Ugali \(maize\), Maharage/).waitFor();
step("data persists after reload");

// Light mode render
await page.emulateMedia({ colorScheme: "light" });
await page.locator(".nav").getByRole("button", { name: "Home" }).click();
await shot("11-home-light");

const real = errors.filter((e) => !/favicon/.test(e));
if (real.length) { console.error("Console errors:", real); process.exitCode = 1; } else step("no console errors");
await browser.close();
