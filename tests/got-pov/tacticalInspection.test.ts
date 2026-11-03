import { describe, expect, test } from "vitest";
import { createBattle, reachableTiles } from "../../src/got-pov/battle";
import { encounter } from "../../src/got-pov/catalog";
import { attackRangeTiles, enemyThreatTiles, inspectUnit, movementRangeTiles } from "../../src/got-pov/tacticalInspection";
import type { BattleState, BattleUnit, Point } from "../../src/got-pov/types";

function unit(id: string, team: "player" | "enemy", x: number, y: number, overrides: Partial<BattleUnit> = {}): BattleUnit {
  return {
    id, name: id, classId: "soldier", team, position: { x, y }, hp: 20, maxHp: 20,
    power: 9, guard: 3, movement: 4, minRange: 1, maxRange: 1,
    healingPower: 0, healingCharges: 0, moved: false, acted: false, ...overrides
  };
}

const includes = (points: Point[], x: number, y: number) => points.some(point => point.x === x && point.y === y);
function board(units: BattleUnit[]): BattleState { return createBattle("inspection", units); }

describe("tactical inspection and possible weapon reach", () => {
  test("inspection exposes stats without exposing a mutable live unit", () => {
    const state = board([unit("guard", "player", 1, 4), unit("foe", "enemy", 5, 4)]);
    const before = structuredClone(state);
    const inspected = inspectUnit(state, "foe")!;
    expect(inspected).toMatchObject({ hp: 20, maxHp: 20, power: 9, guard: 3, movement: 4, minRange: 1, maxRange: 1 });
    inspected.hp = 1;
    inspected.position.x = 0;
    expect(state).toEqual(before);
    expect(inspectUnit(state, "missing")).toBeUndefined();
  });

  test("enemy inspection uses actual weighted routes even during player phase or after acting", () => {
    const state = board([
      unit("guard", "player", 0, 4),
      unit("foe", "enemy", 1, 4, { movement: 1, acted: true, moved: true }),
      unit("ally", "enemy", 1, 5)
    ]);
    const before = structuredClone(state);
    const range = movementRangeTiles(state, encounter, "foe");
    expect(includes(range, 1, 3)).toBe(true);
    expect(includes(range, 2, 4)).toBe(false); // Forest costs two.
    expect(includes(range, 0, 4)).toBe(false); // Opposing unit blocks movement.
    expect(includes(range, 1, 5)).toBe(false); // Ally cannot be an endpoint.
    state.units[1].movement = 2;
    const expanded = movementRangeTiles(state, encounter, "foe");
    expect(includes(expanded, 2, 4)).toBe(true);
    expect(includes(expanded, 1, 6)).toBe(true); // Passage through same-team ally.
    expect(includes(expanded, 2, 1)).toBe(false); // Wall.
    state.units[1].movement = 1;
    expect(state).toEqual(before);
  });

  test("player next-activation movement matches canonical routes without changing spent flags", () => {
    const state = board([unit("guard", "player", 1, 4), unit("foe", "enemy", 5, 4)]);
    const expected = reachableTiles(state, "guard");
    state.units[0].acted = true;
    state.units[0].moved = true;
    state.phase = "enemy";
    const before = structuredClone(state);
    expect(movementRangeTiles(state, encounter, "guard")).toEqual(expected);
    expect(state).toEqual(before);
  });

  test("stationary bow inspection preserves its minimum-range gap and attackable occupied targets", () => {
    const state = board([
      unit("guard", "player", 3, 5),
      unit("foe-bow", "enemy", 2, 5, { classId: "archer", minRange: 2, maxRange: 3 })
    ]);
    const range = attackRangeTiles(state, encounter, "foe-bow", { includeMovement: false });
    expect(includes(range, 2, 5)).toBe(false);
    expect(includes(range, 3, 5)).toBe(false);
    expect(includes(range, 4, 5)).toBe(true);
    expect(includes(range, 5, 5)).toBe(true);
    expect(includes(range, 6, 5)).toBe(false);
    state.units[0].position = { x: 4, y: 5 };
    expect(includes(attackRangeTiles(state, encounter, "foe-bow", { stationary: true }), 4, 5)).toBe(true);
  });

  test("weapon reach uses current no-line-of-sight rules without marking wall terrain", () => {
    const state = board([
      unit("guard", "player", 7, 6),
      unit("foe-bow", "enemy", 2, 2, { classId: "archer", minRange: 2, maxRange: 3 })
    ]);
    const range = attackRangeTiles(state, encounter, "foe-bow", { includeMovement: false });
    expect(includes(range, 4, 2)).toBe(true); // The wall at D3 does not stop a shot beyond it.
    expect(includes(range, 3, 1)).toBe(false); // D2 is itself a wall.
    expect(range.every(point => point.x >= 0 && point.x < encounter.width && point.y >= 0 && point.y < encounter.height)).toBe(true);
  });

  test("threat combines enemies once, respects stationary captain AI and excludes fallen enemies", () => {
    const state = board([
      unit("guard", "player", 0, 6),
      unit("foe-leader", "enemy", 6, 1, { movement: 3 }),
      unit("foe-scout", "enemy", 5, 4, { movement: 1 }),
      unit("fallen", "enemy", 0, 0, { hp: 0, maxRange: 3 })
    ]);
    const captain = enemyThreatTiles(state, encounter, "foe-leader");
    expect(includes(captain, 6, 2)).toBe(true);
    expect(includes(captain, 6, 3)).toBe(false);
    expect(includes(attackRangeTiles(state, encounter, "foe-leader"), 6, 3)).toBe(true); // Generic weapon reach differs from stationary AI policy.
    const all = enemyThreatTiles(state, encounter);
    expect(includes(all, 5, 6)).toBe(true);
    expect(includes(all, 0, 1)).toBe(false);
    expect(new Set(all.map(point => `${point.x},${point.y}`)).size).toBe(all.length);
    expect(enemyThreatTiles(state, encounter, "guard")).toEqual([]);
    expect(enemyThreatTiles(state, encounter, "missing")).toEqual([]);
  });

  test("queries are detached and never mutate state, including after defeat", () => {
    const state = board([unit("guard", "player", 1, 4), unit("foe", "enemy", 5, 4)]);
    const before = structuredClone(state);
    const movement = movementRangeTiles(state, encounter, "foe");
    movement[0].x = 99;
    const attacks = attackRangeTiles(state, encounter, "foe");
    attacks[0].x = 99;
    const threats = enemyThreatTiles(state, encounter);
    threats[0].y = 99;
    expect(state).toEqual(before);
    state.units[0].hp = 0;
    state.outcome = "defeat";
    expect(movementRangeTiles(state, encounter, "foe")).toEqual([]);
    expect(attackRangeTiles(state, encounter, "foe")).toEqual([]);
    expect(enemyThreatTiles(state, encounter)).toEqual([]);
    expect(inspectUnit(state, "guard")?.hp).toBe(0);
  });

  test("unknown/dead units have no range and mismatched map definitions are rejected", () => {
    const state = board([unit("guard", "player", 1, 4), unit("foe", "enemy", 5, 4, { hp: 0 })]);
    expect(movementRangeTiles(state, encounter, "missing")).toEqual([]);
    expect(attackRangeTiles(state, encounter, "foe")).toEqual([]);
    expect(enemyThreatTiles(state, encounter)).toEqual([]);
    expect(() => movementRangeTiles(state, { ...encounter, id: "other-map" }, "guard")).toThrow(/does not match/);
    expect(() => attackRangeTiles(state, { ...encounter, id: "other-map" }, "guard")).toThrow(/does not match/);
    expect(() => enemyThreatTiles(state, { ...encounter, id: "other-map" })).toThrow(/does not match/);
  });
});
