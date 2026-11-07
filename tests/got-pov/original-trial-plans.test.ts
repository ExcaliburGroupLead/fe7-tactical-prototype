import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { createOriginalCampaign, createOriginalController, loadOriginalCampaign, nextOriginalEncounter, retryOriginalEncounter, saveOriginalCampaign, startOriginalEncounter, updateOriginalBattle, ORIGINAL_SAVE_KEY, type OriginalCampaign } from "../../src/got-pov/originalCampaign";
import { originalReleasePlans } from "../e2e/originalReleasePlans";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { deriveOriginalTrial, executeOriginalOrder, type OriginalTrialPlan } from "../helpers/originalTrialPlanner";

test("the legal-input planner can complete the unmodified original playable scenario", () => {
  const original = createPlayableScenario(), before = structuredClone(original);
  const run = deriveOriginalTrial(original);
  expect(original).toEqual(before);
  expect(run.outcome, JSON.stringify({ outcome: run.outcome, orders: run.orders, units: Object.values(run.state.units).map(unit => ({ id: unit.id, hp: unit.stats.hp, position: unit.position })), log: run.state.log }, null, 2)).toEqual({ victory: "defeat-boss" });
  expect(run.orders.some(order => order.action.type === "staff")).toBe(true);
  expect(run.orders.some(order => order.action.type === "attack")).toBe(true);
});


test("all three canonical trials complete with the original controller, supported objective and carried RNG", () => {
  let campaign = createOriginalCampaign();
  const trials = [];
  for (let stageIndex = 0; stageIndex < 3; stageIndex++) {
    const start = structuredClone(campaign);
    const run = deriveOriginalTrial(campaign.battle);
    expect(run.outcome, JSON.stringify({ outcome: run.outcome, orders: run.orders, units: Object.values(run.state.units).map(unit => ({ id: unit.id, hp: unit.stats.hp, position: unit.position })), log: run.state.log }, null, 2)).toEqual({ victory: "defeat-boss" });
    expect(Object.values(run.state.units).filter(unit => unit.faction === "player").every(unit => unit.stats.hp > 0), JSON.stringify({ outcome: run.outcome, orders: run.orders, units: Object.values(run.state.units).map(unit => ({ id: unit.id, hp: unit.stats.hp, position: unit.position })), log: run.state.log }, null, 2)).toBe(true);
    campaign = updateOriginalBattle(startOriginalEncounter(campaign), run.state);
    trials.push({ stageIndex, orders: run.orders, start, end: campaign });
    if (stageIndex < 2) {
      const finalRng = campaign.battle.rngState;
      campaign = nextOriginalEncounter(campaign);
      expect(campaign.battle.rngState).toBe(finalRng);
    }
  }
  if (process.env.GOT_CAPTURE_ORIGINAL_PLANS) writeFileSync(process.env.GOT_CAPTURE_ORIGINAL_PLANS, JSON.stringify(trials, null, 2));
}, 60_000);


function replayOriginalPlan(source: OriginalCampaign, plan: OriginalTrialPlan) {
  let campaign = source.screen === "briefing" ? startOriginalEncounter(source) : source;
  const controller = createOriginalController(campaign);
  const data = new Map<string, string>();
  const storage: SaveStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }, removeItem: key => { data.delete(key); } };
  const preserve = () => {
    const live = structuredClone(controller.state);
    campaign = updateOriginalBattle(campaign, controller.state);
    expect(controller.state).toEqual(live);
    expect(saveOriginalCampaign(storage, campaign)).toEqual({ ok: true });
    expect(loadOriginalCampaign(storage)).toEqual({ status: "valid", state: campaign });
    const saved = data.get(ORIGINAL_SAVE_KEY);
    expect(saveOriginalCampaign(storage, campaign)).toEqual({ ok: true });
    expect(data.get(ORIGINAL_SAVE_KEY)).toBe(saved);
  };
  const enemyTurns = () => {
    for (let count = 0; controller.state.phase !== "player" && !controller.finished; count++) {
      if (count > 20) throw new Error("The original enemy phase did not finish");
      controller.enemyStep(); preserve();
    }
  };
  for (const order of plan.orders) {
    enemyTurns();
    expect(controller.finished).toBe(false);
    executeOriginalOrder(controller, order); preserve();
  }
  enemyTurns();
  expect(controller.finished).toBe(true);
  expect(campaign.screen).toBe("results");
  return campaign;
}

test("the browser's three canonical plans replay exactly across save/load and checkpoint retry", () => {
  let campaign = createOriginalCampaign();
  for (const plan of originalReleasePlans) {
    expect(campaign.stageIndex).toBe(plan.stageIndex);
    const played = replayOriginalPlan(campaign, plan);
    expect(replayOriginalPlan(retryOriginalEncounter(played), plan)).toEqual(played);
    expect(Object.values(played.battle.units).filter(unit => unit.faction === "player").every(unit => unit.stats.hp > 0)).toBe(true);
    campaign = plan.stageIndex < 2 ? nextOriginalEncounter(played) : played;
  }
});
