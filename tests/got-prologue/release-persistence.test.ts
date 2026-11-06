import { describe, expect, it, vi } from "vitest";
import { TIMELINE } from "../../src/got-prologue/model";
import { createPrologueCheckpoint, PROLOGUE_SAVE_KEY } from "../../src/got-prologue/persistence";
import { initialTutorialProgress, type TutorialProgress } from "../../src/got-prologue/tutorial";
import {
  createTutorialCheckpoint,
  deleteTutorialSave,
  loadTutorialSave,
  RELEASE_TUTORIAL_SAVE_KEY,
  saveTutorialGame,
  TUTORIAL_SAVE_KEY,
  type TutorialSaveKey
} from "../../src/got-prologue/tutorialPersistence";

function storage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); })
  };
}

function prefixAt(index: number): TutorialProgress {
  return { approach: index > 5 ? 2 : 0, clash: index > 16 ? 1 : 0, endTurn: index > 17 ? 1 : 0, escape: index > 27 ? 1 : 0 };
}

describe("release tutorial save isolation", () => {
  it("starts missing without reading valid or corrupt legacy tutorial/story streams", () => {
    for (const oldTutorial of ["{corrupt", JSON.stringify(createTutorialCheckpoint(TIMELINE.length, prefixAt(TIMELINE.length)))]) {
      const saved = storage();
      saved.data.set(TUTORIAL_SAVE_KEY, oldTutorial);
      saved.data.set(PROLOGUE_SAVE_KEY, JSON.stringify(createPrologueCheckpoint(TIMELINE.length)));
      const before = new Map(saved.data);
      expect(loadTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY)).toEqual({ status: "missing" });
      expect(saved.getItem).toHaveBeenCalledExactlyOnceWith(RELEASE_TUTORIAL_SAVE_KEY);
      expect(saved.setItem).not.toHaveBeenCalled();
      expect(saved.removeItem).not.toHaveBeenCalled();
      expect(saved.data).toEqual(before);
    }
  });

  it("round-trips release passage boundaries without changing sibling saves", () => {
    const saved = storage();
    saved.data.set(TUTORIAL_SAVE_KEY, "preserved stable tutorial bytes");
    saved.data.set(PROLOGUE_SAVE_KEY, "preserved story bytes");
    saved.data.set("got-pov:save:v1", "preserved stable tactics bytes");
    saved.data.set("got-pov:release:v1", "preserved release tactics bytes");
    for (let index = -1; index <= TIMELINE.length; index++) {
      const progress = prefixAt(index);
      expect(saveTutorialGame(saved, index, progress, { key: RELEASE_TUTORIAL_SAVE_KEY })).toEqual({ ok: true });
      expect(loadTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(index, progress) });
    }
    expect(saved.data.get(TUTORIAL_SAVE_KEY)).toBe("preserved stable tutorial bytes");
    expect(saved.data.get(PROLOGUE_SAVE_KEY)).toBe("preserved story bytes");
    expect(saved.data.get("got-pov:save:v1")).toBe("preserved stable tactics bytes");
    expect(saved.data.get("got-pov:release:v1")).toBe("preserved release tactics bytes");
    expect(saved.setItem.mock.calls.every(([key]) => key === RELEASE_TUTORIAL_SAVE_KEY)).toBe(true);
  });

  it("retains default legacy lookup and independent progress in both tutorial streams", () => {
    const saved = storage();
    const story = createPrologueCheckpoint(16);
    saved.data.set(PROLOGUE_SAVE_KEY, JSON.stringify(story));
    expect(saveTutorialGame(saved, TIMELINE.length, prefixAt(TIMELINE.length), { key: RELEASE_TUTORIAL_SAVE_KEY }).ok).toBe(true);
    expect(loadTutorialSave(saved)).toMatchObject({ status: "legacy", checkpoint: story });
    const practicedBack: TutorialProgress = { ...initialTutorialProgress(), approach: 1 };
    expect(saveTutorialGame(saved, 5, practicedBack).ok).toBe(true);
    expect(loadTutorialSave(saved)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(5, practicedBack) });
    expect(loadTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(TIMELINE.length, prefixAt(TIMELINE.length)) });
  });

  it("preserves corrupt release data until replacement and resets only the chosen stream", () => {
    const saved = storage();
    const legacy = JSON.stringify(createTutorialCheckpoint(5, { ...initialTutorialProgress(), approach: 1 }));
    saved.data.set(TUTORIAL_SAVE_KEY, legacy);
    saved.data.set(PROLOGUE_SAVE_KEY, "older story bytes");
    saved.data.set(RELEASE_TUTORIAL_SAVE_KEY, "{broken release data");
    expect(loadTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY).status).toBe("invalid");
    expect(saveTutorialGame(saved, -1, initialTutorialProgress(), { key: RELEASE_TUTORIAL_SAVE_KEY }).ok).toBe(false);
    expect(saved.data.get(RELEASE_TUTORIAL_SAVE_KEY)).toBe("{broken release data");
    expect(saveTutorialGame(saved, -1, initialTutorialProgress(), { key: RELEASE_TUTORIAL_SAVE_KEY, replaceInvalid: true })).toEqual({ ok: true });
    expect(loadTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(-1, initialTutorialProgress()) });
    expect(saved.data.get(TUTORIAL_SAVE_KEY)).toBe(legacy);
    expect(saved.data.get(PROLOGUE_SAVE_KEY)).toBe("older story bytes");
    expect(deleteTutorialSave(saved, RELEASE_TUTORIAL_SAVE_KEY)).toEqual({ ok: true });
    expect(saved.data.has(RELEASE_TUTORIAL_SAVE_KEY)).toBe(false);
    expect(loadTutorialSave(saved)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(5, { ...initialTutorialProgress(), approach: 1 }) });
  });

  it("rejects invalid committed progress before any release or legacy storage write", () => {
    const saved = storage();
    const before = JSON.stringify(createTutorialCheckpoint(-1, initialTutorialProgress()));
    saved.data.set(RELEASE_TUTORIAL_SAVE_KEY, before);
    const impossible: TutorialProgress = { approach: 0, clash: 1, endTurn: 0, escape: 0 };
    expect(saveTutorialGame(saved, 16, impossible, { key: RELEASE_TUTORIAL_SAVE_KEY, replaceInvalid: true }).ok).toBe(false);
    expect(saved.setItem).not.toHaveBeenCalled();
    expect(saved.data.get(RELEASE_TUTORIAL_SAVE_KEY)).toBe(before);
    expect(saved.data.has(TUTORIAL_SAVE_KEY)).toBe(false);
  });

  it("reports unavailable, rejected and unverifiable release storage without false success", () => {
    const readDenied = { getItem() { throw new Error("denied"); }, setItem: vi.fn(), removeItem: vi.fn() };
    expect(loadTutorialSave(readDenied, RELEASE_TUTORIAL_SAVE_KEY).status).toBe("unavailable");
    expect(saveTutorialGame(readDenied, -1, initialTutorialProgress(), { key: RELEASE_TUTORIAL_SAVE_KEY }).ok).toBe(false);
    expect(readDenied.setItem).not.toHaveBeenCalled();
    const writeDenied = { getItem: vi.fn((_key: string) => null), setItem() { throw new Error("denied"); }, removeItem: vi.fn() };
    expect(saveTutorialGame(writeDenied, -1, initialTutorialProgress(), { key: RELEASE_TUTORIAL_SAVE_KEY }).ok).toBe(false);
    expect(writeDenied.getItem).toHaveBeenCalledExactlyOnceWith(RELEASE_TUTORIAL_SAVE_KEY);
    const unverified = { getItem: vi.fn((_key: string) => null), setItem: vi.fn(), removeItem: vi.fn() };
    expect(saveTutorialGame(unverified, -1, initialTutorialProgress(), { key: RELEASE_TUTORIAL_SAVE_KEY })).toMatchObject({ ok: false, message: expect.stringMatching(/verified/) });
    expect(unverified.getItem.mock.calls.every(([key]) => key === RELEASE_TUTORIAL_SAVE_KEY)).toBe(true);
    expect(unverified.removeItem).not.toHaveBeenCalled();
  });

  it("rejects unknown namespaces instead of writing another game's key", () => {
    for (const key of ["got-pov:release:v1", "", null] as unknown as TutorialSaveKey[]) {
      const saved = storage();
      expect(loadTutorialSave(saved, key).status).toBe("invalid");
      expect(saveTutorialGame(saved, -1, initialTutorialProgress(), { key }).ok).toBe(false);
      expect(deleteTutorialSave(saved, key).ok).toBe(false);
      expect(saved.getItem).not.toHaveBeenCalled();
      expect(saved.setItem).not.toHaveBeenCalled();
      expect(saved.removeItem).not.toHaveBeenCalled();
    }
  });
});
