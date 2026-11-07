import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";

const SAVE = "got-pov:release:v1";
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
async function viewportOnly(page: Page) {
  await expect.poll(() => page.evaluate(() => ({
    width: document.documentElement.scrollWidth <= innerWidth,
    height: document.documentElement.scrollHeight <= innerHeight + 1,
    top: scrollY
  }))).toEqual({ width: true, height: true, top: 0 });
}
async function begin(page: Page) {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
  await viewportOnly(page);
}

test("tactical grid, reversible walking, action menu and Journal stay in the playfield", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await begin(page);
  const original = await rawSave(page);
  await expect(page.locator("#pov-board")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#pov-turn-banner")).toHaveText("Player Turn · 1");
  await activate(tile(page, 1, 4));
  await expect(tile(page, 4, 4)).toHaveClass(/reachable/);
  await expect(page.locator(".attack-area").first()).toBeVisible();
  expect(await tile(page, 4, 4).evaluate(node => getComputedStyle(node).backgroundColor)).toBe("rgb(40, 105, 174)");
  // Enable ordinary motion through the real preference control, not a fixture.
  const motion = page.locator("#pov-reduced-motion");
  if (await motion.isChecked()) await activate(motion);
  const walking = page.evaluate(() => new Promise<boolean>(resolve => {
    const started = performance.now();
    let previous: { x: number; y: number } | undefined;
    function sample() {
      const token = document.querySelector<HTMLElement>('#pov-board [data-unit-id="guard"][data-walking]');
      if (token) {
        const rect = token.getBoundingClientRect();
        if (previous && Math.hypot(rect.x - previous.x, rect.y - previous.y) > 1) { resolve(true); return; }
        previous = { x: rect.x, y: rect.y };
      }
      if (performance.now() - started > 2500) { resolve(false); return; }
      requestAnimationFrame(sample);
    }
    sample();
  }));
  await activate(tile(page, 4, 4));
  expect(await walking, "actual unit pixels move between animation frames").toBe(true);
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "command");
  await expect(tile(page, 4, 4)).toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(page.locator("#pov-panel")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Wait", exact: true })).toBeInViewport({ ratio: 1 });
  expect(await rawSave(page)).toBe(original);
  // Back reverses the visual move and does not spend an activation.
  await activate(page.locator("#pov-back"));
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(tile(page, 4, 4)).not.toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(page.locator("[data-walking]")).toHaveCount(0, { timeout: 1500 });
  expect(await rawSave(page)).toBe(original);
  await activate(tile(page, 2, 4));
  await activate(page.getByRole("button", { name: "Wait", exact: true }));
  await expect(tile(page, 2, 4)).toHaveAttribute("aria-label", /Shieldbearer.*acted/);
  const committed = await rawSave(page);
  expect(committed).not.toBe(original);
  await activate(page.locator("#pov-journal"));
  await expect(page.locator("#pov-journal-dialog")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("#pov-log")).toContainText("Shieldbearer moved to C5.");
  await expect(page.locator("#pov-log")).toContainText("Shieldbearer waits.");
  await activate(page.locator("#pov-journal-close"));
  expect(await rawSave(page)).toBe(committed);
  await viewportOnly(page);
  expect(errors).toEqual([]);
});

test("End Turn cancels safely, then shows enemy and next player turns without double committing", async ({ page }) => {
  await begin(page);
  const original = await rawSave(page);
  await expect(page.locator("#pov-end-phase")).toHaveText("End Turn");
  await activate(page.locator("#pov-end-phase"));
  await expect(page.locator("#pov-dialog")).toBeInViewport({ ratio: 1 });
  await activate(page.locator("#pov-dialog-cancel"));
  expect(await rawSave(page)).toBe(original);
  await activate(page.locator("#pov-end-phase"));
  await activate(page.locator("#pov-dialog-confirm"));
  await expect(page.locator("#pov-phase")).toHaveText(/^Enemy Phase/);
  await expect(page.locator("#pov-turn-banner")).toHaveText("Enemy Turn · 1");
  await expect(page.locator("#pov-phase")).toHaveText("Player Phase · Turn 2/20", { timeout: 15000 });
  await expect(page.locator("#pov-turn-banner")).toHaveText("Player Turn · 2");
  await expect(page.locator("#pov-end-phase")).toBeEnabled();
  await viewportOnly(page);
});

test("prologue and story frames stay bounded by the host viewport", async ({ page }) => {
  await page.goto("/got-game.html");
  await activate(page.getByRole("button", { name: "The Others Return · tutorial", exact: true }));
  await expect(page.locator("#pov-prologue-frame")).toBeInViewport({ ratio: 1 });
  await viewportOnly(page);
  await activate(page.locator("#pov-home"));
  await activate(page.getByRole("button", { name: "Wolves of Winterfell", exact: true }));
  await expect(page.locator("#pov-story-frame")).toBeInViewport({ ratio: 1 });
  await viewportOnly(page);
  // Resize the real host; child content is never allowed to stretch its page.
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator("#pov-story-frame")).toBeInViewport({ ratio: 1 });
  await viewportOnly(page);
});
