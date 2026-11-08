import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

const SAVE = "got-original:save:v1";
const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);

test("an unavailable save blocks writes until reload succeeds while the current game remains playable", async ({ page }) => {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await activate(tile(page, 2, 4)); await activate(tile(page, 3, 3));
  await activate(page.locator("#original-wait"));
  const previous = await page.evaluate(key => localStorage.getItem(key), SAVE);
  // Fault only the isolated test context's read API. Writes still work. No
  // campaign fixture or UI-control hook is injected into the application.
  await page.evaluate(key => {
    const read = Storage.prototype.getItem;
    Object.assign(window, {
      readProtectedTestSave: () => read.call(localStorage, key),
      restoreTestStorage: () => { Storage.prototype.getItem = read; }
    });
    Storage.prototype.getItem = function (requested: string) {
      if (requested === key) throw new DOMException("Read denied", "SecurityError");
      return read.call(this, requested);
    };
  }, SAVE);
  const preserved = () => page.evaluate(() => (window as unknown as { readProtectedTestSave(): string | null }).readProtectedTestSave());
  await activate(page.locator("#pov-load"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "recovery");
  await expect(page.locator("#pov-save")).toBeDisabled();
  expect(await preserved()).toBe(previous);
  await activate(page.getByRole("button", { name: "Continue without saving", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
  await activate(tile(page, 1, 5)); await activate(tile(page, 1, 5));
  await activate(page.locator("#original-wait"));
  await activate(page.locator("#pov-save"));
  await expect(page.locator("#pov-status")).toContainText("without saving");
  expect(await preserved()).toBe(previous);
  await page.evaluate(() => (window as unknown as { restoreTestStorage(): void }).restoreTestStorage());
  await activate(page.locator("#pov-load"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
  await expect(tile(page, 1, 5).locator('[data-unit-id="lord"]')).not.toHaveClass(/spent/);
  await activate(page.locator("#pov-save"));
  await expect(page.locator("#pov-save-error")).toBeEmpty();
  expect(await page.evaluate(key => localStorage.getItem(key), SAVE)).toBe(previous);
});
