import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { performAction } from "../../src/rules/actions";
import type { GameState } from "../../src/rules/types";

/** Abstract equivalent of the observed receiver/donor/passenger relationship;
 * it does not claim these original fixture names were the observed ROM cast. */
function takeFixture(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  state.units.cavalier.position = { x: 1, y: 5 }; state.units.cavalier.stats.mov = 8;
  state.units.knight.position = { x: 3, y: 4 }; state.units.knight.rescuedUnitId = "lord";
  state.units.lord.carriedBy = "knight"; state.units.lord.position = { x: 3, y: 4 };
  state.units.cavalier.inventory = state.units.archer.inventory.splice(0, 1);
  return state;
}
function movedReceiver(): BattleController {
  const controller = new BattleController(takeFixture);
  controller.clickTile({ x: 1, y: 5 }); controller.clickTile({ x: 3, y: 5 });
  return controller;
}
function confirmTake(controller: BattleController) {
  controller.beginSupport("take"); controller.clickTile(controller.state.units.knight.position);
  return controller.confirmSupport();
}
// Sanitized Trade schema2 run42432871128, merge f5f6bbe97b8dc02944b52e20aef5f8c9c01d3de6.
// SHA256 632816a70d38343b83c7c7457ec62adb94332d7e731343819c1b680b14bcfb06.
describe("bounded first Trade after Take", () => {
 test.each(["rider", "foot", "exhausted"].flatMap(kind => ["lord", "knight"].map(partner => [kind, partner]))) ("%s exchanges with %s only on confirmation", (kind, partner) => {
  const c = movedReceiver();
  if(kind === "foot") c.state.units.cavalier.classId = "armor";
  if(kind === "exhausted") c.state.units.cavalier.stats.mov = 2;
  confirmTake(c); const before = structuredClone(c.state);
  expect(c.alliedTargets("trade")).toContain(partner);
  c.beginSupport("trade"); c.clickTile(c.state.units[partner].position);
  c.chooseTradeSlot(0); c.chooseTradeSlot(0);
  expect(c.state).toEqual(before); c.cancel(); c.cancel(); c.cancel(); c.cancel();
  expect(c.state).toEqual(before); expect(c.mode).toBe("command");
  c.beginSupport("trade"); c.clickTile(c.state.units[partner].position); c.chooseTradeSlot(0); c.chooseTradeSlot(0);
  const direct = structuredClone(c.state); const action = { type: "trade" as const, unitId: "cavalier", targetId: partner, unitSlot: 0, targetSlot: 0 };
  performAction(direct, action); c.confirmSupport(); expect(c.state).toEqual(direct);
  expect(c.state.units.cavalier.inventory[0]).toBe(before.units[partner].inventory[0]);
  expect(c.state.units[partner].inventory[0]).toBe(before.units.cavalier.inventory[0]);
  expect(c.state.rngState).toBe(before.rngState); expect(c.state.itemInstances).toEqual(before.itemInstances);
  for(const id of Object.keys(before.units)) expect(c.state.units[id].stats).toEqual(before.units[id].stats);
  const committed = structuredClone(c.state); expect(c.alliedTargets("trade")).toEqual([]);
  expect(()=>performAction(c.state,action)).toThrow(); expect(c.state).toEqual(committed);
  c.cancel(); expect(c.mode).toBe(kind === "rider" ? "canto" : "idle");
  expect(c.state.activation?.postTakeTrade).toBeUndefined();
 });
});

test("invalid reciprocal or other-phase carried targets reject atomically", () => {
 for(const invalidate of [(s:GameState)=>{s.units.lord.carriedBy="knight";},(s:GameState)=>{s.units.lord.faction="npc";}]) {
  const c=movedReceiver();confirmTake(c);invalidate(c.state);const before=structuredClone(c.state);
  expect(c.alliedTargets("trade")).not.toContain("lord");
  expect(()=>performAction(c.state,{type:"trade",unitId:"cavalier",targetId:"lord",unitSlot:0,targetSlot:0})).toThrow();expect(c.state).toEqual(before);
 }
});
