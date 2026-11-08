import { expect, test } from "vitest";
import { createOriginalCampaign, createOriginalController, startOriginalEncounter, updateOriginalBattle } from "../../src/got-pov/originalCampaign";

const initial = () => startOriginalEncounter(createOriginalCampaign());

test("the browser Rescue/Canto/Drop sequence uses only legal original controller inputs", () => {
  let campaign = initial(), control = createOriginalController(campaign);
  control.clickTile({ x: 3, y: 6 }); control.clickTile({ x: 2, y: 5 });
  control.beginSupport("rescue"); control.clickTile({ x: 1, y: 5 }); control.confirmSupport();
  expect(control.mode).toBe("canto");
  expect(control.state.units.lord.carriedBy).toBe("cavalier");
  const committed = structuredClone(control.state);
  control.clickTile({ x: 3, y: 5 }); control.cancel();
  expect(control.state).toEqual(committed);
  campaign = updateOriginalBattle(campaign, control.state);
  control = createOriginalController(campaign);
  expect(control.mode).toBe("canto");
  control.clickTile({ x: 2, y: 5 }); control.execute({ type: "wait", unitId: "cavalier" });
  control.endPhase();
  for (let step = 0; control.state.phase !== "player" && step < 20; step++) control.enemyStep();
  expect(control.finished).toBe(false);
  expect(control.state.phase).toBe("player");
  control.clickTile({ x: 2, y: 5 }); control.clickTile({ x: 2, y: 5 });
  control.beginSupport("drop"); control.clickTile({ x: 3, y: 5 }); control.confirmSupport();
  expect(control.state.units.lord.position).toEqual({ x: 3, y: 5 });
  expect(control.state.units.lord.carriedBy).toBeUndefined();
  expect(control.state.units.lord.hasActed).toBe(true);
  expect(control.mode).toBe("canto");
  control.clickTile({ x: 2, y: 5 }); control.execute({ type: "wait", unitId: "cavalier" });
  expect(control.mode).toBe("idle");
});

test("the browser Trade/Back sequence commits the original exchange and foot activation", () => {
  const control = createOriginalController(initial());
  control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 2, y: 5 });
  control.beginSupport("trade"); control.clickTile({ x: 1, y: 5 });
  control.chooseTradeSlot(3); control.chooseTradeSlot(1);
  const before = structuredClone(control.state);
  control.cancel(); expect(control.state).toEqual(before);
  control.chooseTradeSlot(1); control.confirmSupport();
  expect(control.state.units.lord.inventory).toContain("knight-vulnerary");
  expect(control.state.activation?.committed).toBe(true);
  control.cancel();
  expect(control.mode).toBe("idle");
  expect(control.state.units.knight.position).toEqual({ x: 2, y: 5 });
  expect(control.state.units.knight.hasActed).toBe(true);
  expect(control.state.rngState).toBe(7);
});

test("the browser Items sequence heals and consumes the original item exactly once", () => {
  const control = createOriginalController(initial());
  control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 2, y: 4 });
  control.execute({ type: "useItem", unitId: "knight", itemInstanceId: "knight-vulnerary" });
  expect(control.state.units.knight.stats.hp).toBe(24);
  expect(control.state.itemInstances["knight-vulnerary"].uses).toBe(2);
  expect(control.state.units.knight.hasActed).toBe(true);
  expect(control.state.rngState).toBe(7);
});
