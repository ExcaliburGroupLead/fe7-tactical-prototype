import type { StorySaveResult, StorySaveStorage } from "./persistence";

/** Tiny save used for strictly ordered scenes/lessons, with a distinct content and storage identity. */
export function orderedCheckpoint(key: string, content: string, first: number, last: number) {
  const valid = (index: unknown): index is number => Number.isInteger(index) && Number(index) >= first && Number(index) <= last;
  function load(storage: StorySaveStorage) {
    let raw: string | null;
    try { raw = storage.getItem(key); }
    catch { return {status: "unavailable", message: "The saved checkpoint could not be read."} as const; }
    if (raw === null) return {status: "missing"} as const;
    try {
      if (raw.length > 512) throw new Error();
      const value: unknown = JSON.parse(raw);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
      const record = value as Record<string, unknown>;
      if (Object.keys(record).length !== 3 || record.version !== 1 || record.content !== content || !valid(record.index)) throw new Error();
      return {status: "valid", checkpoint: {passageIndex: record.index}} as const;
    } catch { return {status: "invalid", message: "This checkpoint is damaged or belongs to a different scene. It was kept."} as const; }
  }
  function save(storage: StorySaveStorage, index: number, replaceInvalid = false): StorySaveResult {
    if (!valid(index)) return {ok: false, message: "This checkpoint is out of range."};
    const existing = load(storage);
    if (existing.status === "unavailable" || existing.status === "invalid" && !replaceInvalid) return {ok: false, message: existing.message};
    const payload = JSON.stringify({version: 1, content, index});
    try {
      storage.setItem(key, payload);
      if (storage.getItem(key) !== payload) throw new Error();
      return {ok: true};
    } catch { return {ok: false, message: "The checkpoint write could not be verified."}; }
  }
  return {load, save};
}
