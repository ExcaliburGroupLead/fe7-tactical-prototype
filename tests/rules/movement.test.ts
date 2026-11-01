import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { attackableTilesFromReach, reachableTiles, resolveMovementPath } from "../../src/rules/movement";

describe("grid movement and targeting", () => {
  test("terrain costs differ by movement type and enemies block paths", () => {
    const state = createReferenceScenario();
    state.units.knight.position = { x: 1, y: 1 };
    state.units.cavalier.position = { x: 1, y: 1 };
    state.units.bandit.position = { x: 2, y: 1 };

    const infantryReach = reachableTiles(state, "knight");
    const cavalryReach = reachableTiles(state, "cavalier");

    expect(infantryReach.get("1,2")?.cost).toBe(2);
    expect(cavalryReach.get("1,2")?.cost).toBe(3);
    expect(infantryReach.has("2,1")).toBe(false);
  });

  test("fliers ignore most terrain cost but still cannot pass closed walls", () => {
    const state = createReferenceScenario();
    state.units.flier.position = { x: 0, y: 3 };

    const reach = reachableTiles(state, "flier");

    expect(reach.get("0,4")?.cost).toBe(1);
    expect(reach.has("4,2")).toBe(false);
  });

  test("attack overlays include tiles reachable after movement plus weapon range", () => {
    const state = createReferenceScenario();
    state.units.archer.position = { x: 1, y: 1 };
    state.units.archer.equippedItemId = "archer-iron-bow";

    const attackTiles = attackableTilesFromReach(state, "archer");

    expect(attackTiles.has("1,6")).toBe(true);
    expect(attackTiles.has("1,1")).toBe(false);
  });

  test("hidden enemies in fog stop movement on the occupied tile", () => {
    const state = createReferenceScenario();
    state.fogOfWar = true;
    state.units.bandit.hidden = true;
    state.units.bandit.position = { x: 3, y: 1 };

    const result = resolveMovementPath(state, "knight", [
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 4, y: 1 }
    ]);

    expect(result.stoppedByHiddenEnemyId).toBe("bandit");
    expect(result.finalPosition).toEqual({ x: 2, y: 1 });
  });
});
