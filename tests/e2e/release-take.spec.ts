import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { createOriginalController, updateOriginalBattle, type OriginalCampaign } from "../../src/got-pov/originalCampaign";

const SAVE = "got-original:save:v1";
const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const tile = (page: Page, x: number, y: number) => page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const rawSave = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const readSave = async (page: Page): Promise<OriginalCampaign> => JSON.parse((await rawSave(page))!);
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-mode", value);

/** Actual input starts from the authored trial. No fixture is inserted into
 * browser state. The independent controller is only the expected-state oracle. */
test("Take confirmation, layered cancel, reload and Canto preserve the canonical transfer", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  const initial = await readSave(page);
  const direct = createOriginalController(initial);
  direct.clickTile({ x: 2, y: 4 }); direct.clickTile({ x: 2, y: 5 });
  direct.beginSupport("rescue"); direct.clickTile({ x: 1, y: 5 }); direct.confirmSupport();

  await activate(tile(page, 2, 4)); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-rescue")); await activate(page.locator("#original-rescue-lord"));
  await activate(page.locator("#original-confirm-rescue"));
  const rescued = updateOriginalBattle(initial, direct.state);
  await expect.poll(() => readSave(page)).toEqual(rescued);
  const beforeTake = await rawSave(page);

  await activate(tile(page, 3, 6)); await activate(tile(page, 3, 5));
  await activate(page.locator("#original-take")); await mode(page, "take-target");
  await expect(tile(page, 2, 5)).toHaveClass(/targetable/);
  await activate(page.locator("#original-take-knight")); await mode(page, "take-confirm");
  await expect(page.locator("#original-panel")).toContainText("Take Rowan from Mara?");
  await expect(page.locator("#original-confirm-take")).toBeInViewport({ ratio: 1 });
  expect(await rawSave(page)).toBe(beforeTake);
  await activate(page.locator("#pov-back")); await mode(page, "take-target");
  await page.keyboard.press("Escape"); await mode(page, "command");
  expect(await rawSave(page)).toBe(beforeTake);
  await activate(page.locator("#pov-back")); await mode(page, "move");
  expect(await rawSave(page)).toBe(beforeTake);

  await activate(tile(page, 3, 5));
  await activate(page.locator("#original-take")); await activate(tile(page, 2, 5));
  await mode(page, "take-confirm");
  direct.clickTile({ x: 3, y: 6 }); direct.clickTile({ x: 3, y: 5 });
  direct.beginSupport("take"); direct.clickTile({ x: 2, y: 5 }); direct.confirmSupport();
  await activate(page.locator("#original-confirm-take")); await mode(page, "command");
  const taken = updateOriginalBattle(initial, direct.state);
  await expect.poll(() => readSave(page)).toEqual(taken);
  expect(taken.battle.units.lord.carriedBy).toBe("cavalier");
  expect(taken.battle.units.knight.rescuedUnitId).toBeUndefined();
  expect(taken.battle.rngState).toBe(rescued.battle.rngState);
  expect(taken.battle.itemInstances).toEqual(rescued.battle.itemInstances);
  // Known guarded gap, not a claim of original Trade-after-Take parity.
  await expect(page.locator("#original-trade")).toBeDisabled();
  await page.screenshot({ path: test.info().outputPath("canonical-take-committed.png") });
  await page.reload(); await activate(page.locator("#pov-continue")); await mode(page, "command");
  expect(await readSave(page)).toEqual(taken);

  direct.cancel(); await activate(page.locator("#pov-back")); await mode(page, "canto");
  const anchor = updateOriginalBattle(initial, direct.state);
  await expect.poll(() => readSave(page)).toEqual(anchor);
  direct.clickTile({ x: 4, y: 5 });
  await activate(tile(page, 4, 5)); await mode(page, "canto-command");
  expect(await readSave(page)).toEqual(anchor);
  await page.reload(); await activate(page.locator("#pov-continue")); await mode(page, "canto");
  expect(await readSave(page)).toEqual(anchor);
  await activate(tile(page, 4, 5)); await activate(page.locator("#original-wait"));
  direct.execute({ type: "wait", unitId: "cavalier" });
  await expect.poll(() => readSave(page)).toEqual(updateOriginalBattle(initial, direct.state));
  expect(errors).toEqual([]);
  await expect(page.locator("#original-error")).toBeEmpty();
});
