import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await expect(page.locator("#map-shell")).toHaveAttribute("data-rendered", "8,7");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#error")).toBeEmpty();
  }
});

const tile = (page: Page, x: number, y: number) => page.locator(`.tile-hit[data-x="${x}"][data-y="${y}"]`);
const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();

test("movement rollback, forecast cancellation, confirmed combat and enemy phase", async ({ game: page }) => {
  await activate(tile(page, 2, 4));
  await activate(tile(page, 4, 4));
  await expect(page.locator("#panel-title")).toHaveText("Commands");
  await activate(page.getByRole("button", { name: "Back", exact: true }));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara/);
  await activate(tile(page, 4, 4));
  await activate(page.getByRole("button", { name: "Attack", exact: true }));
  await activate(page.getByRole("button", { name: /Iron Sword/ }));
  await activate(tile(page, 4, 3));
  await expect(page.locator(".forecast")).toContainText("Raider");
  await page.screenshot({ path: test.info().outputPath("desktop-forecast.png"), fullPage: true });
  const target = await tile(page, 4, 3).getAttribute("aria-label");
  await activate(page.getByRole("button", { name: "Back", exact: true }));
  await expect(tile(page, 4, 3)).toHaveAttribute("aria-label", target!);
  await activate(tile(page, 4, 3));
  await activate(page.getByRole("button", { name: "Confirm Attack" }));
  await expect(tile(page, 4, 4)).toHaveAttribute("aria-label", /Mara.*done/);
  await expect(page.locator("#log")).toContainText("damage");
  await activate(page.getByRole("button", { name: "End Player Phase" }));
  await activate(page.getByRole("button", { name: "Confirm", exact: true }));
  await expect(page.locator("#phase")).toContainText("Enemy Phase");
  await expect(page.locator("#phase")).toContainText("TURN 02", { timeout: 10000 });
  await expect(page.locator("#phase")).toContainText("Player Phase");
});

test("healer restores a wounded ally and spends one staff use", async ({ game: page }) => {
  await activate(tile(page, 1, 6));
  await activate(tile(page, 1, 4));
  await activate(page.getByRole("button", { name: /Heal/ }));
  await activate(tile(page, 2, 4));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 24 HP/);
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Vale.*done/);
  await expect(page.locator("#log")).toContainText("healed Mara for 6 HP");
});

test("inventory item use and restart confirmation", async ({ game: page }) => {
  await activate(tile(page, 2, 4));
  await activate(tile(page, 2, 4));
  await activate(page.getByRole("button", { name: "Items", exact: true }));
  await activate(page.getByRole("button", { name: /Use Vulnerary/ }));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 24 HP, done/);
  await activate(page.getByRole("button", { name: "Restart battle", exact: true }));
  await activate(page.getByRole("button", { name: "Cancel", exact: true }));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /24 HP, done/);
  await activate(page.getByRole("button", { name: "Restart battle", exact: true }));
  await activate(page.getByRole("button", { name: "Confirm", exact: true }));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Mara, 18 HP$/);
});

test("narrow viewport is fully framed, nonblank and interactive without horizontal overflow", async ({ game: page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const box = await page.locator("canvas").boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(8 / 7, 1);
  expect(box!.width).toBeGreaterThan(300);
  await activate(tile(page, 2, 4));
  await activate(tile(page, 4, 4));
  await activate(page.getByRole("button", { name: "Attack", exact: true }));
  await activate(page.getByRole("button", { name: /Iron Sword/ }));
  await activate(tile(page, 4, 3));
  await expect(page.locator(".forecast")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("mobile-forecast.png"), fullPage: true });
  await activate(page.getByRole("button", { name: "Confirm Attack" }));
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
