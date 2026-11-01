import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { chooseAiAction } from "../../src/rules/ai";
import { performAction } from "../../src/rules/actions";
import { applyStartOfPhaseEffects } from "../../src/rules/status";
import { evaluateObjective } from "../../src/rules/objectives";

describe("objectives, status hooks, and documented AI profiles", () => {
  test("lord defeat is a loss and boss defeat clears a defeat-boss objective", () => {
    const state = createReferenceScenario();

    state.units.lord.stats.hp = 0;
    expect(evaluateObjective(state).defeat).toBe("lord-defeated");

    state.units.lord.stats.hp = 16;
    state.units.boss.stats.hp = 0;
    expect(evaluateObjective(state).victory).toBe("defeat-boss");
  });

  test("seize requires a lord on the objective tile and consumes the turn", () => {
    const state = createReferenceScenario();
    state.objective = { type: "seize", tile: { x: 6, y: 4 } };
    state.units.lord.position = { x: 6, y: 4 };

    performAction(state, { type: "seize", unitId: "lord" });

    expect(evaluateObjective(state).victory).toBe("seize");
    expect(state.units.lord.hasActed).toBe(true);
  });

  test("unvalidated status timing is rejected without mutation", () => {
    const state = createReferenceScenario();
    state.units.knight.position = { x: 0, y: 4 };
    state.units.knight.stats.hp = 10;
    state.units.knight.statuses.push({ type: "poison", turns: 2 });

    const before = structuredClone(state);
    expect(() => applyStartOfPhaseEffects(state, "player")).toThrow(/validated/);
    expect(state).toEqual(before);
  });

  test("attack-in-range AI attacks without moving, while aggressive AI moves toward a target", () => {
    const state = createReferenceScenario();
    state.phase = "enemy";
    state.units.bandit.position = { x: 2, y: 1 };
    state.units.bandit.ai = { profile: "attack-in-range" };

    expect(chooseAiAction(state, "bandit")).toMatchObject({
      type: "attack",
      attackerId: "bandit",
      defenderId: "knight"
    });

    state.units.bandit.position = { x: 7, y: 4 };
    state.units.bandit.ai = { profile: "aggressive" };
    const action = chooseAiAction(state, "bandit");
    expect(action.type).toBe("move");
    if (action.type !== "move") {
      throw new Error("expected aggressive AI to move");
    }
    expect(action.to).not.toEqual({ x: 7, y: 4 });
  });
});
