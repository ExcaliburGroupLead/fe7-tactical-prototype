import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { buildOriginalPrecombatForecast } from "../../src/got-pov/combatForecast";
import { createOriginalController, updateOriginalBattle, type OriginalCampaign } from "../../src/got-pov/originalCampaign";

const SAVE = "got-original:save:v1";
const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const readSave = async (page: Page): Promise<OriginalCampaign> => JSON.parse((await rawSave(page))!);
async function openForecast(page: Page) {
  await activate(tile(page, 2, 4));
  await activate(tile(page, 3, 3));
  await activate(page.locator("#original-attack"));
  await activate(page.locator('#original-panel [data-item-id="knight-armorslayer"]'));
  await activate(tile(page, 4, 3));
  await expect(page.locator("#pov-panel")).toHaveAttribute("data-mode", "attack-confirm");
}
async function bounds(page: Page) {
  for (const id of ["pov-panel", "pov-forecast", "pov-back", "pov-confirm-attack"]) await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
  for (const stat of ["hp", "damage", "hit", "crit"]) for (const side of ["attacker", "defender"])
    await expect(page.locator(`#pov-forecast [data-stat="${stat}"] [data-side="${side}"]`), `${side} ${stat} is readable without scrolling`).toBeInViewport({ratio: 1});
  expect(await page.locator("#pov-forecast").evaluate(node => node.scrollTop), "Essential stats never require scrolling").toBe(0);
  expect(await page.evaluate(() => ({ x: scrollX, y: scrollY, wide: document.documentElement.scrollWidth > innerWidth, tall: document.documentElement.scrollHeight > innerHeight + 1 })))
    .toEqual({ x: 0, y: 0, wide: false, tall: false });
}

test("original precombat stats match committed combat, cancel never rolls, and choices remain on screen", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  const saved = await readSave(page), before = await rawSave(page);
  const controller = createOriginalController(saved);
  controller.clickTile({ x: 2, y: 4 }); controller.clickTile({ x: 3, y: 3 });
  controller.chooseWeapon("knight-armorslayer"); controller.clickTile({ x: 4, y: 3 });
  const predicted = buildOriginalPrecombatForecast(controller.previewState(), "knight", "bandit");
  await openForecast(page);
  const panel = page.locator("#pov-forecast");
  await expect(panel).toHaveAttribute("data-model", "fe7");
  await expect(panel).toContainText("Armorslayer"); await expect(panel).toContainText("Iron Axe");
  for (const side of ["attacker", "defender"] as const) {
    for (const [stat, expected] of [["damage", predicted[side].damageLabel], ["hit", `${predicted[side].hit}%`], ["crit", `${predicted[side].crit}%`]] as const) {
      await expect(panel.locator(`[data-stat="${stat}"] [data-side="${side}"]`)).toHaveText(expected);
    }
  }
  await expect(panel).not.toContainText("Final HP:");
  await bounds(page);
  await page.screenshot({ path: test.info().outputPath("restored-precombat-forecast.png") });
  expect(await rawSave(page)).toBe(before);
  await activate(page.getByRole("button", { name: "Cancel attack", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "target");
  expect(await rawSave(page)).toBe(before);
  await activate(tile(page, 4, 3));
  await page.keyboard.press("Escape");
  expect(await rawSave(page)).toBe(before);
  await activate(tile(page, 4, 3));
  await expect(panel.locator('[data-stat="hit"] [data-side="defender"]')).toHaveText(`${predicted.defender.hit}%`);
  controller.confirmCombat();
  const expected = updateOriginalBattle(saved, controller.state);
  await activate(page.getByRole("button", { name: "Confirm attack", exact: true }));
  await expect.poll(() => readSave(page)).toEqual(expected);
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 15000 });
  await expect(page.locator("#pov-confirm-attack")).toHaveCount(0);
  await page.reload();
  await activate(page.locator("#pov-continue"));
  expect(await readSave(page)).toEqual(expected);
  expect(errors).toEqual([]);
});

test("short landscape forecast keeps both choices visible while details scroll inside", async ({ page }) => {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await openForecast(page);
  const before = await rawSave(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await bounds(page);
  await page.screenshot({ path: test.info().outputPath("landscape-precombat-forecast.png") });
  await activate(page.locator("#pov-forecast-details summary"));
  await page.locator("#pov-forecast-secondary").press("End");
  await expect.poll(() => page.locator("#pov-forecast-secondary").evaluate(node => node.scrollTop)).toBeGreaterThan(0);
  await bounds(page);
  await page.screenshot({path: test.info().outputPath("landscape-forecast-secondary-details.png")});
  await activate(page.locator("#pov-back"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode", "target");
  expect(await rawSave(page)).toBe(before);
});
