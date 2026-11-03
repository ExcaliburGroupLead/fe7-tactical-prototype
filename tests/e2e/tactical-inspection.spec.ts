import { expect, type Locator, type Page } from "@playwright/test";
import { test as base } from "./localChrome";

const SAVE_KEY = "got-pov:save:v1";
const test = base.extend<{ game: Page }>({
  game: async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    // This is the normal standalone-prologue handoff route, not a debug fixture.
    await page.goto("/got-pov.html?encounter=1");
    await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
    await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
    await mode(page, "idle");
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await use(page);
    expect(errors).toEqual([]);
    await expect(page.locator("#pov-error")).toBeEmpty();
    await expect(page.locator("#pov-save-error")).toBeEmpty();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-mode", value);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
const boardLabels = (page: Page) => page.locator(".pov-tile").evaluateAll(tiles => tiles.map(tile => tile.getAttribute("aria-label")));

test("enemy inspection and threat toggles are read-only and transient across reload", async ({ game: page }) => {
  const saved = await rawSave(page);
  expect(saved).not.toBeNull();
  const labels = await boardLabels(page);
  await activate(tile(page, 5, 4));
  await mode(page, "idle");
  const inspection = page.locator("#pov-inspection");
  await expect(inspection).toHaveAttribute("data-unit-id", "foe-scout");
  await expect(inspection).toContainText("Training Raider");
  await expect(inspection).toContainText("14/14 HP");
  await expect(inspection).toContainText("Power 10 · Guard 3 · Move 3 · Range 1");
  await expect(page.locator("#pov-threat-toggle")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".pov-tile.threatened")).toHaveCount(0);

  await activate(page.locator("#pov-threat-toggle"));
  await expect(page.locator("#pov-threat-toggle")).toHaveAttribute("aria-pressed", "true");
  await expect(tile(page, 2, 4)).toHaveClass(/threatened/);
  await expect(tile(page, 6, 2)).toHaveClass(/threatened/);
  await expect(tile(page, 0, 6)).not.toHaveClass(/threatened/);
  await expect(inspection).toHaveAttribute("data-unit-id", "foe-scout");
  await expect(page.getByText(/Threat shows possible enemy movement \+ attack reach/)).toBeVisible();
  expect(await rawSave(page)).toBe(saved);
  expect(await boardLabels(page)).toEqual(labels);

  await activate(tile(page, 6, 1));
  await expect(inspection).toHaveAttribute("data-unit-id", "foe-leader");
  await expect(inspection).toContainText("This captain holds position");
  await activate(button(page, "Close inspection"));
  await expect(inspection).toHaveCount(0);
  await expect(page.locator("#pov-threat-toggle")).toHaveAttribute("aria-pressed", "true");
  await activate(page.locator("#pov-threat-toggle"));
  await expect(page.locator(".pov-tile.threatened")).toHaveCount(0);
  await activate(page.locator("#pov-threat-toggle"));
  await activate(tile(page, 5, 4));
  await page.reload();
  await mode(page, "idle");
  await expect(inspection).toHaveCount(0);
  await expect(page.locator("#pov-threat-toggle")).toHaveAttribute("aria-pressed", "false");
  expect(await rawSave(page)).toBe(saved);
  expect(await boardLabels(page)).toEqual(labels);
});

test("bow range reflects a preview destination and Back cancels forecasts and movement", async ({ game: page }) => {
  const saved = await rawSave(page);
  const labels = await boardLabels(page);
  await activate(tile(page, 0, 5));
  await mode(page, "move");
  await expect(tile(page, 3, 5)).toHaveClass(/reachable/);
  await expect(page.locator(".pov-tile.weapon-range")).toHaveCount(0);
  await activate(tile(page, 3, 5));
  await mode(page, "command");
  await expect(tile(page, 3, 5)).toHaveAttribute("aria-label", /Bowhand/);
  await expect(tile(page, 3, 5)).not.toHaveClass(/weapon-range/);
  await expect(tile(page, 3, 4)).not.toHaveClass(/weapon-range/); // Adjacency is the bow's dead zone.
  await expect(tile(page, 5, 5)).toHaveClass(/weapon-range/);
  await expect(tile(page, 5, 4)).toHaveClass(/weapon-range/);
  await expect(tile(page, 7, 5)).not.toHaveClass(/weapon-range/);
  await activate(button(page, "Attack"));
  await mode(page, "attack-target");
  await activate(tile(page, 5, 4));
  await mode(page, "attack-confirm");
  await expect(page.locator("#pov-forecast-damage")).toHaveText("7");
  await activate(button(page, "Back"));
  await mode(page, "attack-target");
  await expect(page.locator("#pov-forecast")).toHaveCount(0);
  await activate(button(page, "Back"));
  await mode(page, "command");
  await activate(button(page, "Back"));
  await mode(page, "move");
  await expect(tile(page, 0, 5)).toHaveAttribute("aria-label", /Bowhand/);
  await expect(page.locator(".pov-tile.weapon-range")).toHaveCount(0);
  await activate(button(page, "Back"));
  await mode(page, "idle");
  expect(await rawSave(page)).toBe(saved);
  expect(await boardLabels(page)).toEqual(labels);
});

test("a spent ally and enemy remain inspectable without spending another activation", async ({ game: page }) => {
  await activate(tile(page, 1, 4));
  await activate(tile(page, 1, 4));
  await activate(button(page, "Wait"));
  await mode(page, "idle");
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer, 20\/24 HP, acted/);
  await expect(button(page, "Select Shieldbearer")).toBeDisabled();
  const committed = await rawSave(page);
  const labels = await boardLabels(page);

  await activate(tile(page, 1, 4));
  await mode(page, "idle");
  await expect(page.locator("#pov-inspection")).toHaveAttribute("data-unit-id", "guard");
  await expect(page.locator("#pov-inspection")).toContainText("Ally");
  await expect(page.locator("#pov-inspection")).toContainText("Shieldbearer");
  await expect(page.locator(".pov-tile.reachable")).toHaveCount(0);
  await activate(page.locator("#pov-threat-toggle"));
  await activate(tile(page, 5, 4));
  await expect(page.locator("#pov-inspection")).toHaveAttribute("data-unit-id", "foe-scout");
  await activate(button(page, "Close inspection"));
  await expect(page.locator("#pov-inspection")).toHaveCount(0);
  await expect(page.locator("#pov-phase")).toHaveText("Player Phase · Turn 1/20");
  expect(await rawSave(page)).toBe(committed);
  expect(await boardLabels(page)).toEqual(labels);

  // A ready unit can still be selected normally after inspection, then canceled.
  await activate(tile(page, 0, 5));
  await mode(page, "move");
  await activate(button(page, "Back"));
  await mode(page, "idle");
  expect(await rawSave(page)).toBe(committed);
});

test("company selection brings the mobile map and command menu into reach", async ({ game: page }) => {
  const saved = await rawSave(page);
  const board = page.locator("#pov-board");
  const companySelection = button(page, "Select Shieldbearer");
  const boardBounds = await board.boundingBox();
  const companyBounds = await companySelection.boundingBox();
  expect(boardBounds).not.toBeNull();
  expect(companyBounds).not.toBeNull();
  expect(companyBounds!.y).toBeGreaterThan(boardBounds!.y + boardBounds!.height);

  // Locator tap/click reaches the real Company control below the map. These
  // viewport assertions observe app scrolling; they never scroll the test page.
  await activate(companySelection);
  await mode(page, "move");
  if (test.info().project.use.hasTouch) await expect(board).toBeInViewport({ ratio: 0.95 });
  await expect(tile(page, 4, 4)).toHaveClass(/reachable/);
  await activate(tile(page, 4, 4));
  await mode(page, "command");
  if (test.info().project.use.hasTouch) {
    await expect(page.locator("#pov-panel")).toBeInViewport({ ratio: 0.95 });
    await expect(button(page, "Wait")).toBeInViewport({ ratio: 1 });
    await expect(button(page, "Back")).toBeInViewport({ ratio: 1 });
  }
  await activate(button(page, "Back"));
  await mode(page, "move");
  if (test.info().project.use.hasTouch) await expect(board).toBeInViewport({ ratio: 0.95 });
  await expect(tile(page, 1, 4)).toHaveAttribute("aria-label", /Shieldbearer/);
  await expect(tile(page, 4, 4)).not.toHaveAttribute("aria-label", /Shieldbearer/);
  await activate(button(page, "Back"));
  await mode(page, "idle");
  if (test.info().project.use.hasTouch) await expect(board).toBeInViewport({ ratio: 0.95 });
  expect(await rawSave(page)).toBe(saved);
});
