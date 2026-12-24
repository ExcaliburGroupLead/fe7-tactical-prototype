import { committedBattleSnapshot, validateBattleSnapshot } from "../rules/battleSnapshot";
import type { GameState } from "../rules/types";
import { assertStoryPassage, createStoryCheckpoint, type StoryLoadResult, type StorySaveResult, type StorySaveStorage } from "../got-story/persistence";
import { CLIMB_INDEX } from "./story";
import { createTacticalTowerScenario, tacticalTowerMode, validateTacticalTowerEvents, TACTICAL_TOWER_CONTENT_ID, type TacticalTowerEvents } from "./tacticalTower";

export const CANONICAL_SECRETS_SAVE_KEY = "got-story:secrets-canonical:save:v1";
export const MAX_CANONICAL_SECRETS_BYTES = 256 * 1024;
export interface CanonicalSecretsState {
  schemaVersion: 1;
  contentId: typeof TACTICAL_TOWER_CONTENT_ID;
  passageIndex: number;
  battle: GameState;
  events: TacticalTowerEvents;
}
export type CanonicalSecretsLoad = {status: "missing"} | {status: "valid"; state: CanonicalSecretsState} | {status: "invalid" | "unavailable"; message: string};
/** The chapter index is projected from the same validated load used for the
 * battle/events. It must not be read separately and combined with another save. */
export function canonicalSecretsStoryCheckpoint(loaded: CanonicalSecretsLoad): StoryLoadResult {
  return loaded.status === "valid" ? {status: "valid", checkpoint: createStoryCheckpoint("secrets", loaded.state.passageIndex)} : loaded;
}
export function createCanonicalSecrets(): CanonicalSecretsState {
  return {schemaVersion: 1, contentId: TACTICAL_TOWER_CONTENT_ID, passageIndex: -1, battle: createTacticalTowerScenario(), events: {heard: 0}};
}
export function validateCanonicalSecrets(value: unknown): asserts value is CanonicalSecretsState {
  if (!value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw new Error("Invalid canonical chapter record.");
  const raw = value as Record<string, unknown>, keys = ["schemaVersion", "contentId", "passageIndex", "battle", "events"];
  if (Reflect.ownKeys(raw).length !== keys.length || !keys.every(key => Object.hasOwn(raw, key)) || raw.schemaVersion !== 1 || raw.contentId !== TACTICAL_TOWER_CONTENT_ID) throw new Error("Unsupported canonical chapter version or fields.");
  assertStoryPassage("secrets", raw.passageIndex);
  const template = createTacticalTowerScenario();
  validateBattleSnapshot(raw.battle, template); validateTacticalTowerEvents(raw.events, raw.battle);
  if (raw.passageIndex < CLIMB_INDEX && (JSON.stringify(raw.battle) !== JSON.stringify(template) || raw.events.heard !== 0)) throw new Error("Tower progress cannot precede its chapter passage.");
  if (raw.passageIndex > CLIMB_INDEX && tacticalTowerMode(raw.battle, raw.events) !== "complete") throw new Error("Hear every tower exchange before continuing the chapter.");
}

export function updateCanonicalSecretsPassage(state: CanonicalSecretsState, passageIndex: number): CanonicalSecretsState {
  validateCanonicalSecrets(state);
  const next = {...structuredClone(state), passageIndex}; validateCanonicalSecrets(next); return next;
}
export function updateCanonicalTower(state: CanonicalSecretsState, battle: GameState, events: TacticalTowerEvents = state.events): CanonicalSecretsState {
  validateCanonicalSecrets(state);
  if (state.passageIndex !== CLIMB_INDEX) throw new Error("The canonical tower is not the active chapter passage.");
  validateBattleSnapshot(battle, createTacticalTowerScenario()); validateTacticalTowerEvents(events, battle);
  const next = {...structuredClone(state), battle: committedBattleSnapshot(battle), events: {...events}};
  validateCanonicalSecrets(next); return next;
}
export function loadCanonicalSecrets(storage: StorySaveStorage): CanonicalSecretsLoad {
  let raw: string | null;
  try { raw = storage.getItem(CANONICAL_SECRETS_SAVE_KEY); }
  catch { return {status: "unavailable", message: "The canonical chapter save could not be read. Existing data is untouched."}; }
  if (raw === null) return {status: "missing"};
  try {
    if (new TextEncoder().encode(raw).byteLength > MAX_CANONICAL_SECRETS_BYTES) throw new Error("Oversized chapter save.");
    const state: unknown = JSON.parse(raw); validateCanonicalSecrets(state); return {status: "valid", state};
  } catch { return {status: "invalid", message: "The canonical chapter save is damaged or incompatible. It was preserved. Restart explicitly to replace it; legacy and other campaign saves stay untouched."}; }
}
export function saveCanonicalSecrets(storage: StorySaveStorage, state: CanonicalSecretsState, options: {replaceInvalid?: boolean} = {}): StorySaveResult {
  let payload: string;
  try {
    validateCanonicalSecrets(state); payload = JSON.stringify(state);
    if (new TextEncoder().encode(payload).byteLength > MAX_CANONICAL_SECRETS_BYTES) throw new Error("Oversized chapter save.");
  } catch { return {ok: false, message: "The canonical chapter state could not be saved safely."}; }
  const existing = loadCanonicalSecrets(storage);
  if (existing.status === "unavailable") return {ok: false, message: existing.message};
  if (existing.status === "invalid" && !options.replaceInvalid) return {ok: false, message: existing.message};
  try {
    storage.setItem(CANONICAL_SECRETS_SAVE_KEY, payload);
    if (storage.getItem(CANONICAL_SECRETS_SAVE_KEY) !== payload) throw new Error("Save verification failed.");
    return {ok: true};
  } catch { return {ok: false, message: "The canonical chapter save could not be written or verified. Progress is kept only in this open page."}; }
}

/** A failed initial read remains a write barrier for this session, even if a
 * later storage read succeeds. Only a fresh reload or explicit restart resolves
 * the unknown checkpoint; autosave must not replace it with a default state. */
export function createCanonicalSecretsWriter(storage: StorySaveStorage, initial: CanonicalSecretsLoad) {
  let blocked = initial.status === "invalid" || initial.status === "unavailable";
  const warning = initial.status === "invalid" || initial.status === "unavailable" ? initial.message : undefined;
  return {
    get warning() { return blocked ? warning : undefined; },
    authorizeRestart() { blocked = false; },
    save(state: CanonicalSecretsState, options: {replaceInvalid?: boolean} = {}, guarded = storage): StorySaveResult {
      if (blocked) return {ok: false, message: warning!};
      return saveCanonicalSecrets(guarded, state, options);
    }
  };
}
