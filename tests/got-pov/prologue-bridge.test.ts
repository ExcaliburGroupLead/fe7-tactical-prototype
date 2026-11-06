import { describe, expect, it } from "vitest";
import { PROLOGUE_BRIDGE_CONTENT, readPrologueMessage } from "../../src/got-pov/prologueBridge";

describe("prologue handoff boundary", () => {
  const source = {};
  const origin = "http://127.0.0.1:5173";
  const data = { type: "got-prologue-complete", version: 1, contentId: PROLOGUE_BRIDGE_CONTENT };
  const read = (payload: unknown, sender: unknown = source, senderOrigin = origin) =>
    readPrologueMessage({ data: payload, source: sender, origin: senderOrigin }, source, origin);

  it("accepts the current same-origin scene's versioned completion", () => {
    expect(read(data)).toEqual({ type: "complete" });
  });
  it("ignores another frame, a removed frame and cross-origin senders", () => {
    expect(read(data, {})).toBeUndefined();
    expect(read(data, null)).toBeUndefined();
    expect(read(data, source, "https://example.com")).toBeUndefined();
    expect(readPrologueMessage({ data, source, origin }, undefined, origin)).toBeUndefined();
  });
  it("rejects unsupported versions, content, shapes and extra command fields", () => {
    for (const payload of [null, [data], "complete", { ...data, version: "1" }, { ...data, version: 2 },
      { ...data, contentId: "other-scene" }, { ...data, command: "change-xp" }]) {
      expect(read(payload)).toBeUndefined();
    }
  });
  it("accepts bounded scene height and rejects invalid dimensions", () => {
    const height = { ...data, type: "got-prologue-height", height: 950.1 };
    expect(read(height)).toEqual({ type: "height", height: 951 });
    for (const value of [0, -1, 319, 4001, Infinity, NaN, "900", [900]]) {
      expect(read({ ...height, height: value })).toBeUndefined();
    }
  });
});
