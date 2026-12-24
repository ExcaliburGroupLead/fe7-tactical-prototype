import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { companyTrialsPlans } from "./companyTrialsPlans";
import type { OriginalPlannedOrder, OriginalTrialPlan } from "../helpers/originalTrialPlanner";
import type { GameState } from "../../src/rules/types";

const SAVE = "got-company-trials:progression:v2";
const OLD = ["got-original:save:v1", "got-pov:save:v1", "got-pov:release:v1", "got-pov:fe7:v1", "got-prologue:release:v1"];
interface DiskCampaign { stageIndex: number; screen: string; battle: { schemaVersion: number; kind: string; battle: GameState }; checkpoint: { battle: GameState } }
const activate = (control: Locator) => test.info().project.use.hasTouch ? control.tap() : control.click();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tile = (page: Page, x: number, y: number) => page.locator(`#pov-board .pov-tile[data-x="${x}"][data-y="${y}"]`);
const unit = (page: Page, id: string) => page.locator(`#pov-board .pov-tile:has([data-unit-id="${id}"])`);
const screen = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-screen", value);
const mode = (page: Page, value: string) => expect(page.locator("body")).toHaveAttribute("data-pov-mode", value);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback", "idle", { timeout: 15000 });
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key), SAVE);
const saved = async (page: Page): Promise<DiskCampaign> => JSON.parse((await raw(page))!);
const oldBytes = (page: Page) => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), OLD);
async function noErrors(page: Page) {
  await expect(page.locator("#pov-error")).toBeEmpty();
  if (await page.locator("#original-error").count()) await expect(page.locator("#original-error")).toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
async function begin(page: Page) {
  await page.goto("/got-game.html"); await screen(page, "home");
  await activate(page.locator("#pov-start-progression")); await screen(page, "briefing");
  await expect(page.locator("body")).toHaveAttribute("data-pov-edition", "company-trials-v2");
  await expect(page.locator("#pov-status")).toHaveText("Saved locally · Company Trials progression.");
  await expect(page.locator("#pov-view")).toContainText("authored neutral campaign balance");
  await activate(button(page, "Start training encounter")); await screen(page, "battle"); await idle(page);
}
async function resume(page: Page, where: string) {
  await page.reload(); await screen(page, "home");
  await activate(page.locator("#pov-continue-progression")); await screen(page, where); await idle(page);
  await expect(page.locator("#pov-status")).toHaveText("Loaded Company Trials progression campaign.");
}
async function dialog(page: Page, choice: "Confirm" | "Cancel") {
  await activate(page.locator("#pov-dialog").getByRole("button", { name: choice, exact: true }));
  await expect(page.locator("#pov-dialog")).not.toBeVisible();
}
async function prepare(page: Page, order: OriginalPlannedOrder) {
  await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/, { timeout: 15000 }); await idle(page);
  await activate(unit(page, order.unitId)); await mode(page, "move");
  await activate(tile(page, order.to.x, order.to.y)); await mode(page, "command");
  if (order.action.type === "attack" || order.action.type === "staff") {
    if (order.action.type === "attack") await activate(page.locator("#original-attack"));
    await activate(page.locator(`#original-panel [data-item-id="${order.action.itemId}"]`));
    await activate(unit(page, order.action.targetId));
    if (order.action.type === "attack") await mode(page, "forecast");
  }
}
async function play(page: Page, plan: OriginalTrialPlan) {
  for (const order of plan.orders) {
    await prepare(page, order);
    if (order.action.type === "attack") await activate(page.locator("#pov-confirm-attack"));
    else if (order.action.type === "wait" || order.action.type === "seize") await activate(button(page, order.action.type === "wait" ? "Wait" : "Seize"));
    await idle(page); await noErrors(page);
  }
  await screen(page, "results"); await expect(page.locator("#pov-original-result")).toHaveText("Victory");
}
async function screenshot(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });
}

test("progression edition carries all three real trials through Continue, reload and carried checkpoint replay", async ({ page }) => {
  test.setTimeout(360000); const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await begin(page); const older = await oldBytes(page);
  let stageStart = (await saved(page)).battle.battle;
  for (const plan of companyTrialsPlans) {
    await play(page, plan); const won = await saved(page), wonRaw = await raw(page);
    expect(won.battle.schemaVersion).toBe(2); expect(won.battle.kind).toBe("shared-progression-runtime");
    expect(won.stageIndex).toBe(plan.stageIndex);
    await expect(page.locator("#company-trials-results")).toContainText("Level");
    await screenshot(page, `progression-trial-${plan.stageIndex + 1}-results`);
    await resume(page, "results"); expect(await raw(page)).toBe(wonRaw);
    if (plan.stageIndex === 1) {
      await activate(button(page, "Replay from checkpoint")); await dialog(page, "Cancel"); expect(await raw(page)).toBe(wonRaw);
      await activate(button(page, "Replay from checkpoint")); await dialog(page, "Confirm"); await screen(page, "battle");
      expect((await saved(page)).battle.battle).toEqual(stageStart);
      await play(page, plan); expect(await raw(page)).toBe(wonRaw);
    }
    if (plan.stageIndex < 2) {
      await activate(page.locator("#pov-next-encounter")); await screen(page, "briefing");
      const next = await saved(page), current = won.battle.battle; stageStart = next.battle.battle;
      expect(stageStart.rngState).toBe(current.rngState);
      expect(stageStart.progression!.operationSequence).toBe(current.progression!.operationSequence);
      for (const actor of Object.values(current.units).filter(actor => actor.faction === "player")) {
        expect(stageStart.progression!.units[actor.id]).toEqual(current.progression!.units[actor.id]);
        expect(stageStart.units[actor.id].stats).toEqual({ ...actor.stats, hp: actor.stats.maxHp });
        expect(stageStart.units[actor.id].inventory).toEqual(actor.inventory);
        for (const item of actor.inventory) expect(stageStart.itemInstances[item]).toEqual(current.itemInstances[item]);
      }
      await resume(page, "briefing"); expect((await saved(page)).battle.battle).toEqual(stageStart);
      await activate(button(page, "Start training encounter")); await screen(page, "battle");
    }
  }
  await expect(page.locator("#pov-campaign-complete")).toBeVisible();
  await expect(page.locator("#pov-campaign-complete")).toHaveText("All three trials complete.");
  expect(Object.values((await saved(page)).battle.battle.progression!.units).some(unit => unit.level > 1)).toBe(true);
  expect(await oldBytes(page)).toEqual(older); expect(errors).toEqual([]); await noErrors(page);
});

test("progression forecast cancel, repeated native confirm, animation skip and navigation never award twice", async ({ page }) => {
  await begin(page); const before = await raw(page);
  const attack: OriginalPlannedOrder = { unitId: "knight", to: { x: 3, y: 3 }, action: { type: "attack", itemId: "knight-armorslayer", targetId: "bandit" } };
  await prepare(page, attack); expect(await raw(page)).toBe(before);
  await activate(button(page, "Cancel attack")); expect(await raw(page)).toBe(before);
  await activate(page.locator("#pov-home")); await activate(page.locator("#pov-continue-progression"));
  expect(await raw(page)).toBe(before); await mode(page, "idle");
  await prepare(page, attack); await activate(page.locator("#pov-save"));
  await resume(page, "battle"); expect(await raw(page)).toBe(before);
  await page.locator("#pov-reduced-motion").uncheck();
  await prepare(page, attack);
  const confirm = page.locator("#pov-confirm-attack"); await confirm.scrollIntoViewIfNeeded();
  const box = (await confirm.boundingBox())!;
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { clickCount: 2 });
  const committed = await raw(page), battle = (await saved(page)).battle.battle;
  expect(battle.progression!.operationSequence).toBe(1);
  expect(battle.progression!.units.knight.experience).toBeGreaterThan(0);
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");
  await activate(page.locator("#pov-combat-skip")); await idle(page); expect(await raw(page)).toBe(committed);
  await expect(page.locator("#original-progression-results")).toContainText("EXP");
  await screenshot(page, "progression-committed-receipt");
  await activate(page.locator("#original-journal"));
  await expect(page.locator("#original-session-log")).toContainText("EXP");
  await activate(page.locator("#original-journal-close"));
  await activate(page.locator("#pov-home")); await resume(page, "battle"); expect(await raw(page)).toBe(committed);
  await noErrors(page);
});

test("unknown progression save stays byte-exact through session-only play and cancelled replacement", async ({ page }) => {
  const invalid = '{"schemaVersion":99,"future":"preserve exact bytes"}';
  await page.goto("/got-game.html");
  await page.evaluate(({ key, raw, old }) => { localStorage.setItem(key, raw); for (const key of old) localStorage.setItem(key, "older edition raw bytes"); }, { key: SAVE, raw: invalid, old: OLD });
  await page.reload(); await activate(button(page, "Recover progression save")); await screen(page, "recovery");
  await activate(button(page, "Retry loading")); expect(await raw(page)).toBe(invalid);
  await activate(button(page, "Continue without saving")); await screen(page, "briefing");
  await expect(page.locator("#pov-status")).toContainText("Playing without saving");
  await activate(button(page, "Start training encounter"));
  await prepare(page, companyTrialsPlans[0].orders[0]); await idle(page);
  await expect(page.locator("#original-progression-results")).toContainText("EXP");
  await activate(page.locator("#pov-save")); expect(await raw(page)).toBe(invalid);
  await activate(page.locator("#pov-home")); await activate(page.locator("#pov-continue-progression")); await screen(page, "battle");
  await expect(page.locator("#original-select-cleric")).toContainText("EXP 11/100");
  await expect(page.locator("#pov-status")).toContainText("Playing without saving");
  await expect(page.locator("#pov-status")).toContainText("Company Trials progression");
  await page.reload(); await activate(button(page, "Recover progression save")); await screen(page, "recovery");
  await activate(button(page, "Replace invalid save")); await dialog(page, "Cancel"); expect(await raw(page)).toBe(invalid);
  await activate(button(page, "Replace invalid save")); await dialog(page, "Confirm"); await screen(page, "briefing");
  expect(await raw(page)).not.toBe(invalid); expect(await oldBytes(page)).toEqual(OLD.map(() => "older edition raw bytes"));
  await expect(page.locator("#pov-status")).toHaveText("Saved locally · Company Trials progression.");
  await screenshot(page, "progression-explicit-recovery"); await noErrors(page);
});

test("progression committed animation reload and edition switching preserve separate saves", async ({ page }) => {
  await begin(page); await page.locator("#pov-reduced-motion").uncheck();
  await prepare(page, { unitId: "knight", to: { x: 3, y: 3 }, action: { type: "attack", itemId: "knight-armorslayer", targetId: "bandit" } });
  await activate(page.locator("#pov-confirm-attack"));
  await expect(page.locator("body")).toHaveAttribute("data-pov-playback", "playing");
  const committed = await raw(page); await resume(page, "battle"); expect(await raw(page)).toBe(committed);
  await activate(page.locator("#pov-home")); await activate(page.locator("#pov-start-campaign"));
  if (await page.locator("#pov-dialog").isVisible()) await dialog(page, "Confirm");
  await screen(page, "prologue"); await activate(page.locator("#pov-prologue")); await screen(page, "briefing");
  await expect(page.locator("body")).toHaveAttribute("data-pov-edition", "fixed-v1");
  await activate(button(page, "Start training encounter")); const fixed = await oldBytes(page);
  expect(await raw(page)).toBe(committed);
  await activate(page.locator("#pov-home")); await activate(page.locator("#pov-continue-progression"));
  await screen(page, "battle"); expect(await raw(page)).toBe(committed); expect(await oldBytes(page)).toEqual(fixed);
  await expect(page.locator("#pov-status")).toHaveText("Loaded Company Trials progression campaign.");
  await noErrors(page);
});
