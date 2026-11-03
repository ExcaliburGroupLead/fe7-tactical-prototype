import { describe, expect, test } from "vitest";
import {
  advanceClass, availableAdvancements, createProgressionState, getClassBenefits,
  getLevel, grantExperience, validateClassCatalog,
  type ProgressionConfig, type ProgressionState
} from "../../src/gameplay-lab/progression";

function catalog(): ProgressionConfig {
  return {
    rulesetId: "got-prototype.progression-test.v1",
    levelThresholds: [0, 100, 250, 500],
    abilityIds: ["discipline", "fieldcraft"],
    classDefinitions: [
      { id: "starter", name: "Starter", statModifiers: { power: 1 }, abilityIds: ["discipline"] },
      { id: "vanguard", name: "Vanguard", statModifiers: { defense: 3 }, abilityIds: ["discipline"] },
      { id: "ranger", name: "Ranger", statModifiers: { speed: 3 }, abilityIds: ["fieldcraft"] },
      { id: "marshal", name: "Marshal", statModifiers: { defense: 5 }, abilityIds: ["discipline"] }
    ],
    advancements: [
      { fromClassId: "starter", toClassId: "vanguard", minimumLevel: 2, requiredAbilityIds: ["discipline"] },
      { fromClassId: "starter", toClassId: "ranger", minimumLevel: 3, requiredAbilityIds: ["fieldcraft"] },
      { fromClassId: "vanguard", toClassId: "marshal", minimumLevel: 4, requiredAbilityIds: ["discipline"] }
    ]
  };
}

describe("isolated fixed class progression", () => {
  test("career XP crosses exact level boundaries and emits every gained level", () => {
    const config = catalog();
    const original = createProgressionState(config, "starter");
    const first = grantExperience(original, 99, config);
    expect(getLevel(first.state, config)).toBe(1);
    expect(first.events).toEqual([]);
    const boundary = grantExperience(first.state, 1, config);
    expect(getLevel(boundary.state, config)).toBe(2);
    expect(boundary.events).toEqual([{ type: "level-up", fromLevel: 1, toLevel: 2 }]);
    const multiple = grantExperience(original, 250, config);
    expect(getLevel(multiple.state, config)).toBe(3);
    expect(multiple.events).toEqual([
      { type: "level-up", fromLevel: 1, toLevel: 2 },
      { type: "level-up", fromLevel: 2, toLevel: 3 }
    ]);
    expect(original.xp).toBe(0);
  });

  test("prototype XP cap clamps before addition, including near safe integer limits", () => {
    const config = catalog();
    config.levelThresholds = [0, Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER];
    config.advancements = [];
    const state = { ...createProgressionState(config, "starter"), xp: Number.MAX_SAFE_INTEGER - 2 };
    const result = grantExperience(state, Number.MAX_SAFE_INTEGER, config);
    expect(result.state.xp).toBe(Number.MAX_SAFE_INTEGER);
    expect(getLevel(result.state, config)).toBe(3);
    expect(grantExperience(result.state, 1, config)).toEqual({ state: result.state, events: [] });
    expect(grantExperience(state, 0, config).state).toEqual(state);
  });

  test.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("invalid XP grant %s is rejected without changing a save", (amount) => {
    const config = catalog();
    const state = createProgressionState(config, "starter");
    const before = structuredClone(state);
    expect(() => grantExperience(state, amount, config)).toThrow();
    expect(state).toEqual(before);
  });

  test("promotion choices obey the configured path, level and known ability prerequisites", () => {
    const config = catalog();
    const initial = createProgressionState(config, "starter");
    expect(availableAdvancements(initial, config)).toEqual([]);
    const levelTwo = grantExperience(initial, 100, config).state;
    expect(availableAdvancements(levelTwo, config).map((edge) => edge.toClassId)).toEqual(["vanguard"]);
    const levelThree = grantExperience(initial, 250, config).state;
    expect(availableAdvancements(levelThree, config).map((edge) => edge.toClassId)).toEqual(["vanguard"]);
    const trained = { ...levelThree, learnedAbilityIds: ["fieldcraft"] };
    expect(availableAdvancements(trained, config).map((edge) => edge.toClassId)).toEqual(["vanguard", "ranger"]);
    const ranger = advanceClass(trained, "ranger", config).state;
    expect(getClassBenefits(ranger, config).abilityIds).toEqual(["fieldcraft"]);
    expect(ranger.learnedAbilityIds).toEqual(["fieldcraft"]);
    expect(() => advanceClass(levelTwo, "ranger", config)).toThrow();
    expect(() => advanceClass(levelThree, "marshal", config)).toThrow();
    expect(() => advanceClass(initial, "missing", config)).toThrow();
    expect(initial.classId).toBe("starter");
  });

  test("promotion preserves XP/level, derives current class benefits once, and records the path", () => {
    const config = catalog();
    const state = grantExperience(createProgressionState(config, "starter"), 500, config).state;
    const before = structuredClone(state);
    const first = advanceClass(state, "vanguard", config);
    expect(first.events).toEqual([{ type: "class-changed", fromClassId: "starter", toClassId: "vanguard" }]);
    expect(first.state.xp).toBe(500);
    expect(getLevel(first.state, config)).toBe(4);
    expect(first.state.advancementHistory).toEqual(["starter", "vanguard"]);
    expect(getClassBenefits(first.state, config)).toEqual({ statModifiers: { defense: 3 }, abilityIds: ["discipline"] });
    const second = advanceClass(first.state, "marshal", config);
    expect(getClassBenefits(second.state, config).statModifiers).toEqual({ defense: 5 });
    expect(second.state.advancementHistory).toEqual(["starter", "vanguard", "marshal"]);
    expect(() => advanceClass(second.state, "vanguard", config)).toThrow();
    expect(state).toEqual(before);
    expect(first.state.advancementHistory).toEqual(["starter", "vanguard"]);
  });

  test("class-granted abilities remain derived and returned arrays/records do not alias saves or config", () => {
    const config = catalog();
    const state = { ...createProgressionState(config, "starter"), learnedAbilityIds: ["discipline", "fieldcraft"] };
    expect(getClassBenefits(state, config).abilityIds).toEqual(["discipline", "fieldcraft"]);
    const gained = grantExperience(state, 100, config).state;
    gained.learnedAbilityIds.pop();
    gained.advancementHistory.push("ranger");
    expect(state.learnedAbilityIds).toEqual(["discipline", "fieldcraft"]);
    expect(state.advancementHistory).toEqual(["starter"]);
    const benefits = getClassBenefits(state, config);
    benefits.statModifiers.power = 99;
    benefits.abilityIds.push("missing");
    expect(getClassBenefits(state, config).statModifiers.power).toBe(1);
    const choices = availableAdvancements({ ...state, xp: 100 }, config);
    choices[0].requiredAbilityIds?.push("missing");
    expect(config.advancements[0].requiredAbilityIds).toEqual(["discipline"]);
    expect(createProgressionState(config, "vanguard").learnedAbilityIds).toEqual([]);
  });

  test("signed class modifiers are derived adjustments, not permanent stat growth", () => {
    const config = catalog();
    config.classDefinitions[0].statModifiers = { guard: -1, speed: 2 };
    const state = createProgressionState(config, "starter");
    expect(getClassBenefits(state, config).statModifiers).toEqual({ guard: -1, speed: 2 });
    const promoted = advanceClass(grantExperience(state, 100, config).state, "vanguard", config).state;
    expect(getClassBenefits(promoted, config).statModifiers).toEqual({ defense: 3 });
    expect(getClassBenefits(state, config).statModifiers.guard).toBe(-1);
  });

  test("catalog rejects unknown, duplicate or cyclic paths and invalid numeric rules", () => {
    const mutations: Array<(config: ProgressionConfig) => void> = [
      (config) => { config.classDefinitions.push({ ...config.classDefinitions[0] }); },
      (config) => { config.abilityIds.push("discipline"); },
      (config) => { config.advancements[0].toClassId = "missing"; },
      (config) => { config.advancements.push({ ...config.advancements[0] }); },
      (config) => { config.advancements.push({ fromClassId: "marshal", toClassId: "starter", minimumLevel: 1 }); },
      (config) => { config.advancements.push({ fromClassId: "starter", toClassId: "starter", minimumLevel: 1 }); },
      (config) => { config.classDefinitions[0].abilityIds = ["missing"]; },
      (config) => { config.advancements[0].requiredAbilityIds = ["missing"]; },
      (config) => { config.advancements[0].minimumLevel = 5; },
      (config) => { config.levelThresholds = [1, 100]; },
      (config) => { config.levelThresholds = [0, 100, 100]; },
      (config) => { config.levelThresholds = [0, Infinity]; },
      (config) => { config.classDefinitions[0].statModifiers = { power: NaN }; }
    ];
    expect(() => validateClassCatalog(catalog())).not.toThrow();
    for (const mutate of mutations) {
      const config = catalog();
      mutate(config);
      expect(() => validateClassCatalog(config)).toThrow();
    }
  });

  test("save validation rejects mismatched rulesets, forged paths, levels and unknown abilities", () => {
    const config = catalog();
    const initial = createProgressionState(config, "starter");
    const invalid: ProgressionState[] = [
      { ...initial, rulesetId: "another-game" },
      { ...initial, classId: "missing" },
      { ...initial, xp: -1 },
      { ...initial, xp: 501 },
      { ...initial, xp: NaN },
      { ...initial, learnedAbilityIds: ["missing"] },
      { ...initial, learnedAbilityIds: ["discipline", "discipline"] },
      { ...initial, advancementHistory: [] },
      { ...initial, advancementHistory: ["starter", "starter"] },
      { ...initial, classId: "marshal", advancementHistory: ["starter", "marshal"] },
      { ...initial, classId: "vanguard", advancementHistory: ["starter", "vanguard"] },
      { ...initial, xp: 250, classId: "ranger", advancementHistory: ["starter", "ranger"] }
    ];
    for (const state of invalid) {
      const before = structuredClone(state);
      expect(() => grantExperience(state, 1, config)).toThrow();
      expect(() => availableAdvancements(state, config)).toThrow();
      expect(state).toEqual(before);
    }
    expect(() => createProgressionState(config, "missing")).toThrow();
  });
});
