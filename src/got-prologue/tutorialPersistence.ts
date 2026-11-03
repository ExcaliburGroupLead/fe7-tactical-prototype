import { assertPassageIndex } from "./model";
import {
  loadPrologueSave,
  PROLOGUE_CONTENT,
  type PrologueCheckpoint,
  type PrologueSaveStorage,
  type PrologueSaveResult
} from "./persistence";
import { TUTORIAL_VERSION, validateTutorialProgress, type TutorialProgress } from "./tutorial";

export const TUTORIAL_SAVE_KEY = "got-prologue:save:v2";
/** Release progress is independent of both the stable tutorial and story-only saves. */
export const RELEASE_TUTORIAL_SAVE_KEY = "got-prologue:release:v1";
export type TutorialSaveKey = typeof TUTORIAL_SAVE_KEY | typeof RELEASE_TUTORIAL_SAVE_KEY;
/** Runtime frame protocol identity; the checkpoint separately pins the original story content. */
export const TUTORIAL_CONTENT_ID = "others-return-tutorial-v1";
export const MAX_TUTORIAL_SAVE_BYTES = 4096;

/** Only committed milestones are stored; selection and action previews belong to the current UI. */
export interface TutorialCheckpoint {
  schemaVersion: 2;
  gameId: "got-prologue";
  contentVersion: typeof PROLOGUE_CONTENT;
  tutorialVersion: typeof TUTORIAL_VERSION;
  passageIndex: number;
  tutorialProgress: TutorialProgress;
}

export type TutorialSaveResult = PrologueSaveResult;
export type TutorialLoadResult =
  | { status: "missing" }
  | { status: "valid"; checkpoint: TutorialCheckpoint }
  | { status: "legacy"; message: string; checkpoint?: PrologueCheckpoint }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string };

export function createTutorialCheckpoint(passageIndex: number, tutorialProgress: TutorialProgress): TutorialCheckpoint {
  assertPassageIndex(passageIndex);
  validateTutorialProgress(tutorialProgress, passageIndex);
  const checkpoint: TutorialCheckpoint = {
    schemaVersion: 2,
    gameId: "got-prologue",
    contentVersion: PROLOGUE_CONTENT,
    tutorialVersion: TUTORIAL_VERSION,
    passageIndex,
    tutorialProgress: { ...tutorialProgress }
  };
  validateTutorialCheckpoint(checkpoint);
  return checkpoint;
}

export function validateTutorialCheckpoint(value: unknown): asserts value is TutorialCheckpoint {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new Error("The tutorial checkpoint must be an object.");
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null)
    throw new Error("The tutorial checkpoint must be a plain object.");
  const checkpoint = value as Record<string, unknown>;
  const required = ["schemaVersion", "gameId", "contentVersion", "tutorialVersion", "passageIndex", "tutorialProgress"];
  if (Reflect.ownKeys(checkpoint).length !== required.length || !required.every(key => Object.hasOwn(checkpoint, key)))
    throw new Error("The tutorial checkpoint contains missing or unsupported fields.");
  if (checkpoint.schemaVersion !== 2 || checkpoint.gameId !== "got-prologue")
    throw new Error("This tutorial save format is not supported.");
  if (checkpoint.contentVersion !== PROLOGUE_CONTENT || checkpoint.tutorialVersion !== TUTORIAL_VERSION)
    throw new Error("This checkpoint belongs to a different story or tutorial version.");
  assertPassageIndex(checkpoint.passageIndex);
  validateTutorialProgress(checkpoint.tutorialProgress, checkpoint.passageIndex);
}

function parseTutorialPayload(payload: string): Extract<TutorialLoadResult, { status: "valid" | "invalid" }> {
  try {
    if (new TextEncoder().encode(payload).byteLength > MAX_TUTORIAL_SAVE_BYTES)
      throw new Error("The tutorial checkpoint exceeds the supported size.");
    const checkpoint: unknown = JSON.parse(payload);
    validateTutorialCheckpoint(checkpoint);
    return { status: "valid", checkpoint };
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : "Unsupported checkpoint data.";
    return { status: "invalid", message: `The tutorial checkpoint could not be loaded. ${detail}` };
  }
}

function knownSaveKey(key: unknown): key is TutorialSaveKey {
  return key === TUTORIAL_SAVE_KEY || key === RELEASE_TUTORIAL_SAVE_KEY;
}

/** A legacy story index never supplies completed lessons. Release loads never consult older streams. */
export function loadTutorialSave(storage: PrologueSaveStorage, key: TutorialSaveKey = TUTORIAL_SAVE_KEY): TutorialLoadResult {
  if (!knownSaveKey(key)) return { status: "invalid", message: "This tutorial save namespace is not supported." };
  let payload: string | null;
  try { payload = storage.getItem(key); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the tutorial checkpoint could not be read." }; }
  if (payload !== null) return parseTutorialPayload(payload);
  if (key === RELEASE_TUTORIAL_SAVE_KEY) return { status: "missing" };
  const legacy = loadPrologueSave(storage);
  if (legacy.status === "missing" || legacy.status === "unavailable") return legacy;
  if (legacy.status === "valid") return {
    status: "legacy",
    checkpoint: legacy.checkpoint,
    message: "An earlier story-only checkpoint has been kept unchanged. Start the interactive tutorial from the beginning; no lessons have been marked complete."
  };
  return {
    status: "legacy",
    message: "An earlier story-only checkpoint could not be loaded and has been kept unchanged. Start the interactive tutorial from the beginning; no lessons have been marked complete."
  };
}

/** Writes only the selected tutorial stream; older story and sibling tutorial data stay untouched. */
export function saveTutorialGame(
  storage: PrologueSaveStorage,
  passageIndex: number,
  tutorialProgress: TutorialProgress,
  options: { replaceInvalid?: boolean; key?: TutorialSaveKey } = {}
): TutorialSaveResult {
  const key = options.key === undefined ? TUTORIAL_SAVE_KEY : options.key;
  if (!knownSaveKey(key)) return { ok: false, message: "This tutorial save namespace is not supported." };
  let payload: string;
  try { payload = JSON.stringify(createTutorialCheckpoint(passageIndex, tutorialProgress)); }
  catch { return { ok: false, message: "This tutorial passage and its committed progress could not be saved safely." }; }
  let existing: string | null;
  try { existing = storage.getItem(key); }
  catch { return { ok: false, message: "Browser storage is unavailable; the tutorial checkpoint could not be read." }; }
  if (existing !== null && parseTutorialPayload(existing).status === "invalid" && options.replaceInvalid !== true)
    return { ok: false, message: "The existing tutorial checkpoint was preserved. Confirm replacement before saving over it." };
  try { storage.setItem(key, payload); }
  catch { return { ok: false, message: "Browser storage did not accept the tutorial checkpoint." }; }
  try {
    if (storage.getItem(key) !== payload)
      return { ok: false, message: "The tutorial checkpoint could not be verified in browser storage." };
  } catch { return { ok: false, message: "The tutorial save write could not be verified because browser storage is unavailable." }; }
  return { ok: true };
}

/** Explicit clear of this tutorial stream only; sibling tutorial, story and tactical saves are preserved. */
export function deleteTutorialSave(storage: PrologueSaveStorage, key: TutorialSaveKey = TUTORIAL_SAVE_KEY): TutorialSaveResult {
  if (!knownSaveKey(key)) return { ok: false, message: "This tutorial save namespace is not supported." };
  try {
    storage.removeItem(key);
    if (storage.getItem(key) !== null)
      return { ok: false, message: "The tutorial checkpoint could not be cleared." };
    return { ok: true };
  } catch { return { ok: false, message: "Browser storage did not allow clearing the tutorial checkpoint." }; }
}
