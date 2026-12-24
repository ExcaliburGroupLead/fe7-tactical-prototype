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

test("the playable iron bow shows only range-two targets and previews no melee counter", async ({ page }) => {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  const saved = await readSave(page), before = await rawSave(page);
  const attacker = {x:2,y:6}, target = {x:4,y:3};
  const command = page.locator("#original-attack");
  const bow = page.locator('#original-panel [data-item-id="archer-iron-bow"]');
  async function aim(x:number,y:number) {
    await activate(tile(page,attacker.x,attacker.y));
    await activate(tile(page,x,y));
    await activate(command);
    await activate(bow);
  }
  await aim(4,4);
  await expect(tile(page,target.x,target.y)).not.toHaveClass(/targetable/);
  await expect(page.locator("#original-target-bandit")).toHaveCount(0);
  await activate(tile(page,target.x,target.y));
  await expect(page.locator("#pov-forecast")).toHaveCount(0);
  expect(await rawSave(page)).toBe(before);
  for (const mode of ["command","move","idle"]) {
    await activate(page.locator("#pov-back"));
    await expect(page.locator("body")).toHaveAttribute("data-pov-mode",mode);
  }
  await expect(tile(page,attacker.x,attacker.y)).toHaveAttribute("aria-label",/Nia/);

  const controller = createOriginalController(saved);
  controller.clickTile(attacker);
  controller.clickTile({x:3,y:4});
  controller.chooseWeapon("archer-iron-bow");
  controller.clickTile(target);
  expect(controller.forecast()).toMatchObject({range:2,defender:{canCounter:false}});
  await aim(3,4);
  await expect(tile(page,target.x,target.y)).toHaveClass(/targetable/);
  await activate(tile(page,target.x,target.y));
  const expected = buildOriginalPrecombatForecast(controller.previewState(), "archer", "bandit");
  await expect(page.locator('#pov-forecast [data-stat="damage"] [data-side="attacker"]')).toHaveText(expected.attacker.damageLabel);
  await expect(page.locator('#pov-forecast [data-stat="damage"] [data-side="defender"]')).toHaveText(expected.defender.damageLabel);
  expect(await rawSave(page)).toBe(before);
  const applied = controller.confirmCombat();
  expect(applied).toMatchObject({kind:"combat"});
  if (applied.kind !== "combat") throw new Error("Missing combat result");
  expect(applied.rounds.every(strike=>strike.actorId==="archer")).toBe(true);
  await activate(page.getByRole("button",{name:"Confirm attack",exact:true}));
  await expect.poll(()=>readSave(page)).toEqual(updateOriginalBattle(saved,controller.state));
});

test("the actual forecast updates damage and hit for different gear without resolving prematurely", async ({ page }) => {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button", { name: "Start training encounter", exact: true }));
  await expect(page.locator("body")).toHaveAttribute("data-pov-combat-model", "original");
  const saved = await readSave(page), before = await rawSave(page);
  const from = {x:2,y:4}, to = {x:3,y:3}, target = {x:4,y:3};
  const aim = async (itemId: string) => {
    await activate(page.locator("#original-attack"));
    await activate(page.locator(`#original-panel [data-item-id="${itemId}"]`));
    await activate(tile(page,target.x,target.y));
  };
  const summary = async (damage:string, hit:string, crit:string) => {
    for (const [stat,value] of [["damage",damage],["hit",hit],["crit",crit]]) {
      await expect(page.locator(`#pov-forecast [data-stat="${stat}"] [data-side="attacker"]`)).toHaveText(value);
    }
  };

  await activate(tile(page,from.x,from.y));
  await activate(tile(page,to.x,to.y));
  await aim("knight-iron-sword");
  await summary("11","100%","4%");
  await activate(page.getByRole("button", { name: "Cancel attack", exact: true }));
  await activate(page.locator("#pov-back"));
  await aim("knight-steel-sword");
  await summary("14","88%","4%");
  expect(await rawSave(page)).toBe(before);

  const engine = createOriginalController(saved);
  engine.clickTile(from);
  engine.clickTile(to);
  engine.chooseWeapon("knight-steel-sword");
  engine.clickTile(target);
  expect(engine.forecast()?.attacker).toMatchObject({damage:14,hit:88,crit:4,attackSpeed:10});
  engine.confirmCombat();
  await activate(page.getByRole("button", { name: "Confirm attack", exact: true }));
  await expect.poll(()=>readSave(page)).toEqual(updateOriginalBattle(saved,engine.state));
});
