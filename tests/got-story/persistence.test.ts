import { describe, expect, it, vi } from "vitest";
import { WolvesModel, TIMELINE } from "../../src/got-wolves/model";
import { SecretsModel } from "../../src/got-secrets/model";
import { CLIMB_INDEX, PASSAGES, EXCHANGES } from "../../src/got-secrets/story";
import { createStoryCheckpoint, deleteStorySave, loadStorySave, saveStoryGame, validateStoryCheckpoint,
  STORY_SAVE_KEYS, STORY_PASSAGE_COUNTS, MAX_STORY_SAVE_BYTES } from "../../src/got-story/persistence";
import type { StoryChapter } from "../../src/got-story/bridge";
function storage() {
  const data = new Map<string, string>();
  return { data, getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); }) };
}
function restore(store: ReturnType<typeof storage>, chapter: StoryChapter) {
  const loaded = loadStorySave(store, chapter);
  if (loaded.status !== "valid") throw new Error("Expected a valid chapter save");
  const model = chapter === "wolves" ? new WolvesModel() : new SecretsModel();
  model.restore(loaded.checkpoint.passageIndex);
  return model;
}

describe("strict chapter checkpoints", () => {
  for (const chapter of ["wolves", "secrets"] as const) {
    it(`${chapter} round-trips title, every passage and ending without touching other saves`, () => {
      const store = storage();
      store.data.set("got-prologue:save:v2", "tutorial"); store.data.set("got-pov:release:save:v1", "tactics");
      const other = chapter === "wolves" ? "secrets" : "wolves";
      store.data.set(STORY_SAVE_KEYS[other], "other chapter");
      for (let index = -1; index <= STORY_PASSAGE_COUNTS[chapter]; index++) {
        expect(saveStoryGame(store, chapter, index)).toEqual({ ok: true });
        expect(restore(store, chapter).index).toBe(index);
        const value = JSON.parse(store.data.get(STORY_SAVE_KEYS[chapter])!);
        expect(Object.keys(value)).toEqual(["schemaVersion", "chapter", "contentVersion", "passageIndex"]);
        expect(value).toEqual(createStoryCheckpoint(chapter, index));
      }
      expect(store.data.get(STORY_SAVE_KEYS[other])).toBe("other chapter");
      expect(store.data.get("got-prologue:save:v2")).toBe("tutorial");
      expect(store.data.get("got-pov:release:save:v1")).toBe("tactics");
    });
    it(`${chapter} preserves corrupt, future and oversized saves until explicit replacement`, () => {
      for (const raw of ["not json", "x".repeat(MAX_STORY_SAVE_BYTES + 1), JSON.stringify({ ...createStoryCheckpoint(chapter, 1), contentVersion: "future" })]) {
        const store = storage(); store.data.set(STORY_SAVE_KEYS[chapter], raw);
        expect(loadStorySave(store, chapter).status).toBe("invalid");
        expect(saveStoryGame(store, chapter, 0).ok).toBe(false);
        expect(store.data.get(STORY_SAVE_KEYS[chapter])).toBe(raw);
        expect(store.setItem).not.toHaveBeenCalled();
        expect(saveStoryGame(store, chapter, -1, { replaceInvalid: true })).toEqual({ ok: true });
        expect(restore(store, chapter).index).toBe(-1);
      }
    });
    it(`${chapter} rejects extra flags, URLs, arrays, wrong identities and invalid indices`, () => {
      const valid = createStoryCheckpoint(chapter, 0);
      for (const value of [null, [], Object.create(valid), { ...valid, url: "/untrusted" }, { ...valid, heard: 3 },
        { ...valid, schemaVersion: 2 }, { ...valid, chapter: chapter === "wolves" ? "secrets" : "wolves" },
        { ...valid, [Symbol("x")]: 1 }, ...[-2, STORY_PASSAGE_COUNTS[chapter] + 1, 0.5, NaN, Infinity, "2"].map(passageIndex => ({ ...valid, passageIndex }))]) {
        expect(() => validateStoryCheckpoint(chapter, value)).toThrow();
      }
    });
  }
  it("reports unavailable reads, rejected writes and unverifiable writes truthfully", () => {
    const store = storage(); store.getItem.mockImplementation(() => { throw new Error("blocked"); });
    expect(loadStorySave(store, "wolves").status).toBe("unavailable");
    expect(saveStoryGame(store, "wolves", 0).ok).toBe(false); expect(store.setItem).not.toHaveBeenCalled();
    const quota = storage(); quota.setItem.mockImplementation(() => { throw new Error("quota"); });
    expect(saveStoryGame(quota, "wolves", 0).ok).toBe(false);
    const silent = storage(); silent.setItem.mockImplementation(() => {});
    expect(saveStoryGame(silent, "wolves", 0).ok).toBe(false);
    const lostRead = storage(); lostRead.getItem.mockReturnValueOnce(null).mockImplementation(() => { throw new Error("lost"); });
    expect(saveStoryGame(lostRead, "wolves", 0).ok).toBe(false);
  });
  it("explicit deletion clears just one chapter and verifies removal", () => {
    const store = storage(); saveStoryGame(store, "wolves", 5); saveStoryGame(store, "secrets", 3);
    const secrets = store.data.get(STORY_SAVE_KEYS.secrets);
    expect(deleteStorySave(store, "wolves")).toEqual({ ok: true });
    expect(loadStorySave(store, "wolves").status).toBe("missing");
    expect(store.data.get(STORY_SAVE_KEYS.secrets)).toBe(secrets);
    store.removeItem.mockImplementation(() => {});
    expect(deleteStorySave(store, "secrets").ok).toBe(false);
  });
});

describe("canonical state reconstruction", () => {
  it("rebuilds Wolves ownership, execution and journal, including rewinding an ending", () => {
    const model = new WolvesModel(); model.restore(TIMELINE.length);
    expect(model.state.gared).toBe("dead"); expect(Object.keys(model.state.owners)).toHaveLength(6);
    expect(model.state.pupsFound).toBe(6);
    model.restore(0); expect(model.state.gared).toBe("alive"); expect(model.state.owners).toEqual({});
    expect(model.state.journal).toHaveLength(1); expect(model.state.paused).toBe(false);
  });
  it("reload at the climb never invents completed climbing or heard exchanges", () => {
    const model = new SecretsModel(); model.restore(CLIMB_INDEX);
    model.setHeard(2); model.completeClimb();
    const store = storage(); saveStoryGame(store, "secrets", model.index);
    const restored = restore(store, "secrets") as SecretsModel;
    expect(restored.state.stage).toBe("climb"); expect(restored.state.heard).toBe(0);
    expect(restored.state.climbComplete).toBe(false); expect(restored.advance()).toBe(false);
    expect(restored.state.journal.some(line => EXCHANGES.some(exchange => exchange.text === line.text))).toBe(false);
  });
  it("only advancing beyond a completed climb persists the completed passage; Previous requires replay", () => {
    const model = new SecretsModel(); model.restore(CLIMB_INDEX);
    expect(model.advance()).toBe(false); model.setHeard(3); expect(model.advance()).toBe(false);
    model.completeClimb(); expect(model.advance()).toBe(true);
    const store = storage(); saveStoryGame(store, "secrets", model.index);
    const restored = restore(store, "secrets") as SecretsModel;
    expect(restored.state.stage).toBe("secret"); expect(restored.state.heard).toBe(3);
    expect(restored.state.journal.filter(line => EXCHANGES.some(exchange => exchange.text === line.text))).toHaveLength(3);
    restored.restore(CLIMB_INDEX); expect(restored.state.heard).toBe(0); expect(restored.state.climbComplete).toBe(false);
    saveStoryGame(store, "secrets", restored.index);
    expect((restore(store, "secrets") as SecretsModel).advance()).toBe(false);
  });
  it("restores the surviving ending and rejects invalid restore values atomically", () => {
    const models = [new WolvesModel(), new SecretsModel()];
    for (const model of models) {
      model.restore(model.total); const state = structuredClone(model.state);
      for (const index of [-2, model.total + 1, 0.5, NaN, Infinity]) {
        expect(() => model.restore(index)).toThrow(); expect(model.state).toEqual(state);
      }
      model.restart(); expect(model.index).toBe(-1);
    }
    const secrets = new SecretsModel(); secrets.restore(PASSAGES.length);
    expect(secrets.state.bran).toBe("survived"); expect(secrets.state.stage).toBe("ending");
  });
});
