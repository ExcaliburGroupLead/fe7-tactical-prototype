import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { performAction } from "../../src/rules/actions";
import { chooseAiAction } from "../../src/rules/ai";
import { advancePhase, availableUnits, runAiUnit } from "../../src/rules/phases";

/** Presentation gets already-committed facts. No second resolution or new RNG. */
describe("original controller committed result return hook", () => {
  test("confirmCombat returns the exact single original resolution and unchanged state semantics", () => {
    const controller = new BattleController(createPlayableScenario);
    controller.clickTile(controller.state.units.knight.position); controller.clickTile({ x: 4, y: 4 });
    controller.chooseWeapon("knight-iron-sword"); controller.clickTile(controller.state.units.bandit.position);
    const expected = controller.previewState();
    const result = performAction(expected, { type: "attack", attackerId: "knight", defenderId: "bandit" });
    const actual = controller.confirmCombat();
    expect(actual).toEqual(result); expect(actual.kind).toBe("combat");
    expect(controller.state).toEqual(expected);
    expect(controller.mode).toBe("idle");
    expect(() => controller.confirmCombat()).toThrow(/No forecast/);
    expect(controller.state).toEqual(expected);
  });

  test("execute and targeted staff clicks return the existing result without extra healing", () => {
    const controller = new BattleController(createPlayableScenario);
    controller.clickTile(controller.state.units.cleric.position); controller.clickTile({ x: 1, y: 4 });
    controller.chooseWeapon("cleric-heal");
    const expected = structuredClone(controller.state);
    const direct = performAction(expected, { type: "staff", unitId: "cleric", targetId: "knight", itemInstanceId: "cleric-heal" });
    expect(controller.clickTile(controller.state.units.knight.position)).toEqual(direct);
    expect(controller.state).toEqual(expected);
    expect(controller.state.itemInstances["cleric-heal"].uses).toBe(29);
    expect(controller.execute({ type: "wait", unitId: "lord" })).toEqual({ kind: "none" });
  });

  test("confirmed Rescue returns the committed result while preserving Canto", () => {
    const controller = new BattleController(createPlayableScenario);
    controller.clickTile(controller.state.units.cavalier.position); controller.clickTile(controller.state.units.cavalier.position);
    controller.beginSupport("rescue"); controller.clickTile(controller.state.units.archer.position);
    const expected = structuredClone(controller.state);
    const direct = performAction(expected, { type: "rescue", unitId: "cavalier", targetId: "archer" });
    expect(controller.confirmSupport()).toEqual(direct); expect(controller.state).toEqual(expected);
    expect(controller.mode).toBe("canto");
  });

  test("AI return results match its existing move/attack sequence and persistent RNG exactly", () => {
    const state = createPlayableScenario(); advancePhase(state);
    const direct = structuredClone(state); const first = chooseAiAction(direct, "bandit");
    const expected = [performAction(direct, first)];
    if (first.type === "move") {
      const next = chooseAiAction(direct, "bandit");
      expected.push(performAction(direct, next.type === "attack" ? next : { type: "wait", unitId: "bandit" }));
    }
    expect(runAiUnit(state, "bandit")).toEqual(expected);
    expect(state).toEqual(direct);
    expect(runAiUnit(state, "bandit")).toEqual([]);
    expect(state).toEqual(direct);
  });

  test("enemyStep passes through only actual results, including empty phase transitions", () => {
    const controller = new BattleController(createPlayableScenario);
    expect(controller.enemyStep()).toEqual([]);
    controller.endPhase();
    while (availableUnits(controller.state).length) {
      const expected = structuredClone(controller.state), id = availableUnits(expected)[0].id;
      const direct = runAiUnit(expected, id);
      expect(controller.enemyStep()).toEqual(direct);
      expect(controller.state).toEqual(expected);
    }
    const expected = structuredClone(controller.state); advancePhase(expected);
    expect(controller.enemyStep()).toEqual([]); expect(controller.state).toEqual(expected);
  });
});
