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
  // New own-phase Take retains exactly the bounded first exchange.
  await expect(page.locator("#original-trade")).toBeEnabled();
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


for (const partner of ["lord", "knight"] as const) test(`first Trade after Take with ${partner} uses actual controls and persists consumption`, async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await activate(tile(page, 2, 4)); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-rescue")); await activate(page.locator("#original-rescue-lord"));
  await activate(page.locator("#original-confirm-rescue"));
  await activate(tile(page, 3, 6)); await activate(tile(page, 3, 5));
  await activate(page.locator("#original-take")); await activate(tile(page, 2, 5));
  await activate(page.locator("#original-confirm-take")); await mode(page, "command");
  const taken = await readSave(page), rawTaken = await rawSave(page);
  expect(taken.battle.activation?.postTakeTrade).toBe(true);
  await page.reload(); await activate(page.locator("#pov-continue")); await mode(page, "command");
  expect(await rawSave(page)).toBe(rawTaken);
  await activate(page.locator("#original-trade"));
  await expect(page.locator("#original-trade-lord")).toBeEnabled();
  await expect(page.locator("#original-trade-knight")).toBeEnabled();
  // The passenger is not on the map. Its carrier tile is the real input target.
  if (partner === "lord") await activate(tile(page, 3, 5));
  else await activate(page.locator("#original-trade-knight"));
  await mode(page, "trade-own");
  await expect(page.locator("#original-trade-slot-0")).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: test.info().outputPath(`take-trade-${partner}-inventory.png`) });
  await activate(page.locator("#original-trade-slot-0"));
  await mode(page, "trade-other"); await activate(page.locator("#original-trade-slot-0"));
  await mode(page, "trade-confirm"); expect(await rawSave(page)).toBe(rawTaken);
  for (const next of ["trade-other", "trade-own", "trade-target", "command"]) {
    await activate(page.locator("#pov-back")); await mode(page, next);
    expect(await rawSave(page)).toBe(rawTaken);
  }
  await expect(page.locator("#original-trade")).toBeEnabled();
  await activate(page.locator("#original-trade")); await activate(page.locator(`#original-trade-${partner}`));
  await activate(page.locator("#original-trade-slot-0")); await activate(page.locator("#original-trade-slot-0"));
  const direct = createOriginalController(taken);
  direct.beginSupport("trade"); direct.clickTile(taken.battle.units[partner].position);
  direct.chooseTradeSlot(0); direct.chooseTradeSlot(0); direct.confirmSupport();
  await activate(page.locator("#original-confirm-trade")); await mode(page, "command");
  const exchanged = updateOriginalBattle(taken, direct.state);
  await expect.poll(() => readSave(page)).toEqual(exchanged);
  expect(exchanged.battle.activation?.postTakeTrade).toBe(false);
  await page.screenshot({ path: test.info().outputPath(`take-trade-${partner}-committed.png`) });
  expect(exchanged.battle.units.cavalier.inventory[0]).toBe(taken.battle.units[partner].inventory[0]);
  expect(exchanged.battle.rngState).toBe(taken.battle.rngState);
  expect(exchanged.battle.itemInstances).toEqual(taken.battle.itemInstances);
  await expect(page.locator("#original-trade")).toBeDisabled();
  await page.reload(); await activate(page.locator("#pov-continue")); await mode(page, "command");
  expect(await readSave(page)).toEqual(exchanged); await expect(page.locator("#original-trade")).toBeDisabled();
  direct.cancel(); await activate(page.locator("#pov-back")); await mode(page, "canto");
  const anchor = updateOriginalBattle(exchanged, direct.state);
  await expect.poll(() => readSave(page)).toEqual(anchor);
  expect(anchor.battle.activation?.postTakeTrade).toBeUndefined();
  await activate(tile(page, 4, 5)); await activate(page.locator("#original-wait"));
  direct.clickTile({ x: 4, y: 5 }); direct.execute({ type: "wait", unitId: "cavalier" });
  await mode(page, "idle"); await expect.poll(() => readSave(page)).toEqual(updateOriginalBattle(anchor, direct.state));
  expect(errors).toEqual([]); await expect(page.locator("#original-error")).toBeEmpty();
});
