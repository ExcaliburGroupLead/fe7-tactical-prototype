import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import type { OriginalCampaign } from "../../src/got-pov/originalCampaign";

const SAVE = "got-original:save:v1";
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const tile = (page: Page, x: number, y: number) => page.locator(`#pov-board .pov-tile[data-x="${x}"][data-y="${y}"]`);
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-mode", value);
const saved = async (page: Page): Promise<OriginalCampaign> => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), SAVE);
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 15000 });

async function begin(page: Page) {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  await mode(page, "idle");
}
async function resume(page: Page) {
  await page.reload();
  await activate(page.locator("#pov-continue"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "battle");
  await idle(page);
}
async function noErrors(page: Page, errors: string[]) {
  expect(errors).toEqual([]);
  await expect(page.locator("#original-error")).toBeEmpty();
  await expect(page.locator("#pov-error")).toBeEmpty();
  await expect(page.locator("#pov-save-error")).toBeEmpty();
}

test("original Rescue, reversible Canto, reload and Drop preserve committed support state", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await begin(page);
  await activate(tile(page, 3, 6)); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-rescue"));
  await activate(tile(page, 1, 5));
  await mode(page, "rescue-confirm");
  await activate(page.locator("#original-confirm-rescue"));
  await mode(page, "canto");
  const rescue = await saved(page), rescueRaw = await raw(page);
  expect(rescue.battle.units.lord.carriedBy).toBe("cavalier");
  expect(rescue.battle.units.cavalier.rescuedUnitId).toBe("lord");
  expect(rescue.battle.activation?.canto?.origin).toEqual({ x: 2, y: 5 });
  await expect(page.locator('#pov-board [data-unit-id="lord"]')).toHaveCount(0);

  await activate(tile(page, 3, 5));
  await mode(page, "canto-command");
  await expect(page.locator("#original-attack")).toHaveCount(0);
  await expect(page.locator("#original-inventory")).toHaveCount(0);
  await activate(page.locator("#pov-back"));
  await mode(page, "canto");
  await expect(tile(page, 2, 5)).toHaveAttribute("aria-label", /Alder.*carrying Rowan/);
  expect(await raw(page)).toBe(rescueRaw);
  await activate(page.locator("#pov-save"));
  await resume(page);
  await mode(page, "canto");
  expect(await saved(page)).toEqual(rescue);
  await activate(tile(page, 2, 5));
  await activate(page.locator("#original-wait"));
  await mode(page, "idle");
  await activate(page.locator("#original-end-turn"));
  await activate(page.locator("#original-confirm-end-turn"));
  await expect(page.locator("#pov-phase")).toHaveText("Player Phase · Turn 2", { timeout: 15000 });
  await idle(page);

  await activate(tile(page, 2, 5)); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-drop"));
  await activate(tile(page, 3, 5));
  await activate(page.locator("#original-confirm-drop"));
  await mode(page, "canto");
  const dropped = await saved(page);
  expect(dropped.battle.units.lord.carriedBy).toBeUndefined();
  expect(dropped.battle.units.lord.position).toEqual({ x: 3, y: 5 });
  expect(dropped.battle.units.lord.hasActed).toBe(true);
  await expect(tile(page, 3, 5)).toHaveAttribute("aria-label", /Rowan.*acted/);
  await activate(tile(page, 2, 5)); await activate(page.locator("#original-wait"));
  const done = await saved(page);
  await resume(page);
  expect(await saved(page)).toEqual(done);
  await noErrors(page, errors);
  await page.screenshot({ path: test.info().outputPath("original-rescue-canto-drop.png"), fullPage: true });
});

test("original Trade cancellation is reversible until confirmation, then Back ends the foot action", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await begin(page);
  const original = await raw(page);
  await activate(tile(page, 2, 4)); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-trade"));
  await activate(tile(page, 1, 5));
  await activate(page.locator("#original-trade-slot-3"));
  await activate(page.locator("#original-trade-slot-1"));
  await mode(page, "trade-confirm");
  expect(await raw(page)).toBe(original);
  await activate(page.locator("#pov-back"));
  await mode(page, "trade-other");
  expect(await raw(page)).toBe(original);
  await activate(page.locator("#original-trade-slot-1"));
  await activate(page.locator("#original-confirm-trade"));
  await mode(page, "command");
  const exchanged = await saved(page);
  expect(exchanged.battle.units.lord.inventory).toContain("knight-vulnerary");
  expect(exchanged.battle.units.knight.inventory).not.toContain("knight-vulnerary");
  expect(exchanged.battle.activation?.committed).toBe(true);
  expect(exchanged.battle.rngState).toBe(7);
  await activate(page.locator("#pov-back"));
  await mode(page, "idle");
  const committed = await saved(page);
  expect(committed.battle.units.knight.position).toEqual({ x: 2, y: 5 });
  expect(committed.battle.units.knight.hasActed).toBe(true);
  expect(committed.battle.units.lord.inventory).toContain("knight-vulnerary");
  await resume(page);
  expect(await saved(page)).toEqual(committed);
  await noErrors(page, errors);
});

test("original Items disable full-health care and consume a legal healing item once", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await begin(page);
  const original = await raw(page);
  await activate(tile(page, 3, 6)); await activate(tile(page, 3, 6));
  await activate(page.locator("#original-inventory"));
  await expect(page.locator("#original-item-cavalier-vulnerary")).toBeDisabled();
  for (let count = 0; count < 3; count++) await activate(page.locator("#pov-back"));
  await mode(page, "idle");
  expect(await raw(page)).toBe(original);

  await activate(tile(page, 2, 4)); await activate(tile(page, 2, 4));
  await activate(page.locator("#original-inventory"));
  await activate(page.locator("#original-item-knight-vulnerary"));
  await mode(page, "idle");
  const healed = await saved(page);
  expect(healed.battle.units.knight.stats.hp).toBe(24);
  expect(healed.battle.itemInstances["knight-vulnerary"].uses).toBe(2);
  expect(healed.battle.units.knight.hasActed).toBe(true);
  expect(healed.battle.rngState).toBe(7);
  await resume(page);
  expect(await saved(page)).toEqual(healed);
  await activate(page.locator("#pov-load"));
  expect(await saved(page)).toEqual(healed);
  await noErrors(page, errors);
});
