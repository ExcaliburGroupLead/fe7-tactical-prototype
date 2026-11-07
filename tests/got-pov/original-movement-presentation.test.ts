import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { originalMovementAnimation } from "../../src/got-pov/originalMovementPresentation";

describe("canonical movement presentation", () => {
  it("uses the original reachable route and never mutates canonical snapshots", () => {
    const control = new BattleController(createPlayableScenario);
    control.clickTile({x: 2, y: 4});
    const before = structuredClone(control.state);
    control.clickTile({x: 2, y: 3});
    const after = structuredClone(control.state);
    const walk = originalMovementAnimation(before, after);
    expect(walk).toEqual({unitId: "knight", path: [{x: 2, y: 4}, {x: 2, y: 3}]});
    expect(control.state).toEqual(after);
  });

  it("does not replay a stale Back walk after committed Trade ends an action", () => {
    const control = new BattleController(createPlayableScenario);
    control.clickTile({x: 2, y: 4}); control.clickTile({x: 2, y: 5});
    control.beginSupport("trade"); control.clickTile({x: 1, y: 5});
    control.chooseTradeSlot(3); control.chooseTradeSlot(1); control.confirmSupport();
    const before = structuredClone(control.state);
    control.cancel();
    expect(control.state.units.knight.position).toEqual({x: 2, y: 5});
    expect(originalMovementAnimation(before, control.state, {unitId: "knight", path: [{x: 2, y: 5}, {x: 2, y: 4}]})).toBeUndefined();
  });

  it("reverses only a real uncommitted move", () => {
    const control = new BattleController(createPlayableScenario);
    control.clickTile({x: 2, y: 4}); control.clickTile({x: 2, y: 3});
    const before = structuredClone(control.state); control.cancel();
    const reverse = {unitId: "knight", path: [{x: 2, y: 3}, {x: 2, y: 4}]};
    expect(originalMovementAnimation(before, control.state, reverse)).toEqual(reverse);
  });

  it("uses the actual Canto anchor after rollback while preserving the passenger", () => {
    const control = new BattleController(createPlayableScenario);
    control.clickTile({x: 3, y: 6}); control.clickTile({x: 3, y: 6});
    control.beginSupport("rescue"); control.clickTile({x: 2, y: 6}); control.confirmSupport();
    control.clickTile({x: 4, y: 6});
    const before = structuredClone(control.state); control.cancel();
    const reverse = {unitId: "cavalier", path: [{x: 4, y: 6}, {x: 3, y: 6}]};
    expect(originalMovementAnimation(before, control.state, reverse)).toEqual(reverse);
    expect(control.state.units.archer.carriedBy).toBe("cavalier");
  });

  it("ignores proposed routes whose endpoints disagree with the actual move", () => {
    const control = new BattleController(createPlayableScenario);
    control.clickTile({x: 2, y: 4});
    const before = structuredClone(control.state); control.clickTile({x: 2, y: 3});
    const wrong = {unitId: "knight", path: [{x: 2, y: 2}, {x: 2, y: 1}]};
    expect(originalMovementAnimation(before, control.state, wrong)?.path).toEqual([{x: 2, y: 4}, {x: 2, y: 3}]);
  });
});
