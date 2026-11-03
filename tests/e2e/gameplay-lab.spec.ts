import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const test = base.extend<{ lab: Page }>({
  lab: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/mechanics-lab.html");
    await expect(page.getByRole("heading", { name: "Class & advancement lab", exact: true })).toBeVisible();
    await expect(page.getByText("Provisional test data", { exact: true })).toBeVisible();
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await noOverflow(page);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#lab-error")).toBeEmpty();
    await noOverflow(page);
  }
});

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const noOverflow = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

test("provisional soldier advancement requires levels and preserves career XP without stacking class benefits", async ({ lab: page }) => {
  const promotion = button(page, "Promote to Veteran Foot Soldier");
  await expect(page.locator("#lab-class")).toHaveText("Foot Soldier");
  await expect(page.locator("#lab-level")).toHaveText("1");
  await expect(page.locator("#lab-xp")).toHaveText("0");
  await expect(promotion).toBeDisabled();
  const startingBenefits = await page.locator("#lab-benefits").textContent();
  for (let level = 2; level <= 5; level++) {
    await activate(button(page, "Award 100 XP"));
    await expect(page.locator("#lab-level")).toHaveText(String(level));
    await expect(page.locator("#lab-xp")).toHaveText(String((level - 1) * 100));
    if (level < 5) await expect(promotion).toBeDisabled();
  }
  await expect(promotion).toBeEnabled();
  await activate(promotion);
  await expect(page.locator("#lab-class")).toHaveText("Veteran Foot Soldier");
  await expect(page.locator("#lab-level")).toHaveText("5");
  await expect(page.locator("#lab-xp")).toHaveText("400");
  await expect(promotion).toHaveCount(0);
  await expect(page.locator("#lab-log")).toContainText("Veteran Foot Soldier");
  const promotedBenefits = await page.locator("#lab-benefits").textContent() ?? "";
  expect(promotedBenefits).not.toBe(startingBenefits);
  await activate(button(page, "Award 25 XP"));
  await expect(page.locator("#lab-xp")).toHaveText("425");
  await expect(page.locator("#lab-level")).toHaveText("5");
  await expect(page.locator("#lab-benefits")).toHaveText(promotedBenefits);
  await page.screenshot({ path: test.info().outputPath("soldier-advancement.png"), fullPage: true });
});

test("new neutral test units reset advancement and follow only their defined class path", async ({ lab: page }) => {
  await activate(button(page, "Award 25 XP"));
  await expect(page.locator("#lab-xp")).toHaveText("25");
  await activate(button(page, "New scout test unit"));
  await expect(page.locator("#lab-class")).toHaveText("Scout");
  await expect(page.locator("#lab-level")).toHaveText("1");
  await expect(page.locator("#lab-xp")).toHaveText("0");
  await expect(button(page, "Promote to Veteran Foot Soldier")).toHaveCount(0);
  const promotion = button(page, "Promote to Ranger");
  await expect(promotion).toBeDisabled();
  for (let grant = 0; grant < 4; grant++) await activate(button(page, "Award 100 XP"));
  await expect(promotion).toBeEnabled();
  await activate(promotion);
  await expect(page.locator("#lab-class")).toHaveText("Ranger");
  await expect(page.locator("#lab-level")).toHaveText("5");
  await expect(page.locator("#lab-xp")).toHaveText("400");
  await expect(promotion).toHaveCount(0);
  await expect(page.locator("#lab-log")).toContainText("Ranger");
  await activate(button(page, "New soldier test unit"));
  await expect(page.locator("#lab-class")).toHaveText("Foot Soldier");
  await expect(page.locator("#lab-level")).toHaveText("1");
  await expect(page.locator("#lab-xp")).toHaveText("0");
  await expect(button(page, "Promote to Veteran Foot Soldier")).toBeDisabled();
  await expect(button(page, "Promote to Ranger")).toHaveCount(0);
});
