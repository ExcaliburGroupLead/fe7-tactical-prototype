import { describe, expect, test } from "vitest";
import { draftRoster } from "../../src/gameplay-lab/roster";
import { exampleProgression } from "../../src/gameplay-lab/example";
import { advanceClass, availableAdvancements, createProgressionState, grantExperience, validateClassCatalog } from "../../src/gameplay-lab/progression";
import { simulateGrowth } from "../../src/gameplay-lab/growth";

describe("draft roster integration", () => {
  test("every draft role has its own gated fixed path and cannot jump to another role", () => {
    validateClassCatalog(exampleProgression);
    expect(new Set(draftRoster.map(role => role.id)).size).toBe(6);
    for (const role of draftRoster) {
      const initial = createProgressionState(exampleProgression, role.id);
      expect(availableAdvancements(initial, exampleProgression)).toEqual([]);
      const ready = grantExperience(initial, 400, exampleProgression).state;
      expect(availableAdvancements(ready, exampleProgression).map(edge => edge.toClassId)).toEqual([role.promotionId]);
      const promoted = advanceClass(ready, role.promotionId, exampleProgression).state;
      expect(promoted.advancementHistory).toEqual([role.id, role.promotionId]);
      expect(availableAdvancements(promoted, exampleProgression)).toEqual([]);
      const unrelated = draftRoster.find(other => other.id !== role.id)!;
      expect(() => advanceClass(ready, unrelated.promotionId, exampleProgression)).toThrow();
    }
  });

  test("all actual draft profiles can run both growth experiments without changing the catalog", () => {
    const before = structuredClone(draftRoster);
    for (const role of draftRoster) {
      const zero = simulateGrowth(role.growth, 0, "fixed", 7);
      expect(zero.stats).toEqual(role.growth.startingStats);
      for (const mode of ["fixed", "seeded-random"] as const) {
        const result = simulateGrowth(role.growth, 20, mode, 7);
        for (const [stat, value] of Object.entries(result.stats)) {
          expect(value).toBeGreaterThanOrEqual(role.growth.startingStats[stat]);
          expect(value).toBeLessThanOrEqual(role.growth.caps[stat]);
        }
      }
    }
    expect(draftRoster).toEqual(before);
  });
});
