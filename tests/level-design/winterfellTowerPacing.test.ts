import { describe, expect, it } from "vitest";
import { BattleController } from "../../src/battleController";
import {
  acknowledgeTacticalTowerExchange,
  createTacticalTowerScenario,
  tacticalTowerHistory,
  tacticalTowerMode
} from "../../src/got-secrets/tacticalTower";
import { reachableTiles } from "../../src/rules/movement";
import { evaluateObjective } from "../../src/rules/objectives";
import { positionKey } from "../../src/rules/stats";
import type { GameState, Position } from "../../src/rules/types";

const p = (x: number, y: number): Position => ({ x, y });
const baseRoute = [p(5,5), p(4,3), p(1,1), p(6,1), p(6,0)];
const handholdRoute = [p(3,3), p(2,1), p(6,0)];
const handhold = p(3,4);

function oneHandholdGreybox() {
  const state = createTacticalTowerScenario();
  // Test-only one-cell layout edit. Never used by the chapter or persisted.
  expect(state.map.tiles[handhold.y][handhold.x].terrainId).toBe("wall");
  state.map.tiles[handhold.y][handhold.x] = { terrainId: "plains" };
  return state;
}

function shortestWalk(factory: () => GameState) {
  const template = factory();
  if (template.objective.type !== "seize") throw new Error("Expected the tower's window objective");
  const target = positionKey(template.objective.tile);
  const frontier = [{ point: template.units.bran.position, turns: 0, totalCost: 0 }];
  const seen = new Set();
  while (frontier.length) {
    frontier.sort((a,b) => a.turns - b.turns || a.totalCost - b.totalCost);
    const { point, turns, totalCost } = frontier.shift()!;
    const key = positionKey(point);
    if (key === target) return { turns, totalCost };
    if (seen.has(key)) continue;
    seen.add(key);
    const scenario = factory();
    scenario.units.bran.position = point;
    for (const [nextKey, tile] of reachableTiles(scenario, "bran"))
      if (!seen.has(nextKey) && tile.canStop) frontier.push({ point: tile.position, turns: turns + 1, totalCost: totalCost + tile.cost });
  }
  throw new Error("Window is unreachable");
}

describe("Winterfell Secrets tactical tower pacing", () => {
  it("changes only one terrain tile in the reversible handhold greybox", () => {
    const base = createTacticalTowerScenario(), variant = oneHandholdGreybox();
    const expected = structuredClone(base);
    expected.map.tiles[4][3].terrainId = "plains";
    expect(variant).toEqual(expected);
    expect(base.units.bran.inventory).toEqual([]);
    expect(Object.keys(base.units)).toEqual(["bran"]);
    expect(base.units.bran.stats.mov).toBe(5);
    expect(base.requiredUnitIds).toEqual(["bran"]);
    expect(base.objective).toEqual({ type: "seize", tile: p(6,0) });
  });

  it("measures a minimum of 5 turns/21 movement points vs 3 turns/15", () => {
    expect(shortestWalk(createTacticalTowerScenario)).toEqual({ turns: 5, totalCost: 21 });
    expect(shortestWalk(oneHandholdGreybox)).toEqual({ turns: 3, totalCost: 15 });
  });

  for (const { name, factory, route, steps } of [
    { name: "frozen base", factory: createTacticalTowerScenario, route: baseRoute, steps: 21 },
    { name: "one-handhold variant", factory: oneHandholdGreybox, route: handholdRoute, steps: 15 },
    { name: "original route retained by variant", factory: oneHandholdGreybox, route: baseRoute, steps: 21 }
  ]) {
    it(`${name} reaches and explicitly listens, advancing through all three exchanges once`, () => {
      const board = new BattleController(factory);
      let events = { heard: 0 }, totalCost = 0;
      expect(tacticalTowerMode(board.state, events)).toBe("climb");
      expect(() => acknowledgeTacticalTowerExchange(board.state, events, 0)).toThrow();
      for (const [index, to] of route.entries()) {
        board.clickTile(board.state.units.bran.position);
        const cost = reachableTiles(board.state, "bran").get(positionKey(to))?.cost;
        expect(cost).toBeDefined();
        totalCost += cost!;
        board.clickTile(to);
        expect(evaluateObjective(board.state)).toEqual({});
        expect(board.state.turn).toBe(index + 1);
        if (index < route.length - 1) board.execute({ type: "wait", unitId: "bran" });
      }
      expect(totalCost).toBe(steps);
      expect(tacticalTowerMode(board.state, events)).toBe("climb");
      expect(board.execute({ type: "seize", unitId: "bran" })).toMatchObject({ kind: "objective", victory: "seize" });
      const completedBattle = structuredClone(board.state);
      expect(tacticalTowerMode(board.state, events)).toBe("listening");
      for (const index of [0,1,2]) {
        events = acknowledgeTacticalTowerExchange(board.state, events, index);
        expect(events.heard).toBe(index + 1);
        expect(() => acknowledgeTacticalTowerExchange(board.state, events, index)).toThrow();
      }
      expect(tacticalTowerMode(board.state, events)).toBe("complete");
      expect(tacticalTowerHistory(events)).toHaveLength(3);
      expect(board.state).toEqual(completedBattle);
    });
  }
});
