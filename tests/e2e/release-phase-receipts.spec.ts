import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "./localChrome";
import { ORIGINAL_SAVE_KEY, type OriginalCampaign } from "../../src/got-pov/originalCampaign";
import { originalPhaseRoute } from "../helpers/phaseReceiptRoute";

// These definitions run unchanged on source and the extracted release package.
// Native input only; no state, RNG, receipt, controller or DOM-click injection.
const activate = (node: Locator) => test.info().project.use.hasTouch ? node.tap() : node.click();
const tile = (page: Page,x:number,y:number) => page.locator(`#pov-board .pov-tile[data-x="${x}"][data-y="${y}"]`);
const unitTile = (page: Page,id:string) => page.locator(`#pov-board .pov-tile:has([data-unit-id="${id}"])`);
const raw = (page: Page) => page.evaluate(key => localStorage.getItem(key),ORIGINAL_SAVE_KEY);
const saved = async (page: Page): Promise<OriginalCampaign> => JSON.parse((await raw(page))!);
const idle = (page: Page) => expect(page.locator("body")).toHaveAttribute("data-pov-playback","idle",{timeout:15000});
async function begin(page: Page) {
  await page.goto("/got-game.html?encounter=1");
  await activate(page.getByRole("button",{name:"Start training encounter",exact:true}));
  await expect(page.locator("body")).toHaveAttribute("data-pov-mode","idle");
  if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
}
async function inspectPhases(page: Page,route: ReturnType<typeof originalPhaseRoute>) {
  await expect.poll(() => saved(page),{timeout:20000}).toEqual(route.returned); await idle(page);
  const before = await raw(page);
  await expect(page.locator("#original-phase-summary")).toHaveText(route.phaseDisplays.at(-1)!.summary);
  await expect(page.locator("#original-phase-summary")).toBeInViewport({ratio:1});
  await activate(page.locator("#original-journal"));
  const rows = page.locator("#original-phase-log > li"); await expect(rows).toHaveCount(route.phaseDisplays.length);
  for (const [index,display] of [...route.phaseDisplays].reverse().entries()) {
    await expect(rows.nth(index).locator("summary")).toHaveText(display.summary);
    await expect(rows.nth(index).locator("p")).toHaveText(display.details);
  }
  // Both the engine log and the return-only phase view have one entry per commit.
  for (const receipt of route.phaseReceipts) expect((await saved(page)).battle.log.filter(line => line === receipt.logEntries[0])).toHaveLength(1);
  await activate(page.locator("#original-journal-close"));
  await activate(page.locator("#pov-save")); expect(await raw(page)).toBe(before);
  await activate(page.locator("#original-journal")); await expect(rows).toHaveCount(route.phaseDisplays.length);
  if (route.steps.length) {
    const healed = rows.filter({has:page.locator("p",{hasText:/Garron: Fort \+5 HP/})});
    await expect(healed).toHaveCount(1); await activate(healed.locator("summary"));
    const healing = healed.locator("p",{hasText:/Garron: Fort \+5 HP/});
    await healing.scrollIntoViewIfNeeded(); await expect(healing).toBeVisible();
  }
  await page.screenshot({path:test.info().outputPath("committed-phase-journal.png"),fullPage:true});
  await activate(page.locator("#original-journal-close")); expect(await raw(page)).toBe(before);
  await page.reload(); await activate(page.locator("#pov-continue")); await idle(page);
  expect(await raw(page)).toBe(before); await expect(page.locator("#original-phase-summary")).toBeHidden();
  await activate(page.locator("#original-journal")); await expect(page.locator("#original-phase-log")).toHaveCount(0);
  await expect(page.locator("#pov-log")).toContainText(`Turn ${route.returned.battle.turn}: player phase.`);
  await activate(page.locator("#original-journal-close")); expect(await raw(page)).toBe(before);
}

test("phase receipts: native End Turn cancellation, explicit commit, AI refresh, repeated Journal and reload",async ({page}) => {
  const errors:string[] = []; page.on("pageerror",error => errors.push(error.message));
  const route = originalPhaseRoute("end"); await begin(page); const before = await raw(page);
  await activate(page.locator("#original-end-turn")); await activate(page.locator("#original-cancel-end-turn"));
  expect(await raw(page)).toBe(before); await expect(page.locator("#original-phase-summary")).toBeHidden();
  await activate(page.locator("#original-journal")); await expect(page.locator("#original-phase-log")).toHaveCount(0);
  await activate(page.locator("#original-journal-close"));
  await activate(page.locator("#original-end-turn")); await activate(page.locator("#original-confirm-end-turn"));
  await inspectPhases(page,route); expect(errors).toEqual([]);
  await expect(page.locator("#original-error")).toBeEmpty(); await expect(page.locator("#pov-save-error")).toBeEmpty();
});

test("phase receipts: native last-action advancement and actual wounded-fort healing from the existing legal route",async ({page}) => {
  const errors:string[] = []; page.on("pageerror",error => errors.push(error.message));
  const route = originalPhaseRoute("healing"); await begin(page);
  const checkpoints = [];
  const checkpoint = (campaign: OriginalCampaign) => ({phase:campaign.battle.phase,turn:campaign.battle.turn,boss:campaign.battle.units.boss,rngState:campaign.battle.rngState,log:campaign.battle.log});
  for (const {order,from,after} of route.steps) {
    await expect(page.locator("#pov-phase")).toHaveText(/^Player Phase/); await idle(page);
    const beforeInput = await saved(page);
    await activate(tile(page,from.x,from.y)); await activate(tile(page,order.to.x,order.to.y));
    if (order.action.type === "attack" || order.action.type === "staff") {
      if (order.action.type === "attack") await activate(page.locator("#original-attack"));
      await activate(page.locator(`#original-panel [data-item-id="${order.action.itemId}"]`));
      await activate(unitTile(page,order.action.targetId));
      if (order.action.type === "attack") await activate(page.locator("#pov-confirm-attack"));
    } else await activate(page.locator(`#original-${order.action.type}`));
    await expect.poll(() => saved(page),{timeout:20000}).toEqual(after); await idle(page);
    checkpoints.push({order,beforeInput:checkpoint(beforeInput),afterSettled:checkpoint(await saved(page))});
  }
  // The existing route wounds Garron on his authored Fort. The automatic enemy
  // transition really heals 5 HP; no test fixture moves or injures a unit.
  expect(route.phaseReceipts.some(receipt => receipt.effects.some(effect => effect.kind === "terrain-heal" && effect.unitId === "boss" && effect.effectiveHealing === 5))).toBe(true);
  await inspectPhases(page,route); expect(errors).toEqual([]);
  await test.info().attach("native-phase-save-checkpoints",{body:JSON.stringify({checkpoints,expectedPhaseFacts:route.phaseDisplays},null,2),contentType:"application/json"});
  await expect(page.locator("#original-error")).toBeEmpty(); await expect(page.locator("#pov-save-error")).toBeEmpty();
});
