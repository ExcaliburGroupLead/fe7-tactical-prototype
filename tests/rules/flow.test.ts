import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { performAction } from "../../src/rules/actions";
import { advancePhase, runAiUnit } from "../../src/rules/phases";
import { BattleController } from "../../src/battleController";

describe("activation and phase loop", () => {
  test("cancel restores position and budget without changing RNG or inventory", () => {
    const state = createReferenceScenario();
    const before = structuredClone(state);
    performAction(state, { type: "move", unitId: "knight", to: { x: 2, y: 2 } });
    performAction(state, { type: "cancel", unitId: "knight" });
    expect(state).toEqual({ ...before, activation: undefined });
  });
  test("trade commits the move, allows attack, and prevents rollback or further movement", () => {
    const state = createReferenceScenario();
    performAction(state, { type: "trade", unitId: "knight", targetId: "cleric", unitSlot: 3, targetSlot: 1 });
    expect(() => performAction(state, { type: "cancel", unitId: "knight" })).toThrow();
    expect(() => performAction(state, { type: "move", unitId: "knight", to: { x: 2, y: 2 } })).toThrow();
    performAction(state, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    expect(state.units.knight.hasActed).toBe(true);
  });
  test("healing staff consumes one use, caps HP, and ends the healer's turn", () => {
    const state = createReferenceScenario();
    state.units.knight.stats.hp = 20;
    performAction(state, { type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal" });
    expect(state.units.knight.stats.hp).toBe(24);
    expect(state.itemInstances["cleric-heal"].uses).toBe(29);
    expect(state.units.cleric.hasActed).toBe(true);
  });
  test("invalid staff targets and unusable weapons are atomic", () => {
    const state = createReferenceScenario();
    const before = structuredClone(state);
    expect(() => performAction(state, { type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal" })).toThrow();
    expect(() => performAction(state, { type: "equip", unitId: "cleric", itemInstanceId: "knight-iron-sword" })).toThrow();
    expect(state).toEqual(before);
  });
  test("phases skip absent NPCs, heal once, and refresh only entering faction", () => {
    const state = createReferenceScenario();
    state.units.knight.hasActed = true;
    state.units.knight.position = { x: 0, y: 4 };
    state.units.knight.stats.hp = 10;
    advancePhase(state);
    expect(state.phase).toBe("enemy");
    expect(state.units.knight.hasActed).toBe(true);
    for (const unit of Object.values(state.units).filter((u) => u.faction === "enemy")) runAiUnit(state, unit.id);
    advancePhase(state);
    expect(state.phase).toBe("player");
    expect(state.turn).toBe(2);
    expect(state.units.knight.hasActed).toBe(false);
    expect(state.units.knight.stats.hp).toBe(14);
  });
  test("AI can move then attack but always finishes activation", () => {
    const state = createReferenceScenario();
    state.phase = "enemy";
    state.units.bandit.ai = { profile: "aggressive" };
    state.units.bandit.position = { x: 4, y: 1 };
    runAiUnit(state, "bandit");
    expect(state.units.bandit.hasActed).toBe(true);
    expect(state.activation).toBeUndefined();
    expect(state.log.length).toBeGreaterThan(0);
  });
  test("a stopped battle cannot advance phases", () => {
    const state = createReferenceScenario();
    state.units.lord.stats.hp = 0;
    const before = structuredClone(state);
    expect(() => advancePhase(state)).toThrow();
    expect(state).toEqual(before);
  });
});

describe("interaction controller", () => {
  test("select, move, weapon, forecast, back, confirm, repeatable restart", () => {
    const control = new BattleController(createReferenceScenario);
    control.clickTile({ x: 1, y: 1 });
    expect(control.mode).toBe("move");
    control.clickTile({ x: 1, y: 1 });
    expect(control.mode).toBe("command");
    control.chooseWeapon("knight-iron-sword");
    control.clickTile({ x: 2, y: 1 });
    expect(control.mode).toBe("forecast");
    const before = structuredClone(control.state);
    expect(control.forecast()?.attacker.damage).toBeGreaterThan(0);
    control.cancel();
    expect(control.mode).toBe("target");
    expect(control.state).toEqual(before);
    control.clickTile({ x: 2, y: 1 });
    control.confirmCombat();
    expect(control.state.units.knight.hasActed).toBe(true);
    expect(control.mode).toBe("idle");
    const result = structuredClone(control.state);
    control.restart();
    control.clickTile({ x: 1, y: 1 });
    control.clickTile({ x: 1, y: 1 });
    control.chooseWeapon("knight-iron-sword");
    control.clickTile({ x: 2, y: 1 });
    control.confirmCombat();
    expect(control.state).toEqual(result);
  });
  test("back from command restores origin; back from movement deselects", () => {
    const control = new BattleController(createReferenceScenario);
    control.clickTile({ x: 1, y: 1 });
    control.clickTile({ x: 2, y: 2 });
    control.cancel();
    expect(control.state.units.knight.position).toEqual({ x: 1, y: 1 });
    expect(control.mode).toBe("move");
    control.cancel();
    expect(control.mode).toBe("idle");
  });
});
