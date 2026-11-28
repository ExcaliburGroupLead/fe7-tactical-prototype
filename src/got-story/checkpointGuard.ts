import type { StorySaveStorage } from "./persistence";

export const STALE_CHECKPOINT = "Saved progress changed in another tab or window. Reload saved progress before saving again. The stored checkpoint was kept.";

/** One session's expected bytes, observed by the actual initial loader and
 * advanced only after the existing writer verifies a successful write.
 * This protects sequential writes; localStorage compare/write is not atomic. */
export function createCheckpointGuard(storage: StorySaveStorage, saveKey: string) {
  let expected: string | null | undefined;
  let stale = false;
  const compare = () => {
    if (stale || expected === undefined) return false;
    try {
      if (storage.getItem(saveKey) === expected) return true;
      stale = true; return false;
    } catch { return false; }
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
    matches: compare,
    // A user-requested recovery restart can inspect a previously unread key
    // before showing its explicit replacement confirmation. Autosave cannot.
    observeUnread(): boolean {
      try { if (expected === undefined) expected = storage.getItem(saveKey); return true; }
      catch { return false; }
    },
    write<T extends {ok: boolean; message?: string}>(save: (storage: StorySaveStorage) => T): T | {ok: false; message: string} {
      // Check before the normal validators can short-circuit on a newly invalid
      // value, and again at setItem after validation and serialization.
      if (!compare()) return {ok: false, message: STALE_CHECKPOINT};
      let written: string | undefined, changed = false;
      const result = save({
        ...storage,
        setItem(key, value) {
          if (key !== saveKey || !compare()) { changed = true; throw new Error(STALE_CHECKPOINT); }
          storage.setItem(key, value);
          written = value;
        }
      });
      if (changed) return {ok: false, message: STALE_CHECKPOINT};
      if (result.ok && written !== undefined) expected = written;
      return result;
    }
  };
}
