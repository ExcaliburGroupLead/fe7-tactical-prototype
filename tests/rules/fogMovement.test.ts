import { describe, expect, test } from "vitest";
import {
  resolveFe7HiddenMovement, type Fe7HiddenMovementInput, type Fe7MovementDirection
} from "../../src/rules/fogMovement";

// Synthetic pinned-source cases, not FE7 execution or proof of reachable paths.
const input = (overrides: Partial<Fe7HiddenMovementInput> = {}): Fe7HiddenMovementInput => ({
  width: 4, height: 1, origin: { x: 0, y: 0 }, steps: ["right", "right", "right"],
  hiddenCells: [[0, 0, 0, 0]], characterAttributes: 0, classAttributes: 0, actionType: 8,
  ...overrides
});
const resolve = (overrides: Partial<Fe7HiddenMovementInput> = {}) => resolveFe7HiddenMovement(input(overrides));

describe("isolated FE7 hidden-map movement resolution", () => {
  test("clear movement preserves the prior action and all entered steps", () => {
    expect(resolve()).toEqual({ kind: "clear", destination: { x: 3, y: 0 }, enteredSteps: 3,
      script: [1, 1, 1, 4], actionType: 8 });
  });

  test("all four normalized directions map to the correct source opcodes", () => {
    expect(resolve({ width: 2, height: 2, origin: { x: 1, y: 0 },
      steps: ["left", "down", "right", "up"], hiddenCells: [[0, 0], [0, 0]]
    })).toEqual({ kind: "clear", destination: { x: 1, y: 0 }, enteredSteps: 4,
      script: [0, 2, 1, 3, 4], actionType: 8 });
  });

  test("clear paths preserve every unsigned prior action byte, including 0x1b", () => {
    for (let actionType = 0; actionType <= 255; actionType++) {
      expect(resolve({ actionType })).toEqual({ kind: "clear", destination: { x: 3, y: 0 },
        enteredSteps: 3, script: [1, 1, 1, 4], actionType });
    }
  });

  test.each([1, 2, 3])("a hidden unit on step %i prevents entry and truncates the remaining script", (step) => {
    const cells = [0, 0, 0, 0];
    cells[step] = 1;
    expect(resolve({ hiddenCells: [cells] })).toEqual({ kind: "hidden-unit", actionType: 0x1b,
      destination: { x: step - 1, y: 0 }, enteredSteps: step - 1,
      script: [...Array(step - 1).fill(1), 10, 4] });
  });

  test.each([1, 2, 3])("a mine on step %i permits entry then truncates the remaining script", (step) => {
    const cells = [0, 0, 0, 0];
    cells[step] = 2;
    expect(resolve({ hiddenCells: [cells] })).toEqual({ kind: "mine", actionType: 0x1b,
      destination: { x: step, y: 0 }, enteredSteps: step, script: [...Array(step).fill(1), 4] });
  });

  test("a collision on a turning path preserves only the actual preceding commands", () => {
    expect(resolve({ width: 3, height: 2, origin: { x: 2, y: 0 }, steps: ["left", "down", "left", "up"],
      hiddenCells: [[0, 0, 0], [1, 0, 0]]
    })).toEqual({ kind: "hidden-unit", actionType: 0x1b, destination: { x: 1, y: 1 },
      enteredSteps: 2, script: [0, 2, 10, 4] });
  });

  test.each([1, 2, 3])("the origin byte %i is not checked before a nonempty path enters its first square", (cell) => {
    expect(resolve({ hiddenCells: [[cell, 0, 0, 0]] })).toEqual(resolve());
  });

  test("returning to the origin checks it as an entered square, without a guessed last-empty fallback", () => {
    expect(resolve({ steps: ["right", "left"], hiddenCells: [[1, 0, 0, 0]] })).toEqual({
      kind: "hidden-unit", actionType: 0x1b, destination: { x: 1, y: 0 }, enteredSteps: 1, script: [1, 10, 4]
    });
  });

  test("a susceptible mine takes precedence over a hidden unit on the same square", () => {
    expect(resolve({ hiddenCells: [[0, 3, 0, 0]] })).toEqual({ kind: "mine", actionType: 0x1b,
      destination: { x: 1, y: 0 }, enteredSteps: 1, script: [1, 4] });
  });

  test("mine bypass exposes the same square's hidden-unit branch instead of bypassing both", () => {
    expect(resolve({ characterAttributes: 8, hiddenCells: [[0, 3, 0, 0]] })).toEqual({ kind: "hidden-unit",
      actionType: 0x1b, destination: { x: 0, y: 0 }, enteredSteps: 0, script: [10, 4] });
  });

  test("bypassed mines do not hide a later hidden-unit collision", () => {
    expect(resolve({ classAttributes: 8, hiddenCells: [[0, 2, 1, 0]] })).toEqual({ kind: "hidden-unit",
      actionType: 0x1b, destination: { x: 1, y: 0 }, enteredSteps: 1, script: [1, 10, 4] });
  });

  test.each(["characterAttributes", "classAttributes"] as const)("each bit of %s has the exact mine bypass meaning", (field) => {
    for (let bit = 0; bit < 32; bit++) {
      const bypass = [3, 11, 12, 25].includes(bit);
      const attributes = { [field]: 2 ** bit };
      expect(resolve({ ...attributes, hiddenCells: [[0, 2, 0, 0]] }).kind).toBe(bypass ? "clear" : "mine");
      expect(resolve({ ...attributes, hiddenCells: [[0, 3, 0, 0]] }).kind).toBe(bypass ? "hidden-unit" : "mine");
    }
  });

  test("both attribute words are ORed, including unsigned high bits", () => {
    for (const attributes of [
      { characterAttributes: 0x80000000, classAttributes: 8 },
      { characterAttributes: 8, classAttributes: 0x80000000 },
      { characterAttributes: 0xffffffff, classAttributes: 0xffffffff },
      { characterAttributes: 8, classAttributes: 8 }
    ]) expect(resolve({ ...attributes, hiddenCells: [[0, 2, 0, 0]] })).toEqual(resolve());
    expect(resolve({ characterAttributes: 0x80000000, classAttributes: 0x80000000,
      hiddenCells: [[0, 2, 0, 0]] }).kind).toBe("mine");
  });

  test("all 256 hidden-map bytes use only bit 0 and bit 1, with exact first-step outcomes", () => {
    const outcomes = [
      { kind: "clear", actionType: 8, destination: { x: 3, y: 0 }, enteredSteps: 3, script: [1, 1, 1, 4] },
      { kind: "hidden-unit", actionType: 0x1b, destination: { x: 0, y: 0 }, enteredSteps: 0, script: [10, 4] },
      { kind: "mine", actionType: 0x1b, destination: { x: 1, y: 0 }, enteredSteps: 1, script: [1, 4] }
    ];
    for (let cell = 0; cell <= 255; cell++) {
      expect(resolve({ hiddenCells: [[0, cell, 0, 0]] })).toEqual(outcomes[[0, 1, 2, 2][cell % 4]]);
      expect(resolve({ hiddenCells: [[0, cell, 0, 0]], classAttributes: 8 })).toEqual(outcomes[cell % 2]);
    }
  });

  test("the first encounter ends resolution without revealing a later type or coordinate", () => {
    for (const hiddenCells of [[[0, 1, 2, 3]], [[0, 1, 0, 0]], [[0, 1, 255, 255]]]) {
      expect(resolve({ hiddenCells })).toEqual({ kind: "hidden-unit", actionType: 0x1b,
        destination: { x: 0, y: 0 }, enteredSteps: 0, script: [10, 4] });
    }
    expect(resolve({ hiddenCells: [[0, 2, 1, 0]] })).toEqual({ kind: "mine", actionType: 0x1b,
      destination: { x: 1, y: 0 }, enteredSteps: 1, script: [1, 4] });
  });

  test("off-route hidden cells and unrelated input metadata do not appear in results", () => {
    const source = { ...input({ height: 2, hiddenCells: [[0, 0, 0, 0], [255, 1, 2, 3]] }),
      origin: { x: 0, y: 0, unitId: "not-output" }, units: [{ id: "not-output" }], terrain: [-1] };
    expect(resolveFe7HiddenMovement(source)).toEqual(resolve());
    // The minimal result contains no identity, blocker coordinate, grid, flags,
    // explored cells or state, even for structural supersets of the input type.
    expect(Object.keys(resolveFe7HiddenMovement(source)).sort()).toEqual([
      "actionType", "destination", "enteredSteps", "kind", "script"
    ]);
    expect(Object.keys(resolveFe7HiddenMovement(source).destination).sort()).toEqual(["x", "y"]);
  });

  test("frozen input is unchanged; outputs and later calls own their point and script", () => {
    const source = Object.freeze({ ...input(), origin: Object.freeze({ x: 0, y: 0 }),
      steps: Object.freeze(["right", "right", "right"] as const),
      hiddenCells: Object.freeze([Object.freeze([0, 0, 1, 0])]) });
    const before = JSON.stringify(source);
    const first = resolveFe7HiddenMovement(source);
    const second = resolveFe7HiddenMovement(source);
    first.destination.x = 127;
    first.script[0] = 4;
    expect(second).toEqual({ kind: "hidden-unit", actionType: 0x1b, destination: { x: 1, y: 0 },
      enteredSteps: 1, script: [1, 10, 4] });
    expect(JSON.stringify(source)).toBe(before);
  });

  test("clear empty-path destinations are copied, not aliases of the caller's origin", () => {
    const source = input({ steps: [] });
    const result = resolveFe7HiddenMovement(source);
    result.destination.x = 99;
    expect(source.origin).toEqual({ x: 0, y: 0 });
    expect(source.steps).toEqual([]);
  });
});

describe("terminator-before-exit synthetic boundary", () => {
  test("an empty path on a clear origin returns only the ordinary terminator", () => {
    expect(resolve({ steps: [] })).toEqual({ kind: "clear", actionType: 8,
      destination: { x: 0, y: 0 }, enteredSteps: 0, script: [4] });
  });

  test("an empty path on a hidden unit rewrites the terminator to bump and appends a new terminator", () => {
    expect(resolve({ steps: [], hiddenCells: [[1, 0, 0, 0]] })).toEqual({ kind: "hidden-unit", actionType: 0x1b,
      destination: { x: 0, y: 0 }, enteredSteps: 0, script: [10, 4] });
  });

  test("an empty path on a susceptible mine preserves the existing terminator and writes a second one", () => {
    expect(resolve({ steps: [], hiddenCells: [[2, 0, 0, 0]] })).toEqual({ kind: "mine", actionType: 0x1b,
      destination: { x: 0, y: 0 }, enteredSteps: 0, script: [4, 4] });
  });

  test("all zero-step byte combinations preserve precedence and mine immunity", () => {
    const outcomes = [
      { kind: "clear", actionType: 8, destination: { x: 0, y: 0 }, enteredSteps: 0, script: [4] },
      { kind: "hidden-unit", actionType: 0x1b, destination: { x: 0, y: 0 }, enteredSteps: 0, script: [10, 4] },
      { kind: "mine", actionType: 0x1b, destination: { x: 0, y: 0 }, enteredSteps: 0, script: [4, 4] }
    ];
    for (let cell = 0; cell <= 255; cell++) {
      expect(resolve({ steps: [], hiddenCells: [[cell, 0, 0, 0]] })).toEqual(outcomes[[0, 1, 2, 2][cell % 4]]);
      expect(resolve({ steps: [], hiddenCells: [[cell, 0, 0, 0]], characterAttributes: 8 })).toEqual(outcomes[cell % 2]);
    }
  });
});

describe("normalized input boundaries, not FE7 route-generation behavior", () => {
  test.each([
    ["width", 0], ["width", 129], ["width", 1.5], ["width", "4"], ["height", 0], ["height", 129],
    ["height", NaN], ["characterAttributes", -1], ["characterAttributes", 0x100000000],
    ["characterAttributes", 1.5], ["characterAttributes", "8"], ["classAttributes", -1],
    ["classAttributes", 0x100000000], ["classAttributes", Infinity], ["actionType", -1],
    ["actionType", 256], ["actionType", 1.5], ["actionType", "8"]
  ])("rejects malformed %s = %s without coercion", (field, value) => {
    expect(() => resolve({ [field]: value } as Partial<Fe7HiddenMovementInput>)).toThrow(/Explicit/);
  });

  test.each([null, undefined])("rejects missing input or origin: %s", (missing) => {
    expect(() => resolveFe7HiddenMovement(missing as unknown as Fe7HiddenMovementInput)).toThrow(/Explicit/);
    expect(() => resolve({ origin: missing as unknown as Fe7HiddenMovementInput["origin"] })).toThrow(/Explicit/);
  });

  test.each([-129, -128, -1, 128, 0.5, NaN, Infinity, "0", undefined])("rejects invalid/off-map coordinate %s", (value) => {
    for (const axis of ["x", "y"]) {
      expect(() => resolve({ origin: { x: 0, y: 0, [axis]: value } as Fe7HiddenMovementInput["origin"] }))
        .toThrow(/Explicit/);
    }
  });

  test("supports the maximum positive signed coordinate and both 128-cell dimensions without byte wrapping", () => {
    expect(resolve({ width: 128, height: 128, origin: { x: 127, y: 127 }, steps: ["left", "up"],
      hiddenCells: Array.from({ length: 128 }, () => Array(128).fill(0))
    })).toEqual({ kind: "clear", actionType: 8, destination: { x: 126, y: 126 }, enteredSteps: 2,
      script: [0, 3, 4] });
  });

  test.each(["left", "up", "right", "down"] as const)("rejects a one-cell path leaving the map to the %s", (direction) => {
    expect(() => resolve({ width: 1, height: 1, steps: [direction], hiddenCells: [[0]] })).toThrow(/bounded map/);
  });

  test.each([-1, 0, 4, 10, 255, "diagonal", "toString", "", null, undefined])("rejects unnormalized direction %s", (direction) => {
    expect(() => resolve({ steps: [direction] as Fe7MovementDirection[] })).toThrow(/orthogonal/);
  });

  test.each([null, undefined, "right", {}, new Uint8Array([1])])("requires an explicit direction array: %s", (steps) => {
    expect(() => resolve({ steps: steps as Fe7MovementDirection[] })).toThrow(/bounded movement directions/);
  });

  test("allows the declared 256-direction helper bound and rejects 257, without asserting an authentic FE7 path", () => {
    const steps: Fe7MovementDirection[] = Array.from({ length: 256 }, (_, index) => index % 2 ? "left" : "right");
    const result = resolve({ steps });
    expect(result.destination).toEqual({ x: 0, y: 0 });
    expect(result.enteredSteps).toBe(256);
    expect(result.script).toHaveLength(257);
    expect(result.script.at(-1)).toBe(4);
    expect(() => resolve({ steps: [...steps, "right"] })).toThrow(/bounded movement directions/);
  });

  test.each([null, undefined, [], [[0, 0]], [[0, 0, 0, 0], [0, 0, 0, 0]], [null], [new Uint8Array(4)]])(
    "rejects missing/ragged/wrong-sized hidden grids: %s", (hiddenCells) => {
      expect(() => resolve({ hiddenCells: hiddenCells as number[][] })).toThrow(/hidden-map/);
    });

  test.each([-128, -1, 256, 1.5, NaN, Infinity, "1", undefined, null])("rejects non-byte hidden cells: %s", (cell) => {
    expect(() => resolve({ hiddenCells: [[0, cell, 0, 0]] as number[][] })).toThrow(/hidden-map byte/);
  });

  test("rejects sparse arrays instead of silently skipping missing metadata", () => {
    expect(() => resolve({ steps: Array(1) })).toThrow(/orthogonal/);
    expect(() => resolve({ hiddenCells: Array(1) })).toThrow(/hidden-map rows/);
    expect(() => resolve({ hiddenCells: [Array(4)] })).toThrow(/hidden-map byte/);
  });

  test("validates a bad path suffix before reporting an earlier hidden encounter", () => {
    const hiddenCells = [[0, 1, 0, 0]];
    expect(() => resolve({ hiddenCells, steps: ["right", "right", "right", "right"] })).toThrow(/bounded map/);
    expect(() => resolve({ hiddenCells, steps: ["right", "bad"] as Fe7MovementDirection[] })).toThrow(/orthogonal/);
    expect(() => resolve({ hiddenCells, steps: ["right", "up"] })).toThrow(/bounded map/);
  });

  test("validates hidden bytes beyond a possible early stop or off the route without returning partial output", () => {
    expect(() => resolve({ hiddenCells: [[0, 1, -1, 0]] })).toThrow(/hidden-map byte/);
    expect(() => resolve({ height: 2, hiddenCells: [[0, 1, 0, 0], [0, 0, 0, 256]] })).toThrow(/hidden-map byte/);
  });

  test("invalid full-route geometry leaves even unfrozen caller data untouched", () => {
    const source = input({ steps: ["right", "up"], hiddenCells: [[0, 1, 0, 0]] });
    const before = JSON.stringify(source);
    expect(() => resolveFe7HiddenMovement(source)).toThrow(/bounded map/);
    expect(JSON.stringify(source)).toBe(before);
  });
});
