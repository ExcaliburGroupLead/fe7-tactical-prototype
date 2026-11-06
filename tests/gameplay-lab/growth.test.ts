import { describe, expect, test, vi } from "vitest";
import { MAX_GROWTH_LEVELS, simulateGrowth, type GrowthMode, type GrowthProfile } from "../../src/gameplay-lab/growth";

function profile(): GrowthProfile {
  return {
    startingStats: { vitality: 20, power: 6, agility: 4 },
    rates: { vitality: 80, power: 50, agility: 25 },
    caps: { vitality: 100, power: 100, agility: 100 }
  };
}

describe("experimental growth comparison", () => {
  test("fixed growth rounds cumulative expected gains from the same starting origin", () => {
    const source: GrowthProfile = { startingStats: { power: 6 }, rates: { power: 25 }, caps: { power: 20 } };
    expect(simulateGrowth(source, 3, "fixed", 0).gains).toEqual({ power: 0 });
    const four = simulateGrowth(source, 4, "fixed", 0);
    expect(four.stats).toEqual({ power: 7 });
    expect(four.steps.map((step) => step.gains.power)).toEqual([0, 0, 0, 1]);
    expect(simulateGrowth(source, 7, "fixed", 0).gains.power).toBe(1);
    expect(simulateGrowth(source, 8, "fixed", 0).gains.power).toBe(2);
    expect(simulateGrowth(source, 8, "fixed", 33).stats).toEqual(simulateGrowth(source, 8, "fixed", 99).stats);
  });

  test.each<GrowthMode>(["fixed", "seeded-random"])("%s handles zero/full rates and clamps gains at each cap", (mode) => {
    const source = { startingStats: { never: 3, always: 8 }, rates: { never: 0, always: 100 }, caps: { never: 20, always: 10 } };
    const result = simulateGrowth(source, 5, mode, 0);
    expect(result.stats).toEqual({ always: 10, never: 3 });
    expect(result.gains).toEqual({ always: 2, never: 0 });
    expect(result.steps.map((step) => step.gains.always)).toEqual([1, 1, 0, 0, 0]);
    expect(result.steps.every((step) => step.gains.never === 0)).toBe(true);
  });

  test("seeded outcomes reproduce exactly and preserve every shorter simulation prefix", () => {
    const source = profile();
    const short = simulateGrowth(source, 30, "seeded-random", 42);
    const long = simulateGrowth(source, 60, "seeded-random", 42);
    expect(simulateGrowth(source, 30, "seeded-random", 42)).toEqual(short);
    expect(long.steps.slice(0, 30)).toEqual(short.steps);
    expect(long.steps[29].stats).toEqual(short.stats);
    expect(simulateGrowth(source, 60, "seeded-random", 43).stats).not.toEqual(long.stats);
    for (const step of long.steps) for (const [stat, gained] of Object.entries(step.gains)) {
      expect([0, 1]).toContain(gained);
      expect(step.stats[stat]).toBeLessThanOrEqual(source.caps[stat]);
      expect(step.stats[stat]).toBeGreaterThanOrEqual(source.startingStats[stat]);
    }
  });

  test("object insertion order and adding an unrelated stat do not change an existing stat's random stream", () => {
    const source = profile();
    const reversed = Object.fromEntries(Object.entries(source).map(([name, values]) => [name, Object.fromEntries(Object.entries(values).reverse())])) as unknown as GrowthProfile;
    expect(simulateGrowth(reversed, 20, "seeded-random", 123)).toEqual(simulateGrowth(source, 20, "seeded-random", 123));
    const extended = structuredClone(source);
    extended.startingStats.extra = 5; extended.rates.extra = 50; extended.caps.extra = 100;
    const baseline = simulateGrowth(source, 20, "seeded-random", 123);
    const addition = simulateGrowth(extended, 20, "seeded-random", 123);
    for (const stat of Object.keys(source.startingStats)) {
      expect(addition.stats[stat]).toBe(baseline.stats[stat]);
      expect(addition.steps.map((step) => step.gains[stat])).toEqual(baseline.steps.map((step) => step.gains[stat]));
    }
  });

  test("simulation never consumes global random state or incorporates class bonuses", () => {
    const source = profile();
    const separateClassBonuses = { power: 4, guard: -1 };
    const random = vi.spyOn(Math, "random").mockImplementation(() => { throw new Error("Global random must not be consumed"); });
    try {
      expect(simulateGrowth(source, 2, "fixed", 1).stats.power).toBe(7);
      expect(() => simulateGrowth(source, 2, "seeded-random", 1)).not.toThrow();
      expect(random).not.toHaveBeenCalled();
      expect(separateClassBonuses).toEqual({ power: 4, guard: -1 });
      expect(simulateGrowth(source, 2, "fixed", 1).stats).not.toHaveProperty("guard");
    } finally { random.mockRestore(); }
  });

  test.each<GrowthMode>(["fixed", "seeded-random"])("%s returns detached records and a valid zero-level result", (mode) => {
    const source = profile();
    const before = structuredClone(source);
    const zero = simulateGrowth(source, 0, mode, 0xffffffff);
    expect(zero.stats).toEqual(source.startingStats);
    expect(zero.gains).toEqual({ agility: 0, power: 0, vitality: 0 });
    expect(zero.steps).toEqual([]);
    const result = simulateGrowth(source, 3, mode, 0);
    const firstStep = structuredClone(result.steps[0]);
    result.stats.power = 99;
    result.gains.power = 99;
    result.steps[2].stats.power = 88;
    result.steps[2].gains.power = 88;
    expect(result.steps[0]).toEqual(firstStep);
    expect(source).toEqual(before);
    expect(simulateGrowth(source, 3, mode, 0).stats.power).toBeLessThan(99);
  });

  test.each<GrowthMode>(["fixed", "seeded-random"])("%s avoids overflow near the safe integer stat limit", (mode) => {
    const source = { startingStats: { power: Number.MAX_SAFE_INTEGER - 1 }, rates: { power: 100 }, caps: { power: Number.MAX_SAFE_INTEGER } };
    const result = simulateGrowth(source, MAX_GROWTH_LEVELS, mode, 0);
    expect(result.stats.power).toBe(Number.MAX_SAFE_INTEGER);
    expect(result.gains.power).toBe(1);
    expect(result.steps).toHaveLength(MAX_GROWTH_LEVELS);
  });

  test("invalid profiles, modes, seeds and simulation lengths reject without mutation", () => {
    const invalid: GrowthProfile[] = [
      { startingStats: {}, rates: {}, caps: {} },
      { startingStats: { power: 1 }, rates: { agility: 50 }, caps: { power: 10 } },
      { startingStats: { power: -1 }, rates: { power: 50 }, caps: { power: 10 } },
      { startingStats: { power: 1.5 }, rates: { power: 50 }, caps: { power: 10 } },
      { startingStats: { power: 10 }, rates: { power: 50 }, caps: { power: 9 } },
      { startingStats: { power: 1 }, rates: { power: 101 }, caps: { power: 10 } },
      { startingStats: { power: 1 }, rates: { power: -1 }, caps: { power: 10 } },
      { startingStats: { power: 1 }, rates: { power: 0.5 }, caps: { power: 10 } },
      { startingStats: { power: NaN }, rates: { power: 50 }, caps: { power: 10 } },
      { startingStats: { power: 1 }, rates: { power: 50 }, caps: { power: Infinity } }
    ];
    for (const source of invalid) {
      const before = structuredClone(source);
      expect(() => simulateGrowth(source, 1, "fixed", 0)).toThrow();
      expect(source).toEqual(before);
    }
    const source = profile();
    for (const count of [-1, 0.5, MAX_GROWTH_LEVELS + 1, NaN, Infinity]) expect(() => simulateGrowth(source, count, "fixed", 0)).toThrow();
    for (const seed of [-1, 0.5, 0x100000000, NaN, Infinity]) expect(() => simulateGrowth(source, 1, "fixed", seed)).toThrow();
    expect(() => simulateGrowth(source, 1, "unknown" as GrowthMode, 0)).toThrow();
  });

  test.each(["mov", "Movement", "MOBILITY"])("movement-budget key %s is excluded from experimental stat growth", (stat) => {
    const source = { startingStats: { [stat]: 5 }, rates: { [stat]: 0 }, caps: { [stat]: 5 } };
    expect(() => simulateGrowth(source, 1, "fixed", 0)).toThrow(/movement/i);
  });
});
