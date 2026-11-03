import { assertPassageIndex } from "./model";

export const PROLOGUE_SAVE_KEY = "got-prologue:save:v1";
export const PROLOGUE_CONTENT = "others-return-bcb7860";
export const MAX_PROLOGUE_SAVE_BYTES = 1024;

/** Only a passage boundary is persisted. Narrative state is reconstructed by PrologueModel.restore. */
export interface PrologueCheckpoint {
  schemaVersion: 1;
  gameId: "got-prologue";
  contentVersion: typeof PROLOGUE_CONTENT;
  passageIndex: number;
}

export interface PrologueSaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type PrologueSaveResult = { ok: true } | { ok: false; message: string };
export type PrologueLoadResult =
  | { status: "missing" }
  | { status: "valid"; checkpoint: PrologueCheckpoint }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string };

export function createPrologueCheckpoint(passageIndex: number): PrologueCheckpoint {
  assertPassageIndex(passageIndex);
  return { schemaVersion: 1, gameId: "got-prologue", contentVersion: PROLOGUE_CONTENT, passageIndex };
}

export function validatePrologueCheckpoint(value: unknown): asserts value is PrologueCheckpoint {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new Error("The prologue checkpoint must be an object.");
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null)
    throw new Error("The prologue checkpoint must be a plain object.");
  const checkpoint = value as Record<string, unknown>;
  const required = ["schemaVersion", "gameId", "contentVersion", "passageIndex"];
  if (Reflect.ownKeys(checkpoint).length !== required.length || !required.every(key => Object.hasOwn(checkpoint, key)))
    throw new Error("The prologue checkpoint contains missing or unsupported fields.");
  if (checkpoint.schemaVersion !== 1 || checkpoint.gameId !== "got-prologue")
    throw new Error("This prologue save format is not supported.");
  if (checkpoint.contentVersion !== PROLOGUE_CONTENT)
    throw new Error("This checkpoint belongs to a different prologue content version.");
  assertPassageIndex(checkpoint.passageIndex);
}

function byteSize(payload: string): number { return new TextEncoder().encode(payload).byteLength; }

/** Reading never rewrites or removes an invalid or unsupported checkpoint. */
export function loadPrologueSave(storage: PrologueSaveStorage): PrologueLoadResult {
  let payload: string | null;
  try { payload = storage.getItem(PROLOGUE_SAVE_KEY); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the prologue checkpoint could not be read." }; }
  if (payload === null) return { status: "missing" };
  try {
    if (byteSize(payload) > MAX_PROLOGUE_SAVE_BYTES) throw new Error("The prologue checkpoint exceeds the supported size.");
    const checkpoint: unknown = JSON.parse(payload);
    validatePrologueCheckpoint(checkpoint);
    return { status: "valid", checkpoint };
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : "Unsupported checkpoint data.";
    return { status: "invalid", message: `The prologue checkpoint could not be loaded. ${detail}` };
  }
}

/** Invalid existing data requires an explicit replacement decision by the player. */
export function savePrologueGame(
  storage: PrologueSaveStorage,
  passageIndex: number,
  options: { replaceInvalid?: boolean } = {}
): PrologueSaveResult {
  let payload: string;
  try { payload = JSON.stringify(createPrologueCheckpoint(passageIndex)); }
  catch { return { ok: false, message: "This prologue passage could not be saved safely." }; }
  const existing = loadPrologueSave(storage);
  if (existing.status === "unavailable") return { ok: false, message: existing.message };
  if (existing.status === "invalid" && options.replaceInvalid !== true)
    return { ok: false, message: "The existing prologue checkpoint was preserved. Confirm replacement before saving over it." };
  try { storage.setItem(PROLOGUE_SAVE_KEY, payload); }
  catch { return { ok: false, message: "Browser storage did not accept the prologue checkpoint." }; }
  try {
    if (storage.getItem(PROLOGUE_SAVE_KEY) !== payload)
      return { ok: false, message: "The prologue checkpoint could not be verified in browser storage." };
  } catch { return { ok: false, message: "The prologue save write could not be verified because browser storage is unavailable." }; }
  return { ok: true };
}

/** Call only for an explicit clear/replacement action; other game saves remain untouched. */
export function deletePrologueSave(storage: PrologueSaveStorage): PrologueSaveResult {
  try {
    storage.removeItem(PROLOGUE_SAVE_KEY);
    if (storage.getItem(PROLOGUE_SAVE_KEY) !== null)
      return { ok: false, message: "The prologue checkpoint could not be cleared." };
    return { ok: true };
  } catch { return { ok: false, message: "Browser storage did not allow clearing the prologue checkpoint." }; }
}
