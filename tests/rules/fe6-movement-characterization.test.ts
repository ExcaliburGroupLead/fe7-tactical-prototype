import { describe, expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { actionError, performAction } from "../../src/rules/actions";
import { movementCost, reachableTiles } from "../../src/rules/movement";
import { calculateAid, getEffectiveStats } from "../../src/rules/stats";
import type { Faction, GameState, Position } from "../../src/rules/types";

// Original synthetic fixtures, not cartridge maps. Pinned reference and
// limitations: docs/reference/fe6-movement-rescue.md.
function clearMap(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "plains";
  for (const unit of Object.values(state.units)) unit.defeated = true;
  place(state, "lord", 0, 0);
  place(state, "boss", state.map.width - 1, state.map.height - 1);
  return state;
}

function place(state: GameState, id: string, x: number, y: number): void {
  Object.assign(state.units[id], { defeated: false, position: { x, y } });
}

function corridor(faction: Faction): GameState {
  const state = clearMap();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = "wall";
  for (const x of [1, 2, 3]) state.map.tiles[1][x].terrainId = "plains";
  place(state, "knight", 1, 1);
  place(state, "bandit", 2, 1);
  state.units.bandit.faction = faction;
  return state;
}

function rescuePair(): GameState {
  const state = clearMap();
  place(state, "cavalier", 1, 1);
  place(state, "knight", 1, 2);
  return state;
}

const rescue = { type: "rescue", unitId: "cavalier", targetId: "knight" } as const;
const dropTile: Position = { x: 2, y: 1 };
const drop = { type: "drop", unitId: "cavalier", to: dropTile } as const;

function readyForDrop(state: GameState): void {
  // Same pair on a later active phase, modeling an already-established carry.
  state.units.cavalier.rescuedUnitId = "knight";
  state.units.knight.carriedBy = "cavalier";
  state.units.knight.position = { ...state.units.cavalier.position };
  state.units.knight.hasActed = false;
}

describe("Binding Blade movement and rescue: legacy characterization", () => {
  test.each(["player", "npc"] as const)("%s occupancy permits traversal, not stopping", faction => {
    const state = corridor(faction);
    const reach = reachableTiles(state, "knight");
    expect(reach.has("2,1")).toBe(false);
    expect(reach.get("3,1")).toMatchObject({ cost: 2, path: [{ x: 2, y: 1 }, { x: 3, y: 1 }] });
    expect(actionError(state, { type: "move", unitId: "knight", to: { x: 2, y: 1 } })).toBeTruthy();
  });

  test("opposing occupancy blocks the route", () => {
    const reach = reachableTiles(corridor("enemy"), "knight");
    expect(reach.has("2,1")).toBe(false);
    expect(reach.has("3,1")).toBe(false);
  });

  test("entering terrain pays the moving class cost; an impassable tile is not selectable", () => {
    const state = corridor("npc");
    state.units.bandit.defeated = true;
    state.map.tiles[1][2].terrainId = "mountain";
    state.units.knight.stats.mov = 5;
    expect(reachableTiles(state, "knight").get("3,1")).toMatchObject({ cost: 5 });
    state.units.knight.classId = "cavalier";
    expect(reachableTiles(state, "knight").has("3,1")).toBe(false);
    state.units.knight.classId = "pegasus";
    expect(reachableTiles(state, "knight").get("3,1")).toMatchObject({ cost: 2 });
  });

  test("Aid equals Constitution at the legal rescue boundary; a carried unit is not selectable", () => {
    const state = rescuePair();
    const aid = calculateAid(state, "cavalier");
    expect(aid).toBe(15);
    state.units.knight.stats.con = aid + 1;
    expect(actionError(state, rescue)).toBeTruthy();
    state.units.knight.stats.con = aid;
    expect(actionError(state, rescue)).toBeUndefined();
    const moveBefore = getEffectiveStats(state, "cavalier").mov;
    performAction(state, rescue);
    expect(reachableTiles(state, "knight").size).toBe(0);
    expect(getEffectiveStats(state, "cavalier").mov).toBe(moveBefore);
  });

  test("drop checks the passenger's class, occupancy and same-phase action lock", () => {
    const state = rescuePair();
    readyForDrop(state);
    state.units.cavalier.classId = "pegasus";
    state.units.knight.classId = "cavalier";
    state.map.tiles[dropTile.y][dropTile.x].terrainId = "mountain";
    expect(movementCost(state, state.units.cavalier, dropTile)).toBe(1);
    expect(actionError(state, drop)).toBe("Passenger cannot occupy this terrain");
    state.units.knight.classId = "mercenary";
    place(state, "bandit", dropTile.x, dropTile.y);
    expect(actionError(state, drop)).toBe("Invalid drop destination");
    state.units.bandit.defeated = true;
    // A drop needs positive terrain access, not enough budget to walk there.
    state.units.knight.stats.mov = 0;
    expect(actionError(state, drop)).toBeUndefined();
    performAction(state, drop);
    expect(state.units.knight).toMatchObject({ position: dropTile, hasActed: true });
    expect(state.units.knight.carriedBy).toBeUndefined();
  });

  test("documents legacy rescue of a Berserk ally, which FE6's Rescue target list excludes", () => {
    const state = rescuePair();
    state.units.knight.statuses = [{ type: "berserk", turns: 1 }];
    expect(actionError(state, rescue)).toBeUndefined();
  });

  test("documents legacy weather-sensitive drop, unlike FE6's base class passability predicate", () => {
    const state = rescuePair();
    readyForDrop(state);
    state.map.tiles[dropTile.y][dropTile.x].terrainId = "mountain";
    expect(state.terrain.mountain.costs.foot).toBeGreaterThan(0);
    expect(actionError(state, drop)).toBeUndefined();
    state.terrain.mountain.weatherCosts = { snow: {} };
    state.weather = "snow";
    expect(actionError(state, drop)).toBe("Passenger cannot occupy this terrain");
  });
});
