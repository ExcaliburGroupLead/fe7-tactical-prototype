import { expect, test } from "vitest";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { deriveOriginalTrial } from "../helpers/originalTrialPlanner";

test("the legal-input planner can complete the unmodified original playable scenario", () => {
  const original = createPlayableScenario(), before = structuredClone(original);
  const run = deriveOriginalTrial(original);
  expect(original).toEqual(before);
  expect(run.outcome, JSON.stringify(run, null, 2)).toEqual({ victory: "defeat-boss" });
  expect(run.orders.some(order => order.action.type === "staff")).toBe(true);
  expect(run.orders.some(order => order.action.type === "attack")).toBe(true);
});
