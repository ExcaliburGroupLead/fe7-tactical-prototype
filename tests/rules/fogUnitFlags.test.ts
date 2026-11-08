import { describe, expect, test } from "vitest";
import {
  buildFe7FogGrid, refreshFe7FogUnitFlags,
  type Fe7FogFlagRefreshInput, type Fe7FogTrap, type Fe7FogUnit
} from "../../src/rules/fogGrid";

// Synthetic pinned-source cases, not executed FE7 or live-game acceptance.
const HIDDEN = 1;
const SEEN = 0x100;
const FOG_HIDDEN = 0x200;
const SEAL = 1 << 26;
const stop = (): Fe7FogTrap => ({ x: 0, y: 0, type: 0, extra: 0 });
const torch = (extra = 0): Fe7FogTrap => ({ x: 0, y: 0, type: 10, extra });
const unit = (overrides: Partial<Fe7FogUnit> = {}): Fe7FogUnit => ({
  slot: 0x81, x: 0, y: 0, unitFlags: 0, characterAttributes: 0, classAttributes: 0, torchStrength: 0, ...overrides
});
const input = (overrides: Partial<Fe7FogFlagRefreshInput> = {}): Fe7FogFlagRefreshInput => ({
  width: 1, height: 1, chapterVision: 1, phaseFaction: 0, units: [unit()], traps: [stop()], ...overrides
});
const flags = (overrides: Partial<Fe7FogFlagRefreshInput> = {}): number[] =>
  refreshFe7FogUnitFlags(input(overrides)).unitFlags.map((entry) => entry.unitFlags);

// Lookup by prior bit8/bit9 combination. These explicit expected words express
// the source's different phase branches without deriving from the final grid.
const priorFlags = [0, SEEN, FOG_HIDDEN, SEEN | FOG_HIDDEN];
const concealed = [FOG_HIDDEN, SEEN | FOG_HIDDEN, FOG_HIDDEN, SEEN | FOG_HIDDEN];
const revealedNonRed = [0, SEEN, SEEN, SEEN];
const revealedRed = [0, SEEN, 0, SEEN];

describe("ordered FE7 fog unit flag refresh", () => {
  test("all 256 phase bytes use the exact 0x80 branch across fog/zero-vision and prior flags", () => {
    for (let phaseFaction = 0; phaseFaction <= 255; phaseFaction++) {
      for (let index = 0; index < priorFlags.length; index++) {
        const units = [unit({ unitFlags: priorFlags[index] })];
        const red = phaseFaction === 0x80;
        expect(flags({ phaseFaction, units })).toEqual([concealed[index]]);
        expect(flags({ phaseFaction, units, traps: [torch(), stop()] }))
          .toEqual([(red ? revealedRed : revealedNonRed)[index]]);
        expect(flags({ phaseFaction, units, chapterVision: 0 }))
          .toEqual([(red ? priorFlags : revealedNonRed)[index]]);
      }
    }
  });

  test.each([0, 0x40, 0x80, 0xc0])("phase %i preserves every unrelated flag bit including the unsigned high bit", (phaseFaction) => {
    for (let bit = 1; bit < 32; bit++) {
      if (bit === 8 || bit === 9) continue;
      const untouched = 2 ** bit;
      const units = [unit({ unitFlags: untouched + FOG_HIDDEN })];
      expect(flags({ phaseFaction, units })).toEqual([untouched + FOG_HIDDEN]);
      expect(flags({ phaseFaction, units, traps: [torch(), stop()] }))
        .toEqual([untouched + (phaseFaction === 0x80 ? 0 : SEEN)]);
    }
  });

  test.each([1, 0x3f, 0x40, 0x41, 0x7f])("blue/green lookup %i adds vision without changing any unit fog flags", (slot) => {
    for (const phaseFaction of [0, 0x80]) {
      const result = refreshFe7FogUnitFlags(input({ phaseFaction, units: [unit({ slot, unitFlags: FOG_HIDDEN }), unit()] }));
      expect(result.unitFlags).toEqual([{ slot, unitFlags: FOG_HIDDEN }, { slot: 0x81, unitFlags: 0 }]);
      expect(result.cells).toEqual([[1]]);
    }
  });

  test.each([0x81, 0xbf, 0xc0, 0xc5])("red/purple lookup %i receives fog flags but never emits ordinary thief/torch vision", (slot) => {
    expect(flags({ units: [unit({ slot, characterAttributes: 8, classAttributes: 8, torchStrength: 15 })] }))
      .toEqual([FOG_HIDDEN]);
  });

  test.each([0, 0x80, 0xc6, 0xff])("unscanned lookup %i is returned unchanged and does not subtract seal vision", (slot) => {
    const result = refreshFe7FogUnitFlags(input({ units: [unit({ slot, unitFlags: SEEN, classAttributes: SEAL })] }));
    expect(result.unitFlags).toEqual([{ slot, unitFlags: SEEN }]);
    expect(result.cells).toEqual([[0]]);
  });

  test("HIDDEN skips the entire refresh, not just rendering, even with a seal and stale fog bits", () => {
    for (const phaseFaction of [0, 0x80]) for (const chapterVision of [0, 1]) {
      const unitFlags = 0xffffffff;
      const result = refreshFe7FogUnitFlags(input({ phaseFaction, chapterVision,
        units: [unit({ unitFlags, x: -128, characterAttributes: SEAL })]
      }));
      expect(result.unitFlags).toEqual([{ slot: 0x81, unitFlags }]);
      expect(result.cells).toEqual([[chapterVision === 0 ? 1 : 0]]);
    }
  });

  test("DEAD, NOT_DEPLOYED and RESCUED alone do not substitute for HIDDEN", () => {
    for (const unitFlags of [4, 8, 0x20]) expect(flags({ units: [unit({ unitFlags })] })).toEqual([unitFlags | FOG_HIDDEN]);
  });

  test("a seal subtracts before its own check and later seals do not retroactively change earlier flags", () => {
    const result = refreshFe7FogUnitFlags(input({ units: [
      unit({ slot: 0x83 }), unit({ slot: 0x82, classAttributes: SEAL }), unit(), unit({ slot: 1 })
    ] }));
    expect(result.cells).toEqual([[0]]);
    expect(result.unitFlags).toEqual([
      { slot: 1, unitFlags: 0 }, { slot: 0x81, unitFlags: 0 },
      { slot: 0x82, unitFlags: FOG_HIDDEN }, { slot: 0x83, unitFlags: FOG_HIDDEN }
    ]);
    // The earlier red unit remains not fog-hidden even though its final cell is zero.
  });

  test("underflow after an earlier check produces nonzero 255 without un-hiding that earlier unit", () => {
    const result = refreshFe7FogUnitFlags(input({ units: [unit(), unit({ slot: 0x82, characterAttributes: SEAL }), unit({ slot: 0x83 })] }));
    expect(result.cells).toEqual([[255]]);
    expect(result.unitFlags.map((entry) => entry.unitFlags)).toEqual([FOG_HIDDEN, 0, 0]);
  });

  test.each([0, 0x80])("phase %i uses each seal's intermediate count and applies a dual-attribute seal once", (phaseFaction) => {
    const result = refreshFe7FogUnitFlags(input({ phaseFaction, traps: [torch(), torch(), stop()], units: [
      unit({ characterAttributes: SEAL, classAttributes: SEAL }), unit({ slot: 0x82, classAttributes: SEAL })
    ] }));
    expect(result.cells).toEqual([[0]]);
    expect(result.unitFlags.map((entry) => entry.unitFlags)).toEqual([0, FOG_HIDDEN]);
  });

  test("torch additions precede unit checks, terminate explicitly, and use radius directly", () => {
    const result = refreshFe7FogUnitFlags(input({ width: 3, traps: [torch(1), stop(), torch(255)], units: [
      unit({ x: 1, unitFlags: FOG_HIDDEN }), unit({ slot: 0x82, x: 2, unitFlags: SEEN })
    ] }));
    expect(result.cells).toEqual([[1, 1, 0]]);
    expect(result.unitFlags.map((entry) => entry.unitFlags)).toEqual([SEEN, SEEN | FOG_HIDDEN]);
  });

  test("byte-wrapped light zero conceals units despite active emitters", () => {
    const result = refreshFe7FogUnitFlags(input({ traps: [...Array.from({ length: 255 }, () => torch()), stop()],
      units: [unit({ slot: 1 }), unit()]
    }));
    expect(result.cells).toEqual([[0]]);
    expect(result.unitFlags.map((entry) => entry.unitFlags)).toEqual([0, FOG_HIDDEN]);
  });

  test("zero chapter vision gates flags independently of torch and seal-modified final cells", () => {
    for (const traps of [[stop()], [torch(), stop()]]) for (const phaseFaction of [0, 0x80]) {
      const result = refreshFe7FogUnitFlags(input({ phaseFaction, chapterVision: 0, traps,
        units: [unit({ unitFlags: FOG_HIDDEN, classAttributes: SEAL }), unit({ slot: 0x82, unitFlags: FOG_HIDDEN })]
      }));
      expect(result.chapterFogEnabled).toBe(false);
      expect(result.cells).toEqual([[traps.length - 1]]);
      expect(result.unitFlags.map((entry) => entry.unitFlags)).toEqual(Array(2).fill(phaseFaction === 0x80 ? FOG_HIDDEN : SEEN));
    }
  });

  test("FOG_SEEN is preserved when light disappears, not replaced with current visibility", () => {
    const first = refreshFe7FogUnitFlags(input({ units: [unit({ unitFlags: FOG_HIDDEN })], traps: [torch(), stop()] }));
    expect(first.unitFlags[0].unitFlags).toBe(SEEN);
    expect(flags({ units: [unit({ unitFlags: first.unitFlags[0].unitFlags })] })).toEqual([SEEN | FOG_HIDDEN]);
  });

  test("phase affects flags, not the final raw grid, with a clipped maximum sight radius", () => {
    const data = input({ width: 128, height: 2, chapterVision: 255, units: [
      unit({ slot: 1, characterAttributes: 8, torchStrength: 15 }), unit({ x: 127, y: 1, unitFlags: FOG_HIDDEN }),
      unit({ slot: 0xc5, x: 0, y: 1, classAttributes: SEAL })
    ] });
    const raw = buildFe7FogGrid(data);
    for (const phaseFaction of [0, 0x40, 0x80, 0xc0]) {
      const { unitFlags, ...fog } = refreshFe7FogUnitFlags({ ...data, phaseFaction });
      expect(fog).toEqual(raw);
      expect(unitFlags[1].unitFlags).toBe(phaseFaction === 0x80 ? 0 : SEEN);
    }
  });

  test("input order is irrelevant but the source lookup order is mandatory", () => {
    const units = [unit({ slot: 0x83 }), unit({ slot: 1 }), unit({ slot: 0x82, classAttributes: SEAL }), unit()];
    const expected = refreshFe7FogUnitFlags(input({ units }));
    expect(refreshFe7FogUnitFlags(input({ units: [...units].reverse() }))).toEqual(expected);
    expect(refreshFe7FogUnitFlags(input({ units: [units[2], units[0], units[3], units[1]] }))).toEqual(expected);
  });

  test("does not mutate frozen inputs or share rows, returned flag records, or successive results", () => {
    const source = Object.freeze({ ...input(), units: Object.freeze([Object.freeze(unit())]), traps: Object.freeze([Object.freeze(stop())]) });
    const original = JSON.stringify(source);
    const first = refreshFe7FogUnitFlags(source);
    const second = refreshFe7FogUnitFlags(source);
    first.unitFlags[0].unitFlags = HIDDEN;
    first.cells[0][0] = 99;
    expect(second.unitFlags[0].unitFlags).toBe(FOG_HIDDEN);
    expect(second.cells).toEqual([[0]]);
    expect(JSON.stringify(source)).toBe(original);
  });
});

describe("bounded fog flag refresh validation", () => {
  test("requires explicit byte phase metadata even with no fog or no units", () => {
    for (const phaseFaction of [undefined, null, "0", false, -1, 256, 0.5, NaN, Infinity]) {
      expect(() => refreshFe7FogUnitFlags(input({ chapterVision: 0, units: [], phaseFaction } as unknown as Fe7FogFlagRefreshInput)))
        .toThrow(/Explicit phase faction/);
    }
    for (const absent of [null, undefined]) expect(() => refreshFe7FogUnitFlags(absent as unknown as Fe7FogFlagRefreshInput)).toThrow(/Explicit/);
  });

  test("shares the raw-grid strict metadata, boundary and trap-termination validation", () => {
    const invalid: Fe7FogFlagRefreshInput[] = [
      input({ width: 0 }), input({ height: 129 }), input({ chapterVision: -1 }),
      input({ units: [unit(), unit()] }), input({ units: new Array(1) }),
      input({ units: [unit({ x: -1 })] }), input({ units: [unit({ unitFlags: 0x100000000 })] }),
      input({ units: [unit({ characterAttributes: -1 })] }), input({ units: [unit({ torchStrength: 16 })] }),
      input({ traps: [] }), input({ traps: [torch()] }), input({ traps: [stop(), { ...torch(), extra: 256 }] })
    ];
    for (const data of invalid) expect(() => refreshFe7FogUnitFlags(data)).toThrow();
  });

  test("keeps representable unscanned and HIDDEN off-map entries unchanged", () => {
    expect(flags({ units: [unit({ slot: 0xff, x: -128, unitFlags: FOG_HIDDEN }), unit({ x: 127, unitFlags: HIDDEN | FOG_HIDDEN })] }))
      .toEqual([HIDDEN | FOG_HIDDEN, FOG_HIDDEN]);
  });
});
