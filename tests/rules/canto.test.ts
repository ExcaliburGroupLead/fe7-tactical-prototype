import { describe, expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { performAction, type GameAction } from "../../src/rules/actions";
import { attackableTilesFromReach, reachableTiles } from "../../src/rules/movement";

function cantoFixture() {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  state.units.cavalier.position = { x: 1, y: 5 };
  state.units.cavalier.stats.mov = 8;
  state.units.lord.position = { x: 3, y: 4 };
  state.itemInstances["cavalier-vulnerary"] = { id: "cavalier-vulnerary", definitionId: "vulnerary", uses: 3 };
  state.units.cavalier.inventory = ["cavalier-vulnerary"];
  return state;
}

function movedCavalier(factory = cantoFixture) {
  const control = new BattleController(factory);
  control.clickTile({ x: 1, y: 5 });
  control.clickTile({ x: 3, y: 5 });
  return control;
}

function rescue(control: BattleController) {
  control.execute({ type: "rescue", unitId: "cavalier", targetId: "lord" });
}

describe("FE7 observed mounted action continuation", () => {
  test("REF-RESCUE-02 / EXT-CANTO-02: Rescue keeps selection and exactly six movement points", () => {
    const control = movedCavalier();
    rescue(control);
    expect(control.mode).toBe("canto");
    expect(control.selectedId).toBe("cavalier");
    expect(control.state.units.cavalier.hasActed).toBe(false);
    expect(control.state.units.lord.carriedBy).toBe("cavalier");
    expect(reachableTiles(control.state, "cavalier").get("7,3")?.cost).toBe(6);
    expect(reachableTiles(control.state, "cavalier").has("7,2")).toBe(false);
    expect(attackableTilesFromReach(control.state, "cavalier").size).toBe(0);
  });

  test("EXT-CANTO-03: an over-budget destination is rejected without changing state", () => {
    const control = movedCavalier(); rescue(control);
    const before = structuredClone(control.state);
    expect(() => control.clickTile({ x: 7, y: 2 })).toThrow();
    expect(control.state).toEqual(before);
    expect(control.mode).toBe("canto");
  });

  test("EXT-CANTO-01/04: Back restores only the Canto preview, never the committed rescue", () => {
    const control = movedCavalier(); rescue(control);
    const before = structuredClone(control.state);
    control.cancel();
    expect(control.state).toEqual(before);
    expect(control.mode).toBe("canto");
    control.clickTile({ x: 7, y: 3 });
    expect(control.mode).toBe("canto-command");
    control.cancel();
    expect(control.state).toEqual(before);
    expect(control.mode).toBe("canto");
    expect(reachableTiles(control.state, "cavalier").get("7,3")?.cost).toBe(6);
  });

  test("EXT-CANTO-05: Wait finishes at the selected exact-budget destination", () => {
    const control = movedCavalier(); rescue(control);
    control.clickTile({ x: 7, y: 3 });
    control.execute({ type: "wait", unitId: "cavalier" });
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.position).toEqual({ x: 7, y: 3 });
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.activation).toBeUndefined();
  });

  test("EXT-CANTO-06: the forest cost spent before Rescue leaves four, not six", () => {
    const control = movedCavalier(() => {
      const state = cantoFixture(); state.map.tiles[5][3].terrainId = "forest"; return state;
    });
    rescue(control);
    expect(reachableTiles(control.state, "cavalier").get("7,5")?.cost).toBe(4);
    expect(reachableTiles(control.state, "cavalier").has("7,3")).toBe(false);
  });

  test("EXT-CANTO-07: Rescue at exhausted movement ends immediately", () => {
    const control = movedCavalier(() => {
      const state = cantoFixture(); state.units.cavalier.stats.mov = 2; return state;
    });
    rescue(control);
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.units.lord.carriedBy).toBe("cavalier");
  });

  test("EXT-CANTO-08: mounted healing-item use enters Canto after spending the use", () => {
    const control = movedCavalier();
    control.state.units.cavalier.stats.hp = 15;
    control.execute({ type: "useItem", unitId: "cavalier", itemInstanceId: "cavalier-vulnerary" });
    expect(control.mode).toBe("canto");
    expect(control.state.units.cavalier.stats.hp).toBe(25);
    expect(control.state.itemInstances["cavalier-vulnerary"].uses).toBe(2);
    expect(control.state.units.cavalier.hasActed).toBe(false);
  });

  test("EXT-CANTO-09: mounted Drop enters Canto but the passenger ends its action", () => {
    const control = movedCavalier(() => {
      const state = cantoFixture(); state.units.cavalier.rescuedUnitId = "lord";
      state.units.lord.carriedBy = "cavalier"; return state;
    });
    control.execute({ type: "drop", unitId: "cavalier", to: { x: 3, y: 4 } });
    expect(control.mode).toBe("canto");
    expect(control.state.units.cavalier.rescuedUnitId).toBeUndefined();
    expect(control.state.units.lord.carriedBy).toBeUndefined();
    expect(control.state.units.lord.hasActed).toBe(true);
  });

  test("EXT-TRADE-01/02: mounted Trade keeps commands until Back, then enters Canto", () => {
    const control = movedCavalier();
    control.execute({ type: "trade", unitId: "cavalier", targetId: "lord", unitSlot: 0, targetSlot: 1 });
    expect(control.mode).toBe("command");
    control.cancel();
    expect(control.mode).toBe("canto");
    expect(control.state.units.lord.inventory).toContain("cavalier-vulnerary");
    expect(control.state.units.cavalier.position).toEqual({ x: 3, y: 5 });
    expect(reachableTiles(control.state, "cavalier").get("7,3")?.cost).toBe(6);
  });

  test.each([
    { type: "rescue", unitId: "cavalier", targetId: "cleric" },
    { type: "drop", unitId: "cavalier", to: { x: 3, y: 4 } },
    { type: "trade", unitId: "cavalier", targetId: "cleric", unitSlot: 0, targetSlot: 0 },
    { type: "useItem", unitId: "cavalier", itemInstanceId: "cavalier-vulnerary" },
    { type: "equip", unitId: "cavalier", itemInstanceId: "cavalier-vulnerary" },
    { type: "attack", attackerId: "cavalier", defenderId: "bandit" }
  ] satisfies GameAction[])("Canto rejects another $type command atomically", (action) => {
    const control = movedCavalier(); rescue(control);
    const before = structuredClone(control.state);
    expect(() => performAction(control.state, action)).toThrow();
    expect(control.state).toEqual(before);
  });

  test("Canto prevents premature phase advance even when the rider is the last available unit", () => {
    const control = movedCavalier();
    for (const unit of Object.values(control.state.units)) if (unit.faction === "player" && unit.id !== "cavalier") unit.hasActed = true;
    rescue(control);
    expect(control.state.phase).toBe("player");
    expect(() => control.endPhase()).toThrow();
    control.execute({ type: "wait", unitId: "cavalier" });
    expect(control.state.phase).toBe("enemy");
  });

  test("EXT-RESCUE-01: foot Rescue still ends immediately", () => {
    const control = movedCavalier(() => {
      const state = cantoFixture(); state.units.cavalier.classId = "mercenary"; state.units.cavalier.stats.con = 10; return state;
    });
    rescue(control);
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
  });

  test("Wait never creates a new Canto activation", () => {
    const control = movedCavalier();
    control.execute({ type: "wait", unitId: "cavalier" });
    expect(control.mode).toBe("idle");
    expect(control.state.units.cavalier.hasActed).toBe(true);
    expect(control.state.activation).toBeUndefined();
  });

  test("restart during Canto removes the carrier relationship and restores the initial budget", () => {
    const control = movedCavalier(); rescue(control);
    control.restart();
    expect(control.mode).toBe("idle");
    expect(control.state).toEqual(cantoFixture());
  });
});
