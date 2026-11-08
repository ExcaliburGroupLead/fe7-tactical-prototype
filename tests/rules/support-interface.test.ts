import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { reachableTiles } from "../../src/rules/movement";
import { canControl, isOnMap } from "../../src/rules/stats";

function supportFixture() {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  state.units.cavalier.position = { x: 1, y: 5 };
  state.units.cavalier.stats.mov = 8;
  state.units.lord.position = { x: 3, y: 4 };
  state.itemInstances["rider-sword"] = { id: "rider-sword", definitionId: "ironSword", uses: 46 };
  state.itemInstances["rider-vulnerary"] = { id: "rider-vulnerary", definitionId: "vulnerary", uses: 3 };
  state.units.cavalier.inventory = ["rider-sword", "rider-vulnerary"];
  state.units.cavalier.equippedItemId = "rider-sword";
  return state;
}

function movedRider(factory = supportFixture) {
  const control = new BattleController(factory);
  control.clickTile({ x: 1, y: 5 });
  control.clickTile({ x: 3, y: 5 });
  return control;
}

function prepareTrade(control: BattleController, ownSlot = 1, otherSlot = 1) {
  control.beginSupport("trade");
  control.clickTile({ x: 3, y: 4 });
  control.chooseTradeSlot(ownSlot);
  control.chooseTradeSlot(otherSlot);
}

describe("support command interaction", () => {
  test("abandoning a Trade confirmation unwinds menus without committing movement or items", () => {
    const control = movedRider();
    const moved = structuredClone(control.state);
    prepareTrade(control);
    expect(control.mode).toBe("trade-confirm");
    expect(control.state).toEqual(moved);
    control.cancel();
    expect(control.mode).toBe("trade-other");
    expect(control.tradeTargetSlot).toBeUndefined();
    control.cancel();
    expect(control.mode).toBe("trade-own");
    expect(control.tradeUnitSlot).toBeUndefined();
    control.cancel();
    expect(control.mode).toBe("trade-target");
    expect(control.targetId).toBeUndefined();
    control.cancel();
    expect(control.mode).toBe("command");
    expect(control.state).toEqual(moved);
    control.cancel();
    expect(control.mode).toBe("move");
    expect(control.state.units.cavalier.position).toEqual({ x: 1, y: 5 });
    expect(control.state.units.cavalier.inventory).toEqual(["rider-sword", "rider-vulnerary"]);
    expect(control.state.activation).toBeUndefined();
  });

  test("EXT-TRADE-01/02: confirming one exchange keeps commands and Back enters committed Canto", () => {
    const control = movedRider();
    prepareTrade(control);
    control.confirmSupport();
    expect(control.mode).toBe("command");
    expect(control.state.units.lord.inventory).toEqual(["lord-iron-sword", "rider-vulnerary"]);
    expect(control.state.units.cavalier.inventory).toEqual(["rider-sword"]);
    expect(control.state.units.cavalier.hasActed).toBe(false);
    expect(control.targetId).toBeUndefined();
    expect(control.tradeUnitSlot).toBeUndefined();
    expect(control.tradeTargetSlot).toBeUndefined();
    // Repeated/multi-partner Trade is outside the observed prototype scope.
    expect(control.alliedTargets("trade")).toEqual([]);
    expect(() => control.beginSupport("trade")).toThrow();
    expect(control.mode).toBe("command");
    control.cancel();
    expect(control.mode).toBe("canto");
    expect(control.state.units.cavalier.position).toEqual({ x: 3, y: 5 });
    expect(reachableTiles(control.state, "cavalier").get("7,3")?.cost).toBe(6);
    expect(control.state.units.lord.inventory).toContain("rider-vulnerary");
  });

  test("REF-FLOW-04: foot Trade confirmation and Back end the unit without rollback", () => {
    const control = movedRider(() => {
      const state = supportFixture();
      state.units.cavalier.classId = "mercenary";
      return state;
    });
    prepareTrade(control);
    control.confirmSupport();
    control.cancel();
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.units.cavalier.position).toEqual({ x: 3, y: 5 });
    expect(control.state.units.lord.inventory).toContain("rider-vulnerary");
  });

  test("Trade lists occupied plus one empty slot and rejects empty-to-empty selection atomically", () => {
    const control = movedRider();
    expect(control.inventorySlots("cavalier")).toEqual([0, 1, 2]);
    expect(control.inventorySlots("lord")).toEqual([0, 1]);
    control.beginSupport("trade");
    control.clickTile({ x: 3, y: 4 });
    control.chooseTradeSlot(2);
    const before = structuredClone(control.state);
    expect(() => control.chooseTradeSlot(1)).toThrow();
    expect(control.mode).toBe("trade-other");
    expect(control.tradeUnitSlot).toBe(2);
    expect(control.tradeTargetSlot).toBeUndefined();
    expect(control.state).toEqual(before);
    expect(() => control.chooseTradeSlot(5)).toThrow();
    control.chooseTradeSlot(0);
    control.confirmSupport();
    expect(control.state.units.cavalier.inventory).toEqual(["rider-sword", "rider-vulnerary", "lord-iron-sword"]);
    expect(control.state.units.lord.inventory).toEqual([]);
    expect(control.inventorySlots("lord")).toEqual([0]);
    const full = movedRider();
    full.state.units.lord.inventory = ["a", "b", "c", "d", "e"];
    expect(full.inventorySlots("lord")).toEqual([0, 1, 2, 3, 4]);
  });

  test("Rescue offers only eligible adjacent allies and rejects an invalid selection before mutation", () => {
    const control = movedRider();
    expect(control.alliedTargets("rescue")).toEqual(["lord"]);
    control.beginSupport("rescue");
    const before = structuredClone(control.state);
    expect(() => control.clickTile(control.state.units.bandit.position)).toThrow();
    expect(control.mode).toBe("rescue-target");
    expect(control.targetId).toBeUndefined();
    expect(control.state).toEqual(before);
    control.state.units.lord.stats.con = 16;
    expect(control.alliedTargets("rescue")).toEqual([]);
    control.state.units.lord.stats.con = 15;
    expect(control.alliedTargets("rescue")).toEqual(["lord"]);
    control.state.units.lord.hidden = true;
    expect(control.alliedTargets("rescue")).toEqual([]);
  });

  test("Rescue commits only on confirmation, keeps the rider selected and preserves Canto Back/Wait", () => {
    const control = movedRider();
    const before = structuredClone(control.state);
    control.beginSupport("rescue");
    control.clickTile({ x: 3, y: 4 });
    expect(control.mode).toBe("rescue-confirm");
    expect(control.state).toEqual(before);
    control.cancel();
    expect(control.mode).toBe("rescue-target");
    control.clickTile({ x: 3, y: 4 });
    control.confirmSupport();
    expect(control.mode).toBe("canto");
    expect(control.selectedId).toBe("cavalier");
    expect(isOnMap(control.state.units.lord)).toBe(false);
    expect(canControl(control.state.units.lord)).toBe(false);
    const committed = structuredClone(control.state);
    control.clickTile({ x: 7, y: 3 });
    control.cancel();
    expect(control.mode).toBe("canto");
    expect(control.state).toEqual(committed);
    expect(() => control.endPhase()).toThrow();
    expect(() => control.beginSupport("drop")).toThrow();
    control.clickTile({ x: 7, y: 3 });
    control.execute({ type: "wait", unitId: "cavalier" });
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.units.lord.carriedBy).toBe("cavalier");
  });

  test("Drop filters occupied and impassable destinations, confirms the passenger and starts Canto", () => {
    const control = movedRider(() => {
      const state = supportFixture();
      state.units.cavalier.rescuedUnitId = "lord";
      state.units.lord.carriedBy = "cavalier";
      state.units.cleric.position = { x: 2, y: 5 };
      state.map.tiles[5][4].terrainId = "wall";
      return state;
    });
    expect(control.dropTargets()).toEqual(expect.arrayContaining([{ x: 3, y: 4 }, { x: 3, y: 6 }]));
    expect(control.dropTargets()).toHaveLength(2);
    control.beginSupport("drop");
    const before = structuredClone(control.state);
    expect(() => control.clickTile({ x: 4, y: 5 })).toThrow();
    expect(control.state).toEqual(before);
    expect(control.dropPosition).toBeUndefined();
    control.clickTile({ x: 3, y: 4 });
    expect(control.mode).toBe("drop-confirm");
    expect(control.state).toEqual(before);
    control.cancel();
    expect(control.mode).toBe("drop-target");
    expect(control.dropPosition).toBeUndefined();
    control.clickTile({ x: 3, y: 6 });
    control.confirmSupport();
    expect(control.mode).toBe("canto");
    expect(control.state.units.lord.position).toEqual({ x: 3, y: 6 });
    expect(control.state.units.lord.carriedBy).toBeUndefined();
    expect(control.state.units.lord.hasActed).toBe(true);
    expect(control.state.units.cavalier.rescuedUnitId).toBeUndefined();
    expect(control.dropPosition).toBeUndefined();
    expect(control.targetId).toBeUndefined();
  });

  test("exhausted Rescue ends immediately and restart clears a pending support selection", () => {
    const control = movedRider(() => {
      const state = supportFixture();
      state.units.cavalier.stats.mov = 2;
      return state;
    });
    control.beginSupport("rescue");
    control.clickTile({ x: 3, y: 4 });
    control.confirmSupport();
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.activation).toBeUndefined();
    const pending = movedRider();
    prepareTrade(pending);
    pending.restart();
    expect(pending.state).toEqual(supportFixture());
    expect(pending.mode).toBe("idle");
    expect(pending.targetId).toBeUndefined();
    expect(pending.tradeUnitSlot).toBeUndefined();
    expect(pending.tradeTargetSlot).toBeUndefined();
    expect(pending.dropPosition).toBeUndefined();
  });

  test("a confirmation invalidated by the current state cannot partially change inventory or mode", () => {
    const control = movedRider();
    prepareTrade(control);
    control.state.units.lord.position = { x: 7, y: 0 };
    const before = structuredClone(control.state);
    expect(() => control.confirmSupport()).toThrow();
    expect(control.state).toEqual(before);
    expect(control.mode).toBe("trade-confirm");
    expect(control.tradeUnitSlot).toBe(1);
    expect(control.tradeTargetSlot).toBe(1);
  });
});
