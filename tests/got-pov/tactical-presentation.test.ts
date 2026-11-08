import { describe, expect, it } from "vitest";
import { createPovState, startEncounter } from "../../src/got-pov/campaign";
import { reachableTiles } from "../../src/got-pov/battle";
import { getEncounter, playerIds } from "../../src/got-pov/catalog";
import { previewWalkDuration, previewWalkPath } from "../../src/got-pov/tacticalPresentation";

describe("reversible tactical movement presentation", () => {
  it("shows valid adjacent route steps for every reachable starting destination without changing state", () => {
    const state = startEncounter(createPovState("fixed", "exchange"));
    const before = structuredClone(state);
    const map = getEncounter(state.battle.encounterId);
    for (const id of playerIds) {
      const unit = state.battle.units.find(candidate => candidate.id === id)!;
      for (const destination of reachableTiles(state.battle, id)) {
        const path = previewWalkPath(state.battle, id, destination);
        expect(path[0]).toEqual(unit.position);
        expect(path.at(-1)).toEqual(destination);
        let cost = 0;
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
          expect(map.tiles[b.y][b.x]).not.toBe("wall");
          expect(state.battle.units.some(other => other.hp > 0 && other.team === "enemy" && other.position.x === b.x && other.position.y === b.y)).toBe(false);
          cost += map.tiles[b.y][b.x] === "forest" ? 2 : 1;
        }
        expect(cost).toBeLessThanOrEqual(unit.movement);
        expect([...path].reverse().at(-1)).toEqual(unit.position);
      }
    }
    expect(state).toEqual(before);
  });
  it("uses rule validation rather than animating to a blocked, occupied or out-of-range tile", () => {
    const state = startEncounter(createPovState("fixed", "exchange"));
    for (const destination of [{ x: 5, y: 4 }, { x: -1, y: 4 }, { x: 7, y: 0 }])
      expect(() => previewWalkPath(state.battle, "guard", destination)).toThrow();
    expect(previewWalkPath(state.battle, "missing", { x: 1, y: 4 })).toEqual([]);
  });
  it("keeps walks short and treats a current-square choice as no movement", () => {
    const state = startEncounter(createPovState("fixed", "exchange"));
    const path = previewWalkPath(state.battle, "guard", { x: 1, y: 4 });
    expect(path).toEqual([{ x: 1, y: 4 }]);
    expect(previewWalkDuration(path)).toBe(0);
    expect(previewWalkDuration(Array.from({ length: 6 }, (_, x) => ({ x, y: 0 })))).toBe(350);
    expect(previewWalkDuration(Array.from({ length: 20 }, (_, x) => ({ x, y: 0 })))).toBe(420);
  });
});
