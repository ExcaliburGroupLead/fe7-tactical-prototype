import { expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { availableUnits } from "../../src/rules/phases";
import type { GameState } from "../../src/rules/types";

// Synthetic units/clock, not an FE6 chapter fixture. The pinned FE6 source
// reads are described in docs/reference/fe6-enemy-phase.md.
function defendedMap(): GameState {
  const state = createReferenceScenario();
  state.objective = { type: "defend", turns: 10 };
  state.turn = 6;
  state.units.lord.position = { x: 0, y: 0 };
  for (const unit of Object.values(state.units)) {
    if (unit.id !== "lord") unit.defeated = true;
  }
  return state;
}

function enemyOrder(first: "bandit" | "armor") {
  const state = defendedMap();
  const armor = state.units.armor, bandit = state.units.bandit;
  // Both are melee, stationary, away from Roy's synthetic stand-in, and
  // differ in movement. FE6's corresponding ordinary melee AI score would
  // be 20 + movement, so the lower-move armor comparator comes first.
  Object.assign(bandit, { defeated: false, hasActed: true, position: { x: 4, y: 4 }, ai: { profile: "stationary" } });
  Object.assign(armor, { defeated: false, hasActed: true, position: { x: 5, y: 4 }, ai: { profile: "stationary" } });
  bandit.stats.mov = 6;
  armor.stats.mov = 3;
  const rest = Object.entries(state.units).filter(([id]) => id !== "bandit" && id !== "armor");
  state.units = Object.fromEntries([
    ...rest, ...(first === "armor" ? [[armor.id, armor], [bandit.id, bandit]] : [[bandit.id, bandit], [armor.id, armor]])
  ]);
  return state;
}

test("empty enemy phase skips to next player turn without a spawn hook", () => {
  const controller = new BattleController(defendedMap);
  const before = structuredClone(controller.state);
  const { phaseReceipts } = controller.endPhaseDetailed();
  expect(phaseReceipts[0]).toMatchObject({
    exiting: { phase: "player", turn: 6 },
    entering: { phase: "player", turn: 7 },
    skippedPhases: ["enemy", "npc"],
    randomSource: "none", rngBefore: before.rngState, rngAfter: before.rngState,
  });
  expect(Object.keys(controller.state.units)).toEqual(Object.keys(before.units));
  expect(controller.enemyStepDetailed().result).toEqual([]);
});

test.each(["bandit", "armor"] as const)("live enemy acts in insertion order starting with %s", first => {
  const controller = new BattleController(() => enemyOrder(first));
  const second = first === "armor" ? "bandit" : "armor";
  const { phaseReceipts } = controller.endPhaseDetailed();
  expect(phaseReceipts[0].entering).toEqual({ phase: "enemy", turn: 6 });
  expect(availableUnits(controller.state).map(unit => unit.id)).toEqual([first, second]);
  expect(controller.state.units[first].hasActed).toBe(false);
  const rngBefore = controller.state.rngState;
  expect(controller.enemyStepDetailed().result).toEqual([{ kind: "none" }]);
  expect(controller.state.units[first].hasActed).toBe(true);
  expect(controller.state.units[second].hasActed).toBe(false);
  expect(controller.state.rngState).toBe(rngBefore);
  expect(controller.enemyStepDetailed().result).toEqual([{ kind: "none" }]);
  expect(controller.state.units[second].hasActed).toBe(true);
});
