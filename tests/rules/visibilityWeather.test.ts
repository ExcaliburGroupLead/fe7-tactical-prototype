import { describe, expect, test } from "vitest";
import {
  calculateFe7UnitVision,
  selectFe7MovementTable,
  type Fe7MovementTableInput,
  type Fe7UnitVisionInput
} from "../../src/rules/visibilityWeather";

// Synthetic source-derived boundaries, not FE7 runtime observations.
const vision = (overrides: Partial<Fe7UnitVisionInput> = {}): Fe7UnitVisionInput => ({
  chapterVision: 3, characterAttributes: 0, classAttributes: 0, torchStrength: 0, ...overrides
});
const movement = (overrides: Partial<Fe7MovementTableInput> = {}): Fe7MovementTableInput => ({
  weatherId: 0, unitFlags: 0, ...overrides
});

describe("isolated FE7 source-derived unit vision arithmetic", () => {
  test("uses explicit chapter vision and additive torch strength", () => {
    expect(calculateFe7UnitVision(vision())).toBe(3);
    expect(calculateFe7UnitVision(vision({ chapterVision: 7, torchStrength: 9 }))).toBe(16);
  });

  test.each([
    [8, 0], [0, 8], [8, 8], [0xffffffff, 0], [0, 0xffffffff]
  ])("adds the thief bonus once for character %i and class %i", (characterAttributes, classAttributes) => {
    expect(calculateFe7UnitVision(vision({ characterAttributes, classAttributes, torchStrength: 2 }))).toBe(10);
  });

  test("unrelated high attribute bits do not confer thief sight", () => {
    expect(calculateFe7UnitVision(vision({ characterAttributes: 0x80000000, classAttributes: 0xfffffff7 }))).toBe(3);
  });

  test("zero vision is arithmetic, not an instruction to activate fog", () => {
    expect(calculateFe7UnitVision(vision({ chapterVision: 0 }))).toBe(0);
    expect(calculateFe7UnitVision(vision({ chapterVision: 0, classAttributes: 8, torchStrength: 15 }))).toBe(20);
  });

  test("does not clamp or wrap the maximum source-input sum", () => {
    expect(calculateFe7UnitVision(vision({ chapterVision: 255, characterAttributes: 8, torchStrength: 15 }))).toBe(275);
  });

  test("all chapter/torch byte and nibble boundaries preserve the additive formula", () => {
    for (let chapterVision = 0; chapterVision <= 255; chapterVision++) {
      for (let torchStrength = 0; torchStrength <= 15; torchStrength++) {
        expect(calculateFe7UnitVision(vision({ chapterVision, torchStrength }))).toBe(chapterVision + torchStrength);
      }
    }
  });

  test.each(["chapterVision", "characterAttributes", "classAttributes", "torchStrength"] as const)(
    "rejects missing, coerced or invalid %s instead of defaulting metadata", (field) => {
      const maximum = field === "chapterVision" ? 255 : field === "torchStrength" ? 15 : 0xffffffff;
      for (const value of [undefined, null, "3", true, -1, 0.5, NaN, Infinity, maximum + 1]) {
        const input = { ...vision(), [field]: value } as unknown as Fe7UnitVisionInput;
        expect(() => calculateFe7UnitVision(input)).toThrow(/Explicit/);
      }
    }
  );

  test("does not mutate its input", () => {
    const input = Object.freeze(vision({ torchStrength: 4 }));
    expect(calculateFe7UnitVision(input)).toBe(7);
    expect(input).toEqual(vision({ torchStrength: 4 }));
  });
});

describe("isolated FE7 source-derived movement-table selection", () => {
  test.each([
    [0, 0], [1, 2], [2, 2], [3, 0], [4, 1], [5, 0], [255, 0]
  ] as const)("raw weather ID %i selects class table %i", (weatherId, index) => {
    expect(selectFe7MovementTable(movement({ weatherId }))).toEqual({ kind: "class", index });
  });

  test("covers all raw weather bytes without inventing weather names or costs", () => {
    for (let weatherId = 0; weatherId <= 255; weatherId++) {
      expect(selectFe7MovementTable(movement({ weatherId }))).toEqual({
        kind: "class", index: weatherId === 1 || weatherId === 2 ? 2 : weatherId === 4 ? 1 : 0
      });
    }
  });

  test("IN_BALLISTA takes precedence over every weather byte", () => {
    for (let weatherId = 0; weatherId <= 255; weatherId++) {
      expect(selectFe7MovementTable(movement({ weatherId, unitFlags: 0x800 }))).toEqual({ kind: "ballista" });
    }
    expect(selectFe7MovementTable(movement({ unitFlags: 0xffffffff }))).toEqual({ kind: "ballista" });
  });

  test("unrelated flags do not select the separate ballista table", () => {
    expect(selectFe7MovementTable(movement({ weatherId: 4, unitFlags: 0xfffff7ff }))).toEqual({ kind: "class", index: 1 });
  });

  test.each(["weatherId", "unitFlags"] as const)("rejects missing, coerced or invalid %s", (field) => {
    const maximum = field === "weatherId" ? 255 : 0xffffffff;
    for (const value of [undefined, null, "1", true, -1, 0.5, NaN, Infinity, maximum + 1]) {
      const input = { ...movement(), [field]: value } as unknown as Fe7MovementTableInput;
      expect(() => selectFe7MovementTable(input)).toThrow(/Explicit/);
    }
  });

  test("ballista selection does not silently accept absent weather metadata", () => {
    expect(() => selectFe7MovementTable({ unitFlags: 0x800 } as Fe7MovementTableInput)).toThrow(/weather ID/);
  });

  test("does not mutate its input or share mutable result objects", () => {
    const input = Object.freeze(movement({ weatherId: 4 }));
    const result = selectFe7MovementTable(input);
    expect(selectFe7MovementTable(input)).not.toBe(result);
    expect(result).toEqual({ kind: "class", index: 1 });
    expect(input).toEqual(movement({ weatherId: 4 }));
  });
});

test("both isolated helpers reject absent input objects", () => {
  for (const input of [undefined, null]) {
    expect(() => calculateFe7UnitVision(input as unknown as Fe7UnitVisionInput)).toThrow(/Explicit/);
    expect(() => selectFe7MovementTable(input as unknown as Fe7MovementTableInput)).toThrow(/Explicit/);
  }
});
