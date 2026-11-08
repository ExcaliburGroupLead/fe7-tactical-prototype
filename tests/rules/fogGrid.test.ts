import { describe, expect, test } from "vitest";
import { buildFe7FogGrid, type Fe7FogGridInput, type Fe7FogTrap, type Fe7FogUnit } from "../../src/rules/fogGrid";

// All fixtures are synthetic source-derived boundaries, not emulator evidence.
const stop = (): Fe7FogTrap => ({ x: 0, y: 0, type: 0, extra: 0 });
const torch = (x = 0, y = 0, extra = 0): Fe7FogTrap => ({ x, y, type: 10, extra });
const unit = (overrides: Partial<Fe7FogUnit> = {}): Fe7FogUnit => ({
  slot: 1, x: 2, y: 2, unitFlags: 0, characterAttributes: 0, classAttributes: 0, torchStrength: 0, ...overrides
});
const grid = (overrides: Partial<Fe7FogGridInput> = {}): Fe7FogGridInput => ({
  width: 5, height: 5, chapterVision: 1, units: [], traps: [stop()], ...overrides
});
const seal = (overrides: Partial<Fe7FogUnit> = {}): Fe7FogUnit => unit({
  slot: 0x81, characterAttributes: 1 << 26, ...overrides
});
const expectAll = (cells: number[][], expected: number): void => {
  expect(cells.flat().every((cell) => cell === expected)).toBe(true);
};

describe("source-derived raw FE7 fog grid", () => {
  test("starts fog maps empty and no-fog maps filled with one", () => {
    const enabled = buildFe7FogGrid(grid());
    expect(enabled.chapterFogEnabled).toBe(true);
    expectAll(enabled.cells, 0);
    const disabled = buildFe7FogGrid(grid({ chapterVision: 0 }));
    expect(disabled.chapterFogEnabled).toBe(false);
    expectAll(disabled.cells, 1);
  });

  test("unit sight is an inclusive Manhattan diamond, not a square or circle", () => {
    expect(buildFe7FogGrid(grid({ chapterVision: 2, units: [unit()] })).cells).toEqual([
      [0, 0, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0]
    ]);
  });

  test("clips corner and rectangular-map edges without wrapping to opposite rows", () => {
    expect(buildFe7FogGrid(grid({ width: 4, height: 2, chapterVision: 2, units: [unit({ x: 0, y: 0 })] })).cells)
      .toEqual([[1, 1, 1, 0], [1, 1, 0, 0]]);
  });

  test("exhaustively matches inclusive distance at every source position on small maps", () => {
    for (let width = 1; width <= 5; width++) for (let height = 1; height <= 4; height++) {
      for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) for (let radius = 0; radius <= 6; radius++) {
        const cells = buildFe7FogGrid(grid({ width, height, traps: [torch(x, y, radius), stop()] })).cells;
        expect(cells).toEqual(Array.from({ length: height }, (_, row) =>
          Array.from({ length: width }, (_, column) => Math.abs(column - x) + Math.abs(row - y) <= radius ? 1 : 0)));
      }
    }
  });

  test.each([1, 0x3f, 0x40, 0x41, 0x7f])("explicit populated lookup slot %i contributes to chapter sight", (slot) => {
    expect(buildFe7FogGrid(grid({ units: [unit({ slot })] })).cells[2][2]).toBe(1);
  });

  test.each([0, 0x80, 0x81, 0xbf, 0xc0, 0xc5, 0xc6, 0xff])("lookup slot %i adds no ordinary sight", (slot) => {
    expectAll(buildFe7FogGrid(grid({ units: [unit({ slot, classAttributes: 8, torchStrength: 15 })] })).cells, 0);
  });

  test("HIDDEN bit0 excludes a unit, while fog flags and other flags are not that gate", () => {
    expectAll(buildFe7FogGrid(grid({ units: [unit({ unitFlags: 1 })] })).cells, 0);
    expectAll(buildFe7FogGrid(grid({ units: [unit({ unitFlags: 0xffffffff })] })).cells, 0);
    for (const unitFlags of [0x100, 0x200, 4, 8, 0x20, 0xfffffffe]) {
      expect(buildFe7FogGrid(grid({ units: [unit({ unitFlags })] })).cells[2][2]).toBe(1);
    }
  });

  test("uses chapter base plus torch plus one thief bonus without guessing class names", () => {
    const cells = buildFe7FogGrid(grid({ width: 16, height: 1, chapterVision: 2,
      units: [unit({ x: 0, y: 0, characterAttributes: 8, classAttributes: 8, torchStrength: 3 })]
    })).cells[0];
    expect(cells).toEqual([...Array<number>(11).fill(1), ...Array<number>(5).fill(0)]);
  });

  test("maximum source radius covers a bounded map without truncating to a byte", () => {
    expectAll(buildFe7FogGrid(grid({ width: 128, height: 128, chapterVision: 255,
      units: [unit({ x: 0, y: 0, classAttributes: 8, torchStrength: 15 })]
    })).cells, 1);
  });

  test("chapter zero disables ordinary sight even with thief and torch metadata", () => {
    expectAll(buildFe7FogGrid(grid({ chapterVision: 0, units: [unit({ classAttributes: 8, torchStrength: 15 })] })).cells, 1);
  });

  test("extra unit properties cannot override the explicit chapter vision", () => {
    const input = { ...unit(), chapterVision: 0 };
    expect(buildFe7FogGrid(grid({ units: [input] })).cells[2][2]).toBe(1);
  });

  test("overlap preserves counts and independent unit entries", () => {
    const cells = buildFe7FogGrid(grid({ units: [unit(), unit({ slot: 0x41 })], traps: [torch(2, 2, 0), stop()] })).cells;
    expect(cells[2][2]).toBe(3);
    expect(cells[2][1]).toBe(2);
    expect(cells[0][0]).toBe(0);
  });

  test("torchlight uses trap byte3 directly, includes radius zero, and stops at the first terminator", () => {
    const other = { ...torch(4, 4, 255), type: 11 };
    const cells = buildFe7FogGrid(grid({ traps: [other, torch(1, 2, 0), stop(), torch(4, 4, 255)] })).cells;
    expect(cells.flat().filter((cell) => cell !== 0)).toEqual([1]);
    expect(cells[2][1]).toBe(1);
  });

  test("torchlight is still added when chapter vision is zero", () => {
    const result = buildFe7FogGrid(grid({ chapterVision: 0, traps: [torch(2, 2, 0), stop()] }));
    expect(result.chapterFogEnabled).toBe(false);
    expect(result.cells[2][2]).toBe(2);
    expect(result.cells[0][0]).toBe(1);
  });

  test("byte addition wraps at 256 rather than saturating or becoming Boolean", () => {
    const traps = [...Array.from({ length: 255 }, () => torch(0, 0)), stop()];
    expect(buildFe7FogGrid(grid({ width: 1, height: 1, traps, units: [unit({ x: 0, y: 0 })] })).cells).toEqual([[0]]);
    const noFog = buildFe7FogGrid(grid({ width: 1, height: 1, chapterVision: 0, traps }));
    expect(noFog).toEqual({ chapterFogEnabled: false, cells: [[0]] });
  });

  test("red/purple magic seals subtract one within inclusive radius10 with byte underflow", () => {
    const cells = buildFe7FogGrid(grid({ width: 12, height: 1, units: [seal({ x: 0, y: 0 })] })).cells;
    expect(cells).toEqual([[...Array<number>(11).fill(255), 0]]);
  });

  test.each([0x81, 0xbf, 0xc0, 0xc5])("magic seal lookup slot %i is processed", (slot) => {
    expectAll(buildFe7FogGrid(grid({ units: [seal({ slot })] })).cells, 255);
  });

  test.each([0, 0x80, 0xc6, 0xff])("magic seal lookup slot %i lies outside both refresh ranges", (slot) => {
    expectAll(buildFe7FogGrid(grid({ units: [seal({ slot })] })).cells, 0);
  });

  test("both attribute sources confer one subtraction, with ordinary overlap retained", () => {
    const units = [unit(), unit({ slot: 0x41 }), seal({ classAttributes: 1 << 26 })];
    expect(buildFe7FogGrid(grid({ units })).cells[2][2]).toBe(1);
    expect(buildFe7FogGrid(grid({ units: [unit(), seal({ characterAttributes: 0, classAttributes: 1 << 26 })] })).cells[2][2]).toBe(0);
  });

  test("blue/green magic-seal attributes do not invoke the red/purple subtraction branch", () => {
    expect(buildFe7FogGrid(grid({ units: [seal({ slot: 1 })] })).cells[2][2]).toBe(1);
    expect(buildFe7FogGrid(grid({ units: [seal({ slot: 0x41 })] })).cells[2][2]).toBe(1);
  });

  test("hidden seals are skipped and no-fog seals still modify raw cells", () => {
    expectAll(buildFe7FogGrid(grid({ units: [seal({ unitFlags: 1 })] })).cells, 0);
    const result = buildFe7FogGrid(grid({ chapterVision: 0, units: [seal()] }));
    expect(result.chapterFogEnabled).toBe(false);
    expectAll(result.cells, 0);
  });

  test("reordering resolved unit records changes no final raw bytes", () => {
    const units = [seal(), unit(), seal({ slot: 0xc5 }), unit({ slot: 0x41 })];
    expect(buildFe7FogGrid(grid({ units }))).toEqual(buildFe7FogGrid(grid({ units: [...units].reverse() })));
  });

  test("is pure and returns independent row arrays and results", () => {
    const input = Object.freeze({ ...grid(), units: Object.freeze([Object.freeze(unit())]), traps: Object.freeze([Object.freeze(stop())]) });
    const original = JSON.stringify(input);
    const first = buildFe7FogGrid(input);
    const second = buildFe7FogGrid(input);
    first.cells[0][0] = 99;
    expect(first.cells[1][0]).toBe(0);
    expect(second.cells[0][0]).toBe(0);
    expect(JSON.stringify(input)).toBe(original);
  });
});

describe("bounded explicit fog-grid input validation", () => {
  test.each(["width", "height", "chapterVision"] as const)("rejects invalid %s", (field) => {
    const minimum = field === "chapterVision" ? 0 : 1;
    const maximum = field === "chapterVision" ? 255 : 128;
    for (const value of [undefined, null, "1", true, minimum - 1, maximum + 1, 0.5, NaN, Infinity]) {
      expect(() => buildFe7FogGrid({ ...grid(), [field]: value } as unknown as Fe7FogGridInput)).toThrow(/Explicit/);
    }
  });

  test.each(["units", "traps"] as const)("requires bounded, dense explicit %s arrays", (field) => {
    for (const value of [undefined, null, {}, new Array(1), Array(257).fill(field === "units" ? unit() : stop())]) {
      expect(() => buildFe7FogGrid({ ...grid(), [field]: value } as unknown as Fe7FogGridInput)).toThrow(/Explicit/);
    }
  });

  test("rejects duplicate lookup slots, unrepresentable coordinates and absent metadata", () => {
    expect(() => buildFe7FogGrid(grid({ units: [unit(), unit()] }))).toThrow(/Duplicate/);
    for (const field of ["slot", "x", "y", "unitFlags", "characterAttributes", "classAttributes", "torchStrength"] as const) {
      for (const value of [undefined, null, "1", 0.5, Infinity]) {
        expect(() => buildFe7FogGrid(grid({ units: [{ ...unit(), [field]: value } as unknown as Fe7FogUnit] }))).toThrow(/Explicit/);
      }
    }
    for (const entry of [unit({ slot: 256 }), unit({ x: 128 }), unit({ y: -129 }), unit({ unitFlags: -1 }), unit({ classAttributes: 0x100000000 }), unit({ torchStrength: 16 })]) {
      expect(() => buildFe7FogGrid(grid({ units: [entry] }))).toThrow(/Explicit/);
    }
  });

  test("rejects off-map processed units and active torchlights rather than inventing padded-map behavior", () => {
    for (const entry of [unit({ x: -1 }), unit({ x: 5 }), unit({ y: 5 }), seal({ x: -1 })]) {
      expect(() => buildFe7FogGrid(grid({ units: [entry] }))).toThrow(/on the bounded map/);
    }
    expect(() => buildFe7FogGrid(grid({ traps: [torch(5, 0), stop()] }))).toThrow(/on the bounded map/);
  });

  test("representable off-map hidden or unscanned units and ignored traps do not emit", () => {
    expectAll(buildFe7FogGrid(grid({ units: [unit({ x: -128, unitFlags: 1 }), unit({ slot: 0, x: -128 })],
      traps: [{ x: 255, y: 255, type: 11, extra: 255 }, stop(), torch(255, 255)]
    })).cells, 0);
  });

  test("requires a trap terminator and valid decoded bytes even in ignored records", () => {
    expect(() => buildFe7FogGrid(grid({ traps: [] }))).toThrow(/terminator/);
    expect(() => buildFe7FogGrid(grid({ traps: [torch()] }))).toThrow(/terminator/);
    for (const field of ["x", "y", "type", "extra"] as const) {
      for (const value of [undefined, null, "1", -1, 256, 0.5, NaN]) {
        expect(() => buildFe7FogGrid(grid({ traps: [stop(), { ...torch(), [field]: value } as unknown as Fe7FogTrap] }))).toThrow(/Explicit/);
      }
    }
  });

  test("rejects absent input", () => {
    for (const input of [undefined, null]) expect(() => buildFe7FogGrid(input as unknown as Fe7FogGridInput)).toThrow(/Explicit/);
  });
});
