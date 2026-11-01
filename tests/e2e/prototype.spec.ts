import { expect, test as base, type Page } from "@playwright/test";
import { connectIsolatedChrome } from "./localChrome";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";

// Attach to the user's running Chrome; never launch or close that browser.
const test = base.extend<{ game: Page }>({
  game: async ({}, use) => {
    let endpoint = process.env.FE7_CDP_ENDPOINT;
    if (!endpoint) {
      const [port, path] = readFileSync(`${homedir()}/Library/Application Support/Google/Chrome/DevToolsActivePort`, "utf8").trim().split("\n");
      endpoint = `ws://127.0.0.1:${port}${path}`;
    }
    const { browser, disconnect } = await connectIsolatedChrome(endpoint);
    const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.FE7_URL ?? "http://127.0.0.1:5173");
    await expect(page.locator("#map-shell")).toHaveAttribute("data-rendered", "8,7");
    await use(page);
    expect(errors).toEqual([]);
    await context.close();
    disconnect();
  }
});

const tile = (page: Page, x: number, y: number) => page.locator(`.tile-hit[data-x="${x}"][data-y="${y}"]`);

test("desktop movement rollback, forecast cancellation, confirmed combat and enemy phase", async ({ game: page }) => {
  await tile(page, 2, 4).click();
  await tile(page, 4, 4).click();
  await expect(page.locator("#panel-title")).toHaveText("Commands");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara/);
  await tile(page, 4, 4).click();
  await page.getByRole("button", { name: "Attack", exact: true }).click();
  await page.getByRole("button", { name: /Iron Sword/ }).click();
  await tile(page, 4, 3).click();
  await expect(page.locator(".forecast")).toContainText("Raider");
  await page.screenshot({ path: "test-results/desktop-forecast.png", fullPage: true });
  const target = await tile(page, 4, 3).getAttribute("aria-label");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(tile(page, 4, 3)).toHaveAttribute("aria-label", target!);
  await tile(page, 4, 3).click();
  await page.getByRole("button", { name: "Confirm Attack" }).click();
  await expect(tile(page, 4, 4)).toHaveAttribute("aria-label", /Mara.*done/);
  await expect(page.locator("#log")).toContainText("damage");
  await page.getByRole("button", { name: "End Player Phase" }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.locator("#phase")).toContainText("Enemy Phase");
  await expect(page.locator("#phase")).toContainText("TURN 02", { timeout: 10000 });
  await expect(page.locator("#phase")).toContainText("Player Phase");
});

test("healer restores a wounded ally and spends one staff use", async ({ game: page }) => {
  await tile(page, 1, 6).click();
  await tile(page, 1, 4).click();
  await page.getByRole("button", { name: /Heal/ }).click();
  await tile(page, 2, 4).click();
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 24 HP/);
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Vale.*done/);
  await expect(page.locator("#log")).toContainText("healed Mara for 6 HP");
});

test("inventory item use and restart confirmation", async ({ game: page }) => {
  await tile(page, 2, 4).click();
  await tile(page, 2, 4).click();
  await page.getByRole("button", { name: "Items", exact: true }).click();
  await page.getByRole("button", { name: /Use Vulnerary/ }).click();
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 24 HP, done/);
  await page.getByRole("button", { name: "Restart battle", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /24 HP, done/);
  await page.getByRole("button", { name: "Restart battle", exact: true }).click();
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 18 HP$/);
});

test("mobile is fully framed, nonblank and interactive without horizontal overflow", async ({ game: page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const box = await page.locator("canvas").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(8 / 7, 1);
  expect(box!.width).toBeGreaterThan(300);
  await tile(page, 2, 4).click();
  await tile(page, 4, 4).click();
  await page.getByRole("button", { name: "Attack", exact: true }).click();
  await page.getByRole("button", { name: /Iron Sword/ }).click();
  await page.getByRole("button", { name: /Raider.*22 HP/ }).click();
  await expect(page.locator(".forecast")).toBeVisible();
  await page.screenshot({ path: "test-results/mobile-forecast.png", fullPage: true });
  await page.getByRole("button", { name: "Confirm Attack" }).click();
  await expect(tile(page, 4, 4)).toHaveAttribute("aria-label", /done/);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("keyboard selection and cancellation", async ({ game: page }) => {
  await tile(page, 1, 5).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-mode", "move");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-mode", "idle");
});
