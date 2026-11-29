import type { StorySaveStorage } from "./persistence";

export const STALE_CHECKPOINT = "Stored progress differs from the checkpoint this tab last verified. Reload saved progress before saving again.";

export const UNREADABLE_CHECKPOINT = "The saved checkpoint could not be read. Current progress is still open in this tab.";
export type CheckpointComparison = "match" | "changed" | "unreadable";
export function checkpointComparisonMessage(comparison: Exclude<CheckpointComparison, "match">): string {
  return comparison === "changed" ? STALE_CHECKPOINT : UNREADABLE_CHECKPOINT;
}

/** One session's expected bytes, observed by the actual initial loader and
 * advanced only after the existing writer verifies a successful write.
 * This protects sequential writes; localStorage compare/write is not atomic. */
export function createCheckpointGuard(storage: StorySaveStorage, saveKey: string) {
  let expected: string | null | undefined;
  let stale = false;
  const compare = (): CheckpointComparison => {
    if (stale) return "changed";
    if (expected === undefined) return "unreadable";
    try {
      if (storage.getItem(saveKey) === expected) return "match";
      stale = true; return "changed";
    } catch { return "unreadable"; }
  };
  return {
    load<T>(read: (storage: StorySaveStorage) => T): T {
      expected = undefined; stale = false;
      return read({
        ...storage,
        getItem(key) {
          const bytes = storage.getItem(key);
          if (key === saveKey) expected = bytes;
          return bytes;
        }
      });
    },
    compare,
    // Only an explicit recovery restart may inspect a previously unread key,
    // and the caller must still display and validate its confirmation.
    observeUnread(): boolean {
      try { if (expected === undefined) expected = storage.getItem(saveKey); return true; }
      catch { return false; }
    },
    write<T extends {ok: boolean; message?: string}>(save: (storage: StorySaveStorage) => T): T | {ok: false; message: string} {
      const first = compare();
      if (first !== "match") return {ok: false, message: checkpointComparisonMessage(first)};
      let written: string | undefined;
      let failure: "changed" | "unreadable" | undefined;
      const result = save({
        ...storage,
        getItem(key) {
          let bytes: string | null;
          try { bytes = storage.getItem(key); }
          catch (error) { if (key === saveKey) failure = "unreadable"; throw error; }
          // A normal writer can reject unexpectedly invalid bytes before reaching
          // setItem. Classify that observed change here as well. During readback,
          // unchanged baseline bytes mean the write failed, not a conflict.
          if (key === saveKey && bytes !== expected && bytes !== written) {
            failure = "changed"; stale = true; throw new Error(STALE_CHECKPOINT);
          }
          return bytes;
        },
        setItem(key, value) {
          if (key !== saveKey) throw new Error("Unexpected checkpoint key");
          const boundary = compare();
          if (boundary !== "match") { failure = boundary; throw new Error(checkpointComparisonMessage(boundary)); }
          storage.setItem(key, value);
          written = value;
        }
      });
      if (failure) return {ok: false, message: checkpointComparisonMessage(failure)};
      if (result.ok && written !== undefined) expected = written;
      return result;
    }
  };
}
