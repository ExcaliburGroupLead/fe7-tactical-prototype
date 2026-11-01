import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { performAction } from "../../src/rules/actions";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { evaluateObjective } from "../../src/rules/objectives";
import { makeFixedRandom } from "../../src/rules/random";
import { reachableTiles } from "../../src/rules/movement";

describe("independent audit regressions", () => {
  test("carrying the required lord does not cause defeat", () => {
    const state = createReferenceScenario();
    performAction(state, { type: "rescue", unitId: "cavalier", targetId: "lord" });
    expect(evaluateObjective(state)).toEqual({});
  });

  test("movement consumes the activation budget", () => {
    const state = createReferenceScenario();
    state.units.bandit.position = { x: 2, y: 3 };
    performAction(state, { type: "move", unitId: "knight", to: { x: 4, y: 1 } });
    expect(reachableTiles(state, "knight").has("7,1")).toBe(false);
    const before = structuredClone(state);
    expect(() => performAction(state, { type: "move", unitId: "knight", to: { x: 7, y: 1 } })).toThrow();
    expect(state).toEqual(before);
  });

  test.each(["acted", "sleep", "wrong-phase", "finished"])("rejects %s commands without changing state", (reason) => {
    const state = createReferenceScenario();
    if (reason === "acted") state.units.knight.hasActed = true;
    if (reason === "sleep") state.units.knight.statuses = [{ type: "sleep", turns: 2 }];
    if (reason === "wrong-phase") state.phase = "enemy";
    if (reason === "finished") state.units.boss.stats.hp = 0;
    const before = structuredClone(state);
    expect(() => performAction(state, { type: "attack", attackerId: "knight", defenderId: "bandit" })).toThrow();
    expect(state).toEqual(before);
  });

  test("AS is floored and displayed hit is capped", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.spd = 1;
    state.units.knight.stats.con = 1;
    state.units.knight.equippedItemId = "knight-steel-sword";
    expect(forecastCombat(state, "knight", "bandit").attacker.attackSpeed).toBe(0);
    state.units.knight.stats.skl = 30;
    expect(forecastCombat(state, "knight", "bandit").attacker.hit).toBe(100);
  });

  test("last weapon use prevents a follow-up even with another weapon in inventory", () => {
    const state = createReferenceScenario();
    state.itemInstances["knight-iron-sword"].uses = 1;
    state.units.knight.stats.spd = 20;
    state.units.bandit.equippedItemId = undefined;
    state.units.bandit.stats.def = 99;
    const result = resolveCombat(state, "knight", "bandit", makeFixedRandom([0]));
    expect(result.rounds.filter((strike) => strike.actorId === "knight")).toHaveLength(1);
    expect(state.itemInstances["knight-steel-sword"].uses).toBe(30);
  });

  test("out-of-range resolution cannot generate a phantom follow-up", () => {
    const state = createReferenceScenario();
    state.units.knight.position = { x: 7, y: 6 };
    state.units.knight.stats.spd = 20;
    const before = structuredClone(state);
    expect(resolveCombat(state, "knight", "bandit", makeFixedRandom([0])).rounds).toEqual([]);
    expect(state).toEqual(before);
  });

  test("ordinary physical miss preserves durability", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.spd = 9;
    state.units.knight.stats.skl = 0;
    resolveCombat(state, "knight", "bandit", makeFixedRandom([99]));
    expect(state.itemInstances["knight-iron-sword"].uses).toBe(46);
  });

  test("trade repairs equipment ownership and empty-slot transfer stays dense", () => {
    const state = createReferenceScenario();
    performAction(state, { type: "trade", unitId: "knight", targetId: "cleric", unitSlot: 0, targetSlot: 1 });
    expect(state.units.knight.inventory).toEqual(["knight-steel-sword", "knight-armorslayer", "knight-vulnerary"]);
    expect(state.units.cleric.inventory).toEqual(["cleric-heal", "knight-iron-sword"]);
    expect(state.units.knight.equippedItemId).toBe("knight-steel-sword");
    expect(state.units.cleric.equippedItemId).toBeUndefined();
  });

  test("drop rejects a distant wall without losing the passenger", () => {
    const state = createReferenceScenario();
    performAction(state, { type: "rescue", unitId: "cavalier", targetId: "lord" });
    state.units.cavalier.hasActed = false;
    const before = structuredClone(state);
    expect(() => performAction(state, { type: "drop", unitId: "cavalier", to: { x: 4, y: 2 } })).toThrow();
    expect(state).toEqual(before);
  });

  test("starting units have unique positions and scenario tables are independent", () => {
    const state = createReferenceScenario();
    const positions = Object.values(state.units).map((unit) => `${unit.position.x},${unit.position.y}`);
    expect(new Set(positions).size).toBe(positions.length);
    state.itemDefinitions.ironSword.name = "Changed";
    expect(createReferenceScenario().itemDefinitions.ironSword.name).toBe("Iron Sword");
  });
});
