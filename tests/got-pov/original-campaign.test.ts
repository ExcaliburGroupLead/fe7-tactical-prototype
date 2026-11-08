import { describe, expect, test } from "vitest";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { performAction } from "../../src/rules/actions";
import { evaluateObjective } from "../../src/rules/objectives";
import { reachableTiles } from "../../src/rules/movement";
import { BattleController } from "../../src/battleController";
import { createOriginalCampaign, createOriginalController, createOriginalScenario, loadOriginalCampaign, nextOriginalEncounter, ORIGINAL_SAVE_KEY, originalCampaignOutcome, retryOriginalEncounter, saveOriginalCampaign, startOriginalEncounter, updateOriginalBattle, validateOriginalCampaign, type OriginalCampaign } from "../../src/got-pov/originalCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { POV_FE7_SAVE_KEY, POV_RELEASE_SAVE_KEY, POV_SAVE_KEY } from "../../src/got-pov/catalog";

class MemoryStorage implements SaveStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
function active() { return startOriginalEncounter(createOriginalCampaign()); }
function roundTrip(campaign: OriginalCampaign): OriginalCampaign {
  const storage = new MemoryStorage();
  expect(saveOriginalCampaign(storage, campaign)).toEqual({ ok: true });
  const loaded = loadOriginalCampaign(storage);
  expect(loaded.status).toBe("valid");
  if (loaded.status !== "valid") throw new Error("Expected valid original save");
  return loaded.state;
}
function won(campaign = active()): OriginalCampaign {
  const controller = createOriginalController(campaign);
  controller.state.units.boss.stats.hp = 0;
  controller.state.units.boss.defeated = true;
  return updateOriginalBattle(campaign, controller.state);
}

describe("canonical original campaign", () => {
  test("first trial is exactly the original playable GameState and complete roster", () => {
    const campaign = createOriginalCampaign();
    expect(campaign.battle).toEqual(createPlayableScenario());
    expect(campaign.checkpoint).toEqual(createPlayableScenario());
    expect(Object.keys(campaign.battle.units)).toEqual(Object.keys(createPlayableScenario().units));
    expect(campaign.battle.units.cavalier.inventory).toEqual(["cavalier-iron-sword", "cavalier-vulnerary"]);
    expect(campaign.battle.units.knight.stats.hp).toBe(18);
    expect(() => validateOriginalCampaign(campaign)).not.toThrow();
    expect(roundTrip(campaign)).toEqual(campaign);
  });

  test.each([0, 1, 2])("trial %i preserves original stats/classes/inventory/AI and legal objectives", stage => {
    const battle = createOriginalScenario(stage), baseline = createPlayableScenario();
    expect(battle.classes).toEqual(baseline.classes);
    expect(battle.itemDefinitions).toEqual(baseline.itemDefinitions);
    expect(battle.itemInstances).toEqual(baseline.itemInstances);
    expect(battle.objective).toEqual(baseline.objective);
    expect(battle.requiredUnitIds).toEqual(baseline.requiredUnitIds);
    for (const [id, unit] of Object.entries(battle.units)) {
      const original = baseline.units[id];
      expect({ ...unit.stats, hp: original.stats.hp }).toEqual(original.stats);
      expect(unit.inventory).toEqual(original.inventory);
      expect(unit.ai).toEqual(original.ai);
      expect(unit.classId).toEqual(original.classId);
    }
    expect(evaluateObjective(battle)).toEqual({});
    const campaign: OriginalCampaign = { schemaVersion: 1, gameId: "got-original", stageIndex: stage, screen: "briefing", battle, checkpoint: structuredClone(battle) };
    expect(roundTrip(campaign)).toEqual(campaign);
  });

  test("normal selection, move and forecast are preview-only across save/reload", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.clickTile(controller.state.units.knight.position);
    controller.clickTile({ x: 3, y: 4 });
    expect(controller.mode).toBe("command");
    expect(controller.state.activation?.committed).toBe(false);
    controller.chooseWeapon("knight-iron-sword");
    controller.clickTile(controller.state.units.bandit.position);
    // This destination is adjacent to the bandit (4,3) only after moving one more north.
    expect(controller.state.rngState).toBe(campaign.battle.rngState);
    const snapshot = updateOriginalBattle(campaign, controller.state);
    expect(snapshot.battle.units.knight.position).toEqual(campaign.battle.units.knight.position);
    expect(snapshot.battle.activation).toBeUndefined();
    expect(controller.state.units.knight.position).toEqual({ x: 3, y: 4 });
    const restored = createOriginalController(roundTrip(snapshot));
    expect(restored.mode).toBe("idle");
    expect(restored.state.rngState).toBe(campaign.battle.rngState);
  });

  test("original movement costs and reachable tiles match direct controller exactly", () => {
    const campaign = active(), adapted = createOriginalController(campaign), original = new BattleController(createPlayableScenario);
    for (const id of ["lord", "knight", "cleric", "archer", "cavalier"]) {
      expect(reachableTiles(adapted.state, id)).toEqual(reachableTiles(original.state, id));
    }
    for (const controller of [adapted, original]) {
      controller.clickTile(controller.state.units.knight.position);
      controller.clickTile({ x: 4, y: 4 });
      controller.chooseWeapon("knight-iron-sword");
      controller.clickTile(controller.state.units.bandit.position);
    }
    expect(adapted.mode).toBe("forecast");
    expect(adapted.forecast()).toEqual(original.forecast());
    adapted.cancel(); original.cancel(); expect(adapted.state).toEqual(original.state);
    adapted.clickTile(adapted.state.units.bandit.position); original.clickTile(original.state.units.bandit.position);
    adapted.confirmCombat(); original.confirmCombat();
    expect(adapted.state).toEqual(original.state);
    const snapshot = updateOriginalBattle(campaign, adapted.state);
    expect(roundTrip(snapshot).battle).toEqual(original.state);
  });

  test("a committed Trade survives reload with its command anchor and exact inventory", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.clickTile(controller.state.units.knight.position);
    controller.clickTile({ x: 2, y: 5 });
    controller.beginSupport("trade"); controller.clickTile(controller.state.units.lord.position);
    controller.chooseTradeSlot(1); controller.chooseTradeSlot(1); controller.confirmSupport();
    expect(controller.mode).toBe("command"); expect(controller.state.activation?.committed).toBe(true);
    const saved = roundTrip(updateOriginalBattle(campaign, controller.state));
    const restored = createOriginalController(saved);
    expect(restored.mode).toBe("command"); expect(restored.selectedId).toBe("knight");
    expect(restored.state.units.lord.inventory).toContain("knight-steel-sword");
    expect(restored.state.units.knight.position).toEqual({ x: 2, y: 5 });
    restored.cancel();
    expect(restored.state.units.knight.position).toEqual({ x: 2, y: 5 });
    expect(restored.state.units.knight.hasActed).toBe(true);
    expect(restored.mode).toBe("idle");
  });

  test("mounted Rescue, Canto rollback, carried-unit state and Drop survive reload", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.clickTile(controller.state.units.cavalier.position);
    controller.clickTile(controller.state.units.cavalier.position);
    controller.beginSupport("rescue"); controller.clickTile(controller.state.units.archer.position); controller.confirmSupport();
    expect(controller.mode).toBe("canto");
    const anchor = structuredClone(controller.state.activation!);
    controller.clickTile({ x: 4, y: 6 });
    expect(controller.mode).toBe("canto-command");
    const snapshot = updateOriginalBattle(campaign, controller.state);
    expect(snapshot.battle.activation).toEqual(anchor);
    expect(snapshot.battle.units.cavalier.position).toEqual(anchor.canto!.origin);
    expect(controller.state.units.cavalier.position).toEqual({ x: 4, y: 6 });
    const restored = createOriginalController(roundTrip(snapshot));
    expect(restored.mode).toBe("canto");
    expect(restored.state.units.archer.carriedBy).toBe("cavalier");
    expect(restored.state.units.cavalier.rescuedUnitId).toBe("archer");
    restored.execute({ type: "wait", unitId: "cavalier" });
    // Turn fixture isolates the already-supported original Drop command.
    restored.state.units.cavalier.hasActed = false;
    restored.clickTile(restored.state.units.cavalier.position); restored.clickTile(restored.state.units.cavalier.position);
    restored.beginSupport("drop"); restored.clickTile({ x: 4, y: 6 }); restored.confirmSupport();
    const dropped = roundTrip(updateOriginalBattle(snapshot, restored.state));
    expect(dropped.battle.units.archer.carriedBy).toBeUndefined();
    expect(dropped.battle.units.archer.position).toEqual({ x: 4, y: 6 });
    expect(dropped.battle.units.archer.hasActed).toBe(true);
  });

  test("original staff healing and item durability persist without custom care/XP fields", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.clickTile(controller.state.units.cleric.position); controller.clickTile({ x: 1, y: 4 });
    controller.chooseWeapon("cleric-heal"); controller.clickTile(controller.state.units.knight.position);
    expect(controller.state.units.knight.stats.hp).toBe(24);
    expect(controller.state.itemInstances["cleric-heal"].uses).toBe(29);
    const restored = roundTrip(updateOriginalBattle(campaign, controller.state));
    expect(restored.battle.units.knight.stats.hp).toBe(24);
    expect(restored.battle.itemInstances["cleric-heal"].uses).toBe(29);
    expect(restored).not.toHaveProperty("rewards"); expect(restored).not.toHaveProperty("party");
  });

  test("broken weapon removal and automatic backup equipment survive reload", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.state.itemInstances["knight-iron-sword"].uses = 1;
    controller.clickTile(controller.state.units.knight.position); controller.clickTile({ x: 4, y: 4 });
    controller.chooseWeapon("knight-iron-sword"); controller.clickTile(controller.state.units.bandit.position); controller.confirmCombat();
    expect(controller.state.itemInstances["knight-iron-sword"].uses).toBe(0);
    expect(controller.state.units.knight.inventory).not.toContain("knight-iron-sword");
    expect(controller.state.units.knight.equippedItemId).toBe("knight-steel-sword");
    expect(roundTrip(updateOriginalBattle(campaign, controller.state)).battle).toEqual(controller.state);
  });

  test("depleted healing staff is removed instead of regenerated by a reload", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.state.itemInstances["cleric-heal"].uses = 1;
    controller.clickTile(controller.state.units.cleric.position); controller.clickTile({ x: 1, y: 4 });
    controller.chooseWeapon("cleric-heal"); controller.clickTile(controller.state.units.knight.position);
    const restored = roundTrip(updateOriginalBattle(campaign, controller.state));
    expect(restored.battle.itemInstances["cleric-heal"].uses).toBe(0);
    expect(restored.battle.units.cleric.inventory).toEqual([]);
    expect(restored.battle.units.cleric.equippedItemId).toBeUndefined();
  });

  test("malformed movement/Canto rollback anchors cannot restore an overlapping or blocked unit", () => {
    for (const canto of [false, true]) for (const point of [{ x: 4, y: 0 }, { x: 2, y: 4 }]) {
      const campaign = active();
      campaign.battle.activation = {
        unitId: "cavalier", origin: { x: 3, y: 6 }, movementSpent: 0, committed: canto,
        ...(canto ? { canto: { origin: point, movementSpent: 0 } } : { origin: point })
      };
      const storage = new MemoryStorage(), raw = JSON.stringify(campaign); storage.setItem(ORIGINAL_SAVE_KEY, raw);
      expect(loadOriginalCampaign(storage).status).toBe("invalid");
      expect(saveOriginalCampaign(storage, campaign).ok).toBe(false);
      expect(storage.getItem(ORIGINAL_SAVE_KEY)).toBe(raw);
      expect(() => createOriginalController(campaign)).toThrow();
    }
  });

  test("original consumable use creates and resumes mounted Canto", () => {
    const campaign = active(), controller = createOriginalController(campaign);
    controller.state.units.cavalier.stats.hp = 15;
    controller.clickTile(controller.state.units.cavalier.position); controller.clickTile(controller.state.units.cavalier.position);
    controller.execute({ type: "useItem", unitId: "cavalier", itemInstanceId: "cavalier-vulnerary" });
    const restored = createOriginalController(roundTrip(updateOriginalBattle(campaign, controller.state)));
    expect(restored.mode).toBe("canto"); expect(restored.state.units.cavalier.stats.hp).toBe(25);
    expect(restored.state.itemInstances["cavalier-vulnerary"].uses).toBe(2);
  });

  test("enemy phase and its original AI continue with exactly the saved stream", () => {
    const campaign = active(), controller = createOriginalController(campaign); controller.endPhase();
    const restored = createOriginalController(roundTrip(updateOriginalBattle(campaign, controller.state)));
    expect(restored.state.phase).toBe("enemy");
    for (let i = 0; i < 5; i++) { controller.enemyStep(); restored.enemyStep(); }
    expect(restored.state).toEqual(controller.state);
  });

  test("original lord defeat and boss victory decide results, not a custom beacon or turn cap", () => {
    const campaign = active();
    const loss = structuredClone(campaign.battle); loss.units.lord.stats.hp = 0; loss.units.lord.defeated = true;
    const defeated = updateOriginalBattle(campaign, loss);
    expect(defeated.screen).toBe("results"); expect(originalCampaignOutcome(defeated)).toEqual({ defeat: "lord-defeated" });
    const victory = won(); expect(victory.screen).toBe("results");
    expect(originalCampaignOutcome(victory)).toEqual({ victory: "defeat-boss" });
    expect(victory.battle.units.bandit.stats.hp).toBeGreaterThan(0);
    const late = structuredClone(campaign.battle); late.turn = 40;
    expect(updateOriginalBattle(campaign, late).screen).toBe("battle");
  });

  test("trial boundaries reset original content, carry RNG, and retry restores its checkpoint", () => {
    let campaign = won(); campaign.battle.rngState = 1234;
    campaign = nextOriginalEncounter(campaign);
    expect(campaign.stageIndex).toBe(1); expect(campaign.battle.rngState).toBe(1234);
    expect(campaign.battle.units.knight.stats.hp).toBe(24);
    const activeCampaign = startOriginalEncounter(campaign), changed = structuredClone(activeCampaign.battle);
    changed.rngState = 555; changed.units.knight.stats.hp = 1;
    const saved = updateOriginalBattle(activeCampaign, changed), retried = retryOriginalEncounter(saved);
    expect(retried.battle).toEqual(campaign.checkpoint);
    const controller = createOriginalController(saved); controller.restart(); expect(controller.state).toEqual(campaign.checkpoint);
    campaign = nextOriginalEncounter(won(retried)); expect(campaign.stageIndex).toBe(2);
    expect(() => nextOriginalEncounter(won(startOriginalEncounter(campaign)))).toThrow(/Unknown/);
    expect(() => nextOriginalEncounter(active())).toThrow(/Win/);
  });

  test("canonical save is disjoint from every earlier raw namespace", () => {
    const storage = new MemoryStorage();
    for (const key of [POV_SAVE_KEY, POV_RELEASE_SAVE_KEY, POV_FE7_SAVE_KEY]) storage.setItem(key, `${key}: unchanged older raw data`);
    const old = new Map(storage.values);
    expect(saveOriginalCampaign(storage, active()).ok).toBe(true);
    expect(loadOriginalCampaign(storage).status).toBe("valid");
    for (const [key, raw] of old) expect(storage.getItem(key)).toBe(raw);
  });

  test.each([
    ["changed base stat", (campaign: OriginalCampaign) => { campaign.battle.units.knight.stats.mov = 4; }],
    ["changed weapon", (campaign: OriginalCampaign) => { campaign.battle.itemDefinitions.ironSword.name = "Training sword"; }],
    ["unknown root field", (campaign: OriginalCampaign) => { Object.assign(campaign, { reward: 100 }); }],
    ["duplicate item", (campaign: OriginalCampaign) => { campaign.battle.units.lord.inventory.push("knight-vulnerary"); }],
    ["missing item owner", (campaign: OriginalCampaign) => { campaign.battle.units.lord.inventory = []; delete campaign.battle.units.lord.equippedItemId; }],
    ["inflated durability", (campaign: OriginalCampaign) => { campaign.battle.itemInstances["lord-iron-sword"].uses = 999; }],
    ["invalid RNG", (campaign: OriginalCampaign) => { campaign.battle.rngState = -1; }],
    ["unknown unit", (campaign: OriginalCampaign) => { delete campaign.battle.units.cavalier; }],
    ["overlapping units", (campaign: OriginalCampaign) => { campaign.battle.units.lord.position = { ...campaign.battle.units.knight.position }; }],
    ["orphan passenger", (campaign: OriginalCampaign) => { campaign.battle.units.archer.carriedBy = "cavalier"; }],
    ["changed checkpoint", (campaign: OriginalCampaign) => { campaign.checkpoint.units.knight.stats.hp = 1; }],
    ["false results", (campaign: OriginalCampaign) => { campaign.screen = "results"; }]
  ] as const)("rejects %s without overwriting invalid raw data", (_label, mutate) => {
    const campaign = active(); mutate(campaign); const storage = new MemoryStorage();
    expect(() => validateOriginalCampaign(campaign)).toThrow();
    const raw = JSON.stringify(campaign); storage.setItem(ORIGINAL_SAVE_KEY, raw);
    expect(loadOriginalCampaign(storage).status).toBe("invalid");
    expect(storage.getItem(ORIGINAL_SAVE_KEY)).toBe(raw);
    expect(saveOriginalCampaign(storage, campaign).ok).toBe(false);
    expect(storage.getItem(ORIGINAL_SAVE_KEY)).toBe(raw);
  });

  test("preview save never mutates live activation or RNG even when storage fails", () => {
    const campaign = active(); performAction(campaign.battle, { type: "move", unitId: "knight", to: { x: 3, y: 4 } });
    const before = structuredClone(campaign);
    const unavailable: SaveStorage = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() {} };
    expect(saveOriginalCampaign(unavailable, campaign).ok).toBe(false);
    expect(loadOriginalCampaign(unavailable).status).toBe("unavailable");
    expect(campaign).toEqual(before);
  });
});
