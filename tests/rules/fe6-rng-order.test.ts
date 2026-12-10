import { expect, test } from "vitest";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { forecastCombat, resolveCombatDetailed } from "../../src/rules/combat";

const firstStrike = (hit: number, crit: number, samples: number[]) => {
  const state = createReferenceScenario();
  const attacker = state.units.archer;
  const defender = state.units.knight;
  attacker.position = { x: 3, y: 1 };
  defender.position = { x: 1, y: 1 };
  state.map.tiles[1][1].terrainId = "plains";
  const bow = state.itemDefinitions.ironBow;
  if (bow.itemType !== "weapon") throw new Error("expected weapon fixture");
  state.itemDefinitions.ironBow = { ...bow, hit, crit, weight: 0 };
  Object.assign(attacker.stats, { skl: 0, lck: 0, spd: 0 });
  Object.assign(defender.stats, { lck: 0, spd: 0 });
  const calls: number[] = [];
  const before = structuredClone(state);
  const forecast = forecastCombat(state, "archer", "knight");
  expect(state).toEqual(before);
  expect(forecast.attacker).toMatchObject({ hit, crit, followUp: false });
  expect(forecast.defender.canCounter).toBe(false);
  const result = resolveCombatDetailed(state, "archer", "knight", {
    nextInt: max => {
      expect(max).toBe(100);
      const sample = samples[calls.length];
      if (sample === undefined) throw new Error("unexpected extra random draw");
      calls.push(sample);
      return sample;
    }
  });
  expect(result.forecast).toEqual(forecast);
  expect(result.rounds).toHaveLength(1);
  return { calls, strike: result.rounds[0] };
};

test("ordinary miss consumes two hit samples and skips crit", () => {
  const { calls, strike } = firstStrike(50, 20, [49, 51]);
  expect(calls).toEqual([49, 51]);
  expect(strike).toMatchObject({ hit: false, critical: false, damage: 0 });
});

test("ordinary hit consumes two hit samples followed by one crit sample", () => {
  const { calls, strike } = firstStrike(50, 20, [49, 50, 19]);
  expect(calls).toEqual([49, 50, 19]);
  expect(strike).toMatchObject({ hit: true, critical: true });
});

test("legacy zero/100 hit and crit sanitize draws differently from FE6", () => {
  const never = firstStrike(0, 20, []);
  expect(never.calls).toEqual([]);
  expect(never.strike).toMatchObject({ hit: false, critical: false });
  const guaranteed = firstStrike(100, 100, []);
  expect(guaranteed.calls).toEqual([]);
  expect(guaranteed.strike).toMatchObject({ hit: true, critical: true });
  const noCrit = firstStrike(50, 0, [0, 0]);
  expect(noCrit.calls).toEqual([0, 0]);
  expect(noCrit.strike).toMatchObject({ hit: true, critical: false });
});
