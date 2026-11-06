import { describe, expect, it, vi } from "vitest";
import { PrologueModel, TIMELINE } from "../../src/got-prologue/model";
import {
  createPrologueCheckpoint,
  deletePrologueSave,
  loadPrologueSave,
  MAX_PROLOGUE_SAVE_BYTES,
  PROLOGUE_CONTENT,
  PROLOGUE_SAVE_KEY,
  savePrologueGame,
  validatePrologueCheckpoint,
  type PrologueSaveStorage
} from "../../src/got-prologue/persistence";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(PROLOGUE_SAVE_KEY, initial);
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); })
  };
}

function restoreSaved(storage: PrologueSaveStorage): PrologueModel {
  const loaded = loadPrologueSave(storage);
  if (loaded.status !== "valid") throw new Error(`Expected a valid checkpoint, got ${loaded.status}`);
  const model = new PrologueModel();
  model.restore(loaded.checkpoint.passageIndex);
  return model;
}

function indexOf(stage: string, lineIndex = 0): number {
  const index = TIMELINE.findIndex(beat => beat.stage === stage && beat.lineIndex === lineIndex);
  if (index < 0) throw new Error(`Missing passage ${stage}:${lineIndex}`);
  return index;
}

describe("versioned prologue checkpoints", () => {
  it("round-trips every passage, title and ending using only a passage index", () => {
    const storage = memoryStorage();
    storage.data.set("got-pov:save:v1", "existing tactical save");
    const narrated = new PrologueModel();
    for (let index = -1; index <= TIMELINE.length; index++) {
      expect(narrated.index).toBe(index);
      expect(savePrologueGame(storage, narrated.index)).toEqual({ ok: true });
      expect(restoreSaved(storage).state).toEqual(narrated.state);
      expect(JSON.parse(storage.data.get(PROLOGUE_SAVE_KEY)!)).toEqual({
        schemaVersion: 1, gameId: "got-prologue", contentVersion: PROLOGUE_CONTENT, passageIndex: index
      });
      if (index === -1) narrated.start();
      else if (index < TIMELINE.length) expect(narrated.advance()).toBe(true);
    }
    expect(storage.data.get("got-pov:save:v1")).toBe("existing tactical save");
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("reconstructs an earlier checkpoint without future deaths, clues, journal or pause state", () => {
    const model = new PrologueModel();
    model.start();
    while (model.advance()) { /* Play the complete narrative before restoring an earlier passage. */ }
    expect(model.state.fates).toEqual({ waymar: "wight", will: "dead", gared: "escaped" });
    model.setPaused(true);
    const storage = memoryStorage();
    const earlier = indexOf("search", 0);
    expect(savePrologueGame(storage, earlier).ok).toBe(true);
    const loaded = loadPrologueSave(storage);
    if (loaded.status !== "valid") throw new Error("Expected a valid checkpoint");
    model.restore(loaded.checkpoint.passageIndex);
    expect(model.state.fates).toEqual({ waymar: "alive", will: "alive", gared: "alive" });
    expect(model.state.clues).toEqual(["fire"]);
    expect(model.state.journal).toHaveLength(earlier + 1);
    expect(model.state.journal.at(-1)).toEqual(TIMELINE[earlier].line);
    expect(model.state.paused).toBe(false);
    expect(model.state.actor).toBe("will");
    expect(model.advance()).toBe(true);
    expect(model.state.clues).toEqual(["fire", "shelter"]);
  });

  it("persists backtracking and restores a completed ending idempotently", () => {
    const storage = memoryStorage();
    const model = new PrologueModel();
    model.restore(TIMELINE.length);
    expect(savePrologueGame(storage, model.index).ok).toBe(true);
    const ending = restoreSaved(storage);
    const before = structuredClone(ending.state);
    ending.restore(TIMELINE.length);
    ending.restore(TIMELINE.length);
    expect(ending.state).toEqual(before);
    expect(ending.advance()).toBe(false);
    expect(ending.previous()).toBe(true);
    expect(ending.state.stage).toBe("escape");
    expect(ending.state.fates.gared).toBe("alive");
    expect(savePrologueGame(storage, ending.index).ok).toBe(true);
    expect(restoreSaved(storage).state).toEqual(ending.state);
  });

  it.each([null, true, "2", [], [2], {}, NaN, Infinity, -Infinity, -2, 0.5, TIMELINE.length + 1, Number.MAX_SAFE_INTEGER])(
    "rejects malformed passage index %j without changing the live model or storage", index => {
      const model = new PrologueModel();
      model.restore(indexOf("risen", 1));
      const before = structuredClone(model.state);
      expect(() => model.restore(index as number)).toThrow(/passage index/);
      expect(model.state).toEqual(before);
      const storage = memoryStorage(JSON.stringify(createPrologueCheckpoint(3)));
      const raw = storage.data.get(PROLOGUE_SAVE_KEY);
      expect(savePrologueGame(storage, index as number).ok).toBe(false);
      expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
      expect(storage.setItem).not.toHaveBeenCalled();
    }
  );

  it("loads reordered valid fields without rewriting the raw checkpoint", () => {
    const raw = JSON.stringify({ passageIndex: 0, contentVersion: PROLOGUE_CONTENT, gameId: "got-prologue", schemaVersion: 1 });
    const storage = memoryStorage(raw);
    expect(loadPrologueSave(storage)).toEqual({ status: "valid", checkpoint: createPrologueCheckpoint(0) });
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it.each([
    "not json", "null", "[]", "true", "{}",
    JSON.stringify({ ...createPrologueCheckpoint(0), schemaVersion: 2 }),
    JSON.stringify({ ...createPrologueCheckpoint(0), gameId: "got-pov" }),
    JSON.stringify({ ...createPrologueCheckpoint(0), contentVersion: "future-opening" }),
    JSON.stringify({ ...createPrologueCheckpoint(0), passageIndex: "0" }),
    JSON.stringify({ ...createPrologueCheckpoint(0), passageIndex: [0] }),
    JSON.stringify({ ...createPrologueCheckpoint(0), passageIndex: TIMELINE.length + 1 }),
    JSON.stringify({ ...createPrologueCheckpoint(0), fates: { will: "alive" } }),
    JSON.stringify({ ...createPrologueCheckpoint(0), journal: [] }),
    JSON.stringify({ schemaVersion: 1, gameId: "got-prologue", passageIndex: 0 }),
    " ".repeat(MAX_PROLOGUE_SAVE_BYTES + 1)
  ])("preserves corrupt or unsupported raw data until explicit replacement: %s", raw => {
    const storage = memoryStorage(raw);
    expect(loadPrologueSave(storage).status).toBe("invalid");
    expect(savePrologueGame(storage, 1).ok).toBe(false);
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(savePrologueGame(storage, 1, { replaceInvalid: true })).toEqual({ ok: true });
    expect(restoreSaved(storage).index).toBe(1);
  });

  it("rejects a non-plain checkpoint and hidden unsupported fields", () => {
    expect(() => validatePrologueCheckpoint(new Date())).toThrow();
    const checkpoint = createPrologueCheckpoint(1);
    Object.defineProperty(checkpoint, "fates", { value: {}, enumerable: false });
    expect(() => validatePrologueCheckpoint(checkpoint)).toThrow(/unsupported fields/);
  });

  it("reports missing and unavailable storage without attempting to overwrite unreadable data", () => {
    const storage = memoryStorage();
    expect(loadPrologueSave(storage)).toEqual({ status: "missing" });
    storage.getItem.mockImplementation(() => { throw new Error("access denied"); });
    expect(loadPrologueSave(storage).status).toBe("unavailable");
    expect(savePrologueGame(storage, 0, { replaceInvalid: true }).ok).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("reports rejected writes while preserving the previous checkpoint", () => {
    const raw = JSON.stringify(createPrologueCheckpoint(2));
    const storage = memoryStorage(raw);
    storage.setItem.mockImplementation(() => { throw new Error("quota exceeded"); });
    expect(savePrologueGame(storage, 3)).toMatchObject({ ok: false, message: expect.stringContaining("did not accept") });
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
  });

  it("never reports a save when the write is silently dropped or readback fails", () => {
    const storage = memoryStorage();
    storage.setItem.mockImplementation(() => {});
    expect(savePrologueGame(storage, 0)).toMatchObject({ ok: false, message: expect.stringContaining("could not be verified") });
    const readFailure = memoryStorage();
    readFailure.setItem.mockImplementation((key, value) => {
      readFailure.data.set(key, value);
      readFailure.getItem.mockImplementation(() => { throw new Error("storage unavailable"); });
    });
    expect(savePrologueGame(readFailure, 0)).toMatchObject({ ok: false, message: expect.stringContaining("could not be verified") });
  });

  it("clears only the prologue key and verifies deletion", () => {
    const storage = memoryStorage(JSON.stringify(createPrologueCheckpoint(5)));
    storage.data.set("got-pov:save:v1", "tactical state");
    expect(deletePrologueSave(storage)).toEqual({ ok: true });
    expect(loadPrologueSave(storage)).toEqual({ status: "missing" });
    expect(storage.data.get("got-pov:save:v1")).toBe("tactical state");
    storage.data.set(PROLOGUE_SAVE_KEY, "preserved");
    storage.removeItem.mockImplementation(() => {});
    expect(deletePrologueSave(storage).ok).toBe(false);
    storage.removeItem.mockImplementation(() => { throw new Error("access denied"); });
    expect(deletePrologueSave(storage).ok).toBe(false);
  });
});
