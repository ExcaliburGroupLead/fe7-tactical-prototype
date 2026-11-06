import { describe, expect, it, vi } from "vitest";
import { TIMELINE } from "../../src/got-prologue/model";
import { createPrologueCheckpoint, PROLOGUE_SAVE_KEY } from "../../src/got-prologue/persistence";
import { applyTutorialAction, createTutorialState, initialTutorialProgress, lessonForPassage, rewindTutorialProgress, type TutorialProgress } from "../../src/got-prologue/tutorial";
import {
  createTutorialCheckpoint,
  deleteTutorialSave,
  loadTutorialSave,
  MAX_TUTORIAL_SAVE_BYTES,
  saveTutorialGame,
  TUTORIAL_SAVE_KEY,
  validateTutorialCheckpoint
} from "../../src/got-prologue/tutorialPersistence";

const TACTICAL_KEY = "got-pov:save:v1";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(TUTORIAL_SAVE_KEY, initial);
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { data.set(key, value); }),
    removeItem: vi.fn((key: string) => { data.delete(key); })
  };
}

/** The current lesson is uncommitted; only the lessons strictly before this passage are complete. */
function prefixAt(index: number): TutorialProgress {
  return { approach: index > 5 ? 2 : 0, clash: index > 16 ? 1 : 0, endTurn: index > 17 ? 1 : 0, escape: index > 27 ? 1 : 0 };
}

describe("interactive prologue checkpoints", () => {
  it("round-trips every passage boundary with exactly its committed lesson prefix", () => {
    const storage = memoryStorage();
    storage.data.set(PROLOGUE_SAVE_KEY, JSON.stringify(createPrologueCheckpoint(TIMELINE.length)));
    storage.data.set(TACTICAL_KEY, "tactical progress");
    for (let index = -1; index <= TIMELINE.length; index++) {
      const progress = prefixAt(index);
      expect(saveTutorialGame(storage, index, progress)).toEqual({ ok: true });
      expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint: {
        schemaVersion: 2, gameId: "got-prologue", contentVersion: "others-return-bcb7860",
        tutorialVersion: "forest-tutorial-v1", passageIndex: index, tutorialProgress: progress
      } });
    }
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(JSON.stringify(createPrologueCheckpoint(TIMELINE.length)));
    expect(storage.data.get(TACTICAL_KEY)).toBe("tactical progress");
    expect(storage.setItem.mock.calls.every(([key]) => key === TUTORIAL_SAVE_KEY)).toBe(true);
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("retains committed Back practice and lesson completion without saving selection or preview", () => {
    const storage = memoryStorage();
    const target = lessonForPassage(5)!.target;
    let runtime = createTutorialState();
    runtime = applyTutorialAction(runtime, 5, { type: "select", actor: "will" });
    runtime = applyTutorialAction(runtime, 5, { type: "preview-move", target });
    runtime = applyTutorialAction(runtime, 5, { type: "back" });
    runtime = applyTutorialAction(runtime, 5, { type: "preview-move", target });
    expect(saveTutorialGame(storage, 5, runtime.progress)).toEqual({ ok: true });
    const loaded = loadTutorialSave(storage);
    if (loaded.status !== "valid") throw new Error("Expected committed tutorial checkpoint");
    expect(loaded.checkpoint.tutorialProgress).toEqual({ approach: 1, clash: 0, endTurn: 0, escape: 0 });
    expect(Object.keys(loaded.checkpoint)).toEqual(["schemaVersion", "gameId", "contentVersion", "tutorialVersion", "passageIndex", "tutorialProgress"]);
    expect(JSON.stringify(loaded.checkpoint)).not.toMatch(/selectedActor|preview|"to"/);
    expect(createTutorialState(loaded.checkpoint.tutorialProgress)).toEqual({
      progress: { approach: 1, clash: 0, endTurn: 0, escape: 0 }, selectedActor: null, preview: null
    });
    runtime = applyTutorialAction(runtime, 5, { type: "wait" });
    expect(runtime.progress.approach).toBe(2);
    expect(loaded.checkpoint.tutorialProgress.approach).toBe(1);
    expect(loadTutorialSave(storage)).toEqual(loaded);
    expect(saveTutorialGame(storage, 5, runtime.progress)).toEqual({ ok: true });
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(5, runtime.progress) });
  });

  it("restores an attack forecast as an uncommitted lesson with no retained target", () => {
    const storage = memoryStorage();
    let runtime = createTutorialState(prefixAt(16));
    runtime = applyTutorialAction(runtime, 16, { type: "select", actor: "waymar" });
    runtime = applyTutorialAction(runtime, 16, { type: "target", target: "other" });
    expect(saveTutorialGame(storage, 16, runtime.progress)).toEqual({ ok: true });
    const loaded = loadTutorialSave(storage);
    if (loaded.status !== "valid") throw new Error("Expected committed tutorial checkpoint");
    const restored = createTutorialState(loaded.checkpoint.tutorialProgress);
    expect(restored).toEqual({ progress: { approach: 2, clash: 0, endTurn: 0, escape: 0 }, selectedActor: null, preview: null });
    expect(() => applyTutorialAction(restored, 16, { type: "confirm-attack" })).toThrow(/forecast/);
  });

  it("detaches checkpoint progress and accepts the atomic end-turn passage transition", () => {
    const progress: TutorialProgress = { approach: 2, clash: 1, endTurn: 1, escape: 0 };
    const checkpoint = createTutorialCheckpoint(18, progress);
    progress.endTurn = 0;
    expect(checkpoint.tutorialProgress.endTurn).toBe(1);
    const storage = memoryStorage();
    expect(saveTutorialGame(storage, 18, checkpoint.tutorialProgress)).toEqual({ ok: true });
    expect(saveTutorialGame(storage, 18, progress).ok).toBe(false);
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint });
  });

  it("persists backtracking after pruning the reached lesson and every future milestone", () => {
    const storage = memoryStorage();
    const complete: TutorialProgress = { approach: 2, clash: 1, endTurn: 1, escape: 1 };
    expect(saveTutorialGame(storage, TIMELINE.length, complete).ok).toBe(true);
    const earlier = rewindTutorialProgress(complete, 16);
    expect(earlier).toEqual({ approach: 2, clash: 0, endTurn: 0, escape: 0 });
    expect(saveTutorialGame(storage, 16, earlier).ok).toBe(true);
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(16, earlier) });
    const firstLesson = rewindTutorialProgress(complete, 5);
    expect(firstLesson).toEqual(initialTutorialProgress());
    expect(saveTutorialGame(storage, 5, firstLesson).ok).toBe(true);
    expect(saveTutorialGame(storage, 5, complete).ok).toBe(false);
  });

  it("loads valid reordered fields without rewriting or consulting an older story save", () => {
    const checkpoint = createTutorialCheckpoint(5, { ...initialTutorialProgress(), approach: 1 });
    const raw = JSON.stringify({ tutorialProgress: checkpoint.tutorialProgress, passageIndex: 5, tutorialVersion: checkpoint.tutorialVersion,
      contentVersion: checkpoint.contentVersion, gameId: checkpoint.gameId, schemaVersion: checkpoint.schemaVersion });
    const storage = memoryStorage(raw);
    storage.data.set(PROLOGUE_SAVE_KEY, "broken older story");
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint });
    expect(storage.getItem).toHaveBeenCalledExactlyOnceWith(TUTORIAL_SAVE_KEY);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.data.get(TUTORIAL_SAVE_KEY)).toBe(raw);
  });

  it.each([-1, 5, 16, 27, TIMELINE.length])("reports legacy passage %s without inferring any completed tutorial lessons", index => {
    const storage = memoryStorage();
    const checkpoint = createPrologueCheckpoint(index);
    const raw = JSON.stringify(checkpoint);
    storage.data.set(PROLOGUE_SAVE_KEY, raw);
    const loaded = loadTutorialSave(storage);
    expect(loaded).toMatchObject({ status: "legacy", checkpoint, message: expect.stringContaining("no lessons have been marked complete") });
    expect(loaded).not.toHaveProperty("tutorialProgress");
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(saveTutorialGame(storage, -1, initialTutorialProgress())).toEqual({ ok: true });
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint: createTutorialCheckpoint(-1, initialTutorialProgress()) });
  });

  it.each(["{broken legacy", "null", JSON.stringify({ ...createPrologueCheckpoint(5), contentVersion: "future-story" })])(
    "preserves an invalid legacy raw value while allowing a separate fresh tutorial: %s", raw => {
      const storage = memoryStorage();
      storage.data.set(PROLOGUE_SAVE_KEY, raw);
      expect(loadTutorialSave(storage)).toEqual({ status: "legacy", message: expect.stringContaining("could not be loaded and has been kept unchanged") });
      expect(storage.setItem).not.toHaveBeenCalled();
      expect(saveTutorialGame(storage, -1, initialTutorialProgress())).toEqual({ ok: true });
      expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(raw);
      expect(storage.getItem.mock.calls.filter(([key]) => key === PROLOGUE_SAVE_KEY)).toHaveLength(1);
    }
  );

  const valid = createTutorialCheckpoint(0, initialTutorialProgress());
  it.each([
    "not json", "null", "[]", "true", "{}",
    JSON.stringify({ ...valid, schemaVersion: 1 }),
    JSON.stringify({ ...valid, gameId: "got-pov" }),
    JSON.stringify({ ...valid, contentVersion: "future-story" }),
    JSON.stringify({ ...valid, tutorialVersion: "future-tutorial" }),
    JSON.stringify({ ...valid, passageIndex: "0" }),
    JSON.stringify({ ...valid, passageIndex: [0] }),
    JSON.stringify({ ...valid, passageIndex: -2 }),
    JSON.stringify({ ...valid, passageIndex: TIMELINE.length + 1 }),
    JSON.stringify({ ...valid, passageIndex: 0.5 }),
    JSON.stringify({ ...valid, tutorialProgress: { ...valid.tutorialProgress, approach: "0" } }),
    JSON.stringify({ ...valid, tutorialProgress: { ...valid.tutorialProgress, approach: [0] } }),
    JSON.stringify({ ...valid, tutorialProgress: { ...valid.tutorialProgress, approach: 1 } }),
    JSON.stringify({ ...valid, tutorialProgress: { ...valid.tutorialProgress, escape: 1 } }),
    JSON.stringify({ ...valid, passageIndex: 6 }),
    JSON.stringify({ ...valid, passageIndex: 28, tutorialProgress: { approach: 2, clash: 1, endTurn: 1, escape: 0 } }),
    JSON.stringify({ ...valid, tutorialProgress: { ...valid.tutorialProgress, preview: "move" } }),
    JSON.stringify({ ...valid, tutorialProgress: {} }),
    JSON.stringify({ ...valid, selectedActor: "will" }),
    JSON.stringify({ ...valid, preview: "attack" }),
    JSON.stringify({ ...valid, tutorialProgress: undefined }),
    " ".repeat(MAX_TUTORIAL_SAVE_BYTES + 1)
  ])("preserves corrupt v2 and refuses fallback or automatic replacement: %s", raw => {
    const storage = memoryStorage(raw);
    storage.data.set(PROLOGUE_SAVE_KEY, JSON.stringify(createPrologueCheckpoint(TIMELINE.length)));
    expect(loadTutorialSave(storage).status).toBe("invalid");
    expect(storage.getItem).toHaveBeenCalledExactlyOnceWith(TUTORIAL_SAVE_KEY);
    expect(saveTutorialGame(storage, 0, initialTutorialProgress()).ok).toBe(false);
    expect(storage.data.get(TUTORIAL_SAVE_KEY)).toBe(raw);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.removeItem).not.toHaveBeenCalled();
    expect(saveTutorialGame(storage, 0, initialTutorialProgress(), { replaceInvalid: true })).toEqual({ ok: true });
    expect(loadTutorialSave(storage)).toEqual({ status: "valid", checkpoint: valid });
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe(JSON.stringify(createPrologueCheckpoint(TIMELINE.length)));
  });

  it("rejects non-plain and hidden unsupported fields rather than silently stripping runtime state", () => {
    expect(() => validateTutorialCheckpoint(new Date())).toThrow();
    const checkpoint = createTutorialCheckpoint(0, initialTutorialProgress());
    Object.defineProperty(checkpoint, "preview", { value: null });
    expect(() => validateTutorialCheckpoint(checkpoint)).toThrow(/unsupported fields/);
    const progress = Object.assign(initialTutorialProgress(), { selectedActor: "will" });
    const storage = memoryStorage(JSON.stringify(valid));
    expect(saveTutorialGame(storage, 0, progress).ok).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("distinguishes missing and unreadable storage without any mutation", () => {
    const storage = memoryStorage();
    expect(loadTutorialSave(storage)).toEqual({ status: "missing" });
    storage.getItem.mockImplementation(() => { throw new Error("access denied"); });
    expect(loadTutorialSave(storage).status).toBe("unavailable");
    expect(saveTutorialGame(storage, 0, initialTutorialProgress(), { replaceInvalid: true }).ok).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    storage.getItem.mockImplementation(key => {
      if (key === PROLOGUE_SAVE_KEY) throw new Error("legacy storage unavailable");
      return null;
    });
    expect(loadTutorialSave(storage).status).toBe("unavailable");
  });

  it("reports quota failures and a silently dropped write without claiming success", () => {
    const raw = JSON.stringify(valid);
    const storage = memoryStorage(raw);
    storage.setItem.mockImplementation(() => { throw new Error("quota exceeded"); });
    expect(saveTutorialGame(storage, 1, initialTutorialProgress())).toMatchObject({ ok: false, message: expect.stringContaining("did not accept") });
    expect(storage.data.get(TUTORIAL_SAVE_KEY)).toBe(raw);
    storage.setItem.mockImplementation(() => {});
    expect(saveTutorialGame(storage, 1, initialTutorialProgress())).toMatchObject({ ok: false, message: expect.stringContaining("could not be verified") });
    expect(storage.data.get(TUTORIAL_SAVE_KEY)).toBe(raw);
  });

  it("reports an unverifiable write if readback becomes unavailable", () => {
    const storage = memoryStorage();
    storage.setItem.mockImplementation((key, value) => {
      storage.data.set(key, value);
      storage.getItem.mockImplementation(() => { throw new Error("storage became unavailable"); });
    });
    expect(saveTutorialGame(storage, 0, initialTutorialProgress())).toMatchObject({ ok: false, message: expect.stringContaining("could not be verified") });
  });

  it("deletes only v2 and verifies deletion while preserving legacy and tactical saves", () => {
    const storage = memoryStorage(JSON.stringify(valid));
    storage.data.set(PROLOGUE_SAVE_KEY, "legacy story");
    storage.data.set(TACTICAL_KEY, "tactical save");
    expect(deleteTutorialSave(storage)).toEqual({ ok: true });
    expect(storage.removeItem).toHaveBeenCalledExactlyOnceWith(TUTORIAL_SAVE_KEY);
    expect(storage.data.get(PROLOGUE_SAVE_KEY)).toBe("legacy story");
    expect(storage.data.get(TACTICAL_KEY)).toBe("tactical save");
    storage.data.set(TUTORIAL_SAVE_KEY, "preserved");
    storage.removeItem.mockImplementation(() => {});
    expect(deleteTutorialSave(storage).ok).toBe(false);
    expect(storage.data.get(TUTORIAL_SAVE_KEY)).toBe("preserved");
    storage.removeItem.mockImplementation(() => { throw new Error("access denied"); });
    expect(deleteTutorialSave(storage).ok).toBe(false);
  });
});
