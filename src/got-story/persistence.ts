import { TIMELINE } from "../got-wolves/model";
import { DIRECTED_PASSAGES, PASSAGES } from "../got-secrets/story";
import { SECRETS_DIRECTED_CONTENT, SECRETS_DIRECTED_SAVE_KEY, STORY_CONTENT, type StoryChapter } from "./bridge";

export type StorySaveSlot = StoryChapter | "secrets-directed";
const chapterFor = (slot: StorySaveSlot): StoryChapter => slot === "secrets-directed" ? "secrets" : slot;
const contentFor = (slot: StorySaveSlot): string => slot === "secrets-directed" ? SECRETS_DIRECTED_CONTENT : STORY_CONTENT[slot];
export const STORY_SAVE_KEYS = { wolves: "got-story:wolves:save:v1", secrets: "got-story:secrets:save:v1", "secrets-directed": SECRETS_DIRECTED_SAVE_KEY } as const;
export const STORY_PASSAGE_COUNTS = { wolves: TIMELINE.length, secrets: PASSAGES.length, "secrets-directed": DIRECTED_PASSAGES.length } as const;
export const MAX_STORY_SAVE_BYTES = 1024;
export interface StoryCheckpoint {
  schemaVersion: 1;
  chapter: StoryChapter;
  contentVersion: string;
  passageIndex: number;
}
export interface StorySaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
export type StorySaveResult = { ok: true } | { ok: false; message: string };
export type StoryLoadResult = { status: "missing" } | { status: "valid"; checkpoint: StoryCheckpoint } |
  { status: "invalid" | "unavailable"; message: string };

export function assertStoryPassage(chapter: StorySaveSlot, value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < -1 || value > STORY_PASSAGE_COUNTS[chapter])
    throw new Error("The saved chapter passage is outside its supported range.");
}
export function createStoryCheckpoint(chapter: StorySaveSlot, passageIndex: number): StoryCheckpoint {
  assertStoryPassage(chapter, passageIndex);
  return { schemaVersion: 1, chapter: chapterFor(chapter), contentVersion: contentFor(chapter), passageIndex };
}
export function validateStoryCheckpoint(chapter: StorySaveSlot, value: unknown): asserts value is StoryCheckpoint {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error("The chapter checkpoint must be a plain object.");
  const save = value as Record<string, unknown>;
  const keys = ["schemaVersion", "chapter", "contentVersion", "passageIndex"];
  if (Reflect.ownKeys(save).length !== keys.length || !keys.every(key => Object.hasOwn(save, key)))
    throw new Error("The chapter checkpoint contains missing or unsupported fields.");
  if (save.schemaVersion !== 1 || save.chapter !== chapterFor(chapter) || save.contentVersion !== contentFor(chapter))
    throw new Error("This checkpoint belongs to a different chapter or content version.");
  assertStoryPassage(chapter, save.passageIndex);
}

/** Read-only on missing, corrupt, incompatible and oversized data. */
export function loadStorySave(storage: StorySaveStorage, chapter: StorySaveSlot): StoryLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(STORY_SAVE_KEYS[chapter]); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable. This chapter cannot resume its saved place." }; }
  if (raw === null) return { status: "missing" };
  try {
    if (new TextEncoder().encode(raw).byteLength > MAX_STORY_SAVE_BYTES) throw new Error("The chapter checkpoint is too large.");
    const checkpoint: unknown = JSON.parse(raw);
    validateStoryCheckpoint(chapter, checkpoint);
    return { status: "valid", checkpoint };
  } catch {
    return { status: "invalid", message: "This chapter's saved place is damaged or belongs to another version. It has been preserved; restart explicitly to replace it." };
  }
}

/** No model flags, tower coordinates, partial listening, URLs or tactical rewards are serialized. */
export function saveStoryGame(storage: StorySaveStorage, chapter: StorySaveSlot, passageIndex: number,
  options: { replaceInvalid?: boolean } = {}): StorySaveResult {
  let payload: string;
  try { payload = JSON.stringify(createStoryCheckpoint(chapter, passageIndex)); }
  catch { return { ok: false, message: "This chapter passage could not be saved safely." }; }
  const existing = loadStorySave(storage, chapter);
  if (existing.status === "unavailable") return { ok: false, message: existing.message };
  if (existing.status === "invalid" && !options.replaceInvalid)
    return { ok: false, message: "The unusable saved place was preserved. Restart explicitly before replacing it." };
  try {
    storage.setItem(STORY_SAVE_KEYS[chapter], payload);
    if (storage.getItem(STORY_SAVE_KEYS[chapter]) !== payload)
      return { ok: false, message: "The chapter save could not be verified. Your current place is only kept in this open page." };
    return { ok: true };
  } catch { return { ok: false, message: "Browser storage did not accept or verify this chapter save. Your current place is only kept in this open page." }; }
}

/** Only use after an explicit chapter reset; all other game saves remain untouched. */
export function deleteStorySave(storage: StorySaveStorage, chapter: StorySaveSlot): StorySaveResult {
  try {
    storage.removeItem(STORY_SAVE_KEYS[chapter]);
    if (storage.getItem(STORY_SAVE_KEYS[chapter]) !== null) throw new Error("Not removed");
    return { ok: true };
  } catch { return { ok: false, message: "Browser storage did not allow clearing this chapter's saved place." }; }
}
