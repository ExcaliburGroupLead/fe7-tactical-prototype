import { getClassBenefits, getLevel } from "../gameplay-lab/progression";
import { validateBattle } from "./battle";
import { createBattleUnits, encounter, playerIds, povProgression, POV_CAMPAIGN_CONTENT, POV_CONTENT, POV_FE7_CONTENT, POV_FE7_SAVE_KEY, POV_RELEASE_CONTENT, POV_RELEASE_SAVE_KEY, POV_RULESET, POV_SAVE_KEY, rewardPolicy } from "./catalog";
import { validateRewardLedger } from "./rewards";
import type { BattleState, BattleUnit, Party, PartyMember, PovState, RewardLedger } from "./types";

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type SaveResult = { ok: true } | { ok: false; message: string };
export type LoadResult =
  | { status: "missing" }
  | { status: "valid"; state: PovState }
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string };

export const MAX_SAVE_BYTES = 256 * 1024;
const rootClasses = { guard: "soldier", bow: "archer", medic: "field-medic" };

function requireSave(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function record(value: unknown, label: string): Record<string, unknown> {
  requireSave(value !== null && typeof value === "object" && !Array.isArray(value), `${label} must be an object.`);
  const prototype = Object.getPrototypeOf(value);
  requireSave(prototype === Object.prototype || prototype === null, `${label} must be a plain object.`);
  return value as Record<string, unknown>;
}

function fields(value: Record<string, unknown>, required: string[], optional: string[] = []): void {
  const allowed = new Set([...required, ...optional]);
  requireSave(Object.keys(value).every(key => allowed.has(key)), "Save contains unsupported fields.");
  requireSave(required.every(key => Object.hasOwn(value, key)), "Save is missing required fields.");
}

function shortText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
}

function validateParty(value: unknown): asserts value is Party {
  const party = record(value, "Party");
  fields(party, playerIds);
  for (const id of playerIds) {
    const member = record(party[id], "Party member");
    fields(member, ["id", "name", "rootClassId", "progression", "growthSeed"]);
    requireSave(member.id === id && shortText(member.name), "Party member identity is invalid.");
    requireSave(member.rootClassId === rootClasses[id], "Saved party has an unsupported starting class.");
    requireSave(Number.isSafeInteger(member.growthSeed) && Number(member.growthSeed) >= 0 && Number(member.growthSeed) <= 0xffffffff, "Saved growth seed is invalid.");
    const progression = record(member.progression, "Progression");
    fields(progression, ["schemaVersion", "rulesetId", "classId", "xp", "learnedAbilityIds", "advancementHistory"]);
    requireSave(shortText(progression.classId) && povProgression.classDefinitions.some(entry => entry.id === progression.classId), "Saved class is unknown.");
    requireSave(Array.isArray(progression.advancementHistory) && progression.advancementHistory[0] === rootClasses[id], "Saved class history starts outside the allowed class path.");
    const typed = member as unknown as PartyMember;
    getLevel(typed.progression, povProgression);
    getClassBenefits(typed.progression, povProgression);
  }
}

function validateLedger(value: unknown): asserts value is RewardLedger {
  const ledger = record(value, "Reward ledger");
  fields(ledger, ["processedEventIds", "pendingXp", "careByTarget", "applied"], ["outcome"]);
  const pending = record(ledger.pendingXp, "Pending XP");
  fields(pending, playerIds);
  const care = record(ledger.careByTarget, "Care rewards");
  requireSave(Object.keys(care).every(id => playerIds.includes(id as typeof playerIds[number])), "Care reward target is unknown.");
  requireSave(Array.isArray(ledger.processedEventIds) && ledger.processedEventIds.length <= 5000, "Reward ledger is too large.");
  validateRewardLedger(ledger as unknown as RewardLedger, rewardPolicy);
}

function validateUnitFields(unit: unknown): asserts unit is BattleUnit {
  const value = record(unit, "Battle unit");
  fields(value, ["id", "name", "team", "classId", "position", "hp", "maxHp", "power", "guard", "movement", "minRange", "maxRange", "healingPower", "healingCharges", "moved", "acted"], ["attackSpeed", "loadoutId", "fe7"]);
  requireSave(shortText(value.id) && shortText(value.name) && shortText(value.classId), "Battle unit identity is invalid.");
  fields(record(value.position, "Unit position"), ["x", "y"]);
  if (value.fe7 !== undefined) fields(record(value.fe7, "FE7 unit inputs"), ["skill", "speed", "luck", "constitution", "magic", "resistance", "weaponId", "weaponUses"]);
}

function sameProgression(left: PartyMember, right: PartyMember): boolean {
  const a = left.progression;
  const b = right.progression;
  return a.schemaVersion === b.schemaVersion && a.rulesetId === b.rulesetId && a.classId === b.classId && a.xp === b.xp &&
    sameArray(a.learnedAbilityIds, b.learnedAbilityIds) && sameArray(a.advancementHistory, b.advancementHistory);
}

function sameArray(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

/** Structural and ruleset consistency, not proof that a local save was earned. */
export function validatePovState(value: unknown): asserts value is PovState {
  const state = record(value, "Save");
  fields(state, ["schemaVersion", "gameId", "rulesetId", "contentVersion", "growthMode", "screen", "party", "battle", "rewards", "checkpoint"]);
  requireSave(state.schemaVersion === 1 && state.gameId === "got-pov", "This save format is not supported.");
  requireSave(state.rulesetId === POV_RULESET && (state.contentVersion === POV_CONTENT || state.contentVersion === POV_CAMPAIGN_CONTENT || state.contentVersion === POV_RELEASE_CONTENT || state.contentVersion === POV_FE7_CONTENT), "This save belongs to a different ruleset or content version.");
  requireSave(state.growthMode === "fixed" || state.growthMode === "seeded-random", "Saved growth policy is unknown.");
  requireSave(typeof state.screen === "string" && ["briefing", "battle", "results"].includes(state.screen), "Saved screen is unknown.");
  validateParty(state.party);
  const checkpoint = record(state.checkpoint, "Encounter checkpoint");
  fields(checkpoint, ["party", "rewards"], ["rngState"]);
  validateParty(checkpoint.party);
  validateLedger(state.rewards);
  validateLedger(checkpoint.rewards);
  const saved = state as unknown as PovState;
  const checkpointLedger = saved.checkpoint.rewards;
  requireSave(!checkpointLedger.applied && checkpointLedger.outcome === undefined && checkpointLedger.processedEventIds.length === 0 && Object.keys(checkpointLedger.careByTarget).length === 0 && playerIds.every(id => checkpointLedger.pendingXp[id] === 0), "Encounter checkpoint must contain a fresh reward ledger.");

  const battle = record(state.battle, "Battle");
  fields(battle, ["instanceId", "encounterId", "turn", "phase", "units", "objectiveSecured", "eventSequence", "log"], ["outcome", "combatModel", "rngState"]);
  requireSave(shortText(battle.instanceId) && Array.isArray(battle.units), "Battle identity or units are invalid.");
  requireSave(Array.isArray(battle.log) && battle.log.length <= 100 && battle.log.every(line => typeof line === "string" && line.length <= 1000), "Battle log is invalid or too large.");
  for (const unit of battle.units) validateUnitFields(unit);
  validateBattle(battle as unknown as BattleState);
  requireSave((saved.contentVersion === POV_RELEASE_CONTENT) === (saved.battle.combatModel === "exchange"), "Combat model does not match the saved content contract.");
  requireSave((saved.contentVersion === POV_FE7_CONTENT) === (saved.battle.combatModel === "fe7"), "FE7 combat model does not match the saved content contract.");
  requireSave(saved.battle.combatModel === "fe7" ? Number.isSafeInteger(saved.checkpoint.rngState) && saved.checkpoint.rngState! >= 0 && saved.checkpoint.rngState! <= 0xffffffff : saved.checkpoint.rngState === undefined, "Encounter checkpoint RNG does not match the combat model.");
  requireSave(saved.contentVersion !== POV_CONTENT || saved.battle.encounterId === encounter.id, "Legacy content supports only the first encounter.");
  if (saved.battle.encounterId !== encounter.id) requireSave(saved.battle.instanceId === `${saved.battle.encounterId}:1`, "Campaign battle identity does not match its encounter.");
  const templates = createBattleUnits(saved.checkpoint.party, saved.growthMode, saved.battle.encounterId, saved.battle.combatModel);
  requireSave(saved.battle.units.length === templates.length, "Battle roster does not match this encounter.");
  for (const expected of templates) {
    const unit = saved.battle.units.find(entry => entry.id === expected.id);
    requireSave(unit, "Battle roster is missing a required unit.");
    for (const key of ["name", "team", "classId", "maxHp", "power", "guard", "movement", "minRange", "maxRange", "healingPower"] as const) {
      requireSave(unit[key] === expected[key], "Battle statistics do not match the encounter checkpoint.");
    }
    if (expected.fe7) {
      requireSave(unit.fe7, "Saved FE7 combat inputs are missing.");
      for (const key of ["skill", "speed", "luck", "constitution", "magic", "resistance", "weaponId"] as const) requireSave(unit.fe7[key] === expected.fe7[key], "Saved FE7 statistics do not match the encounter checkpoint.");
      requireSave(unit.fe7.weaponUses <= expected.fe7.weaponUses, "Saved weapon uses exceed the encounter allocation.");
    }
    requireSave(unit.healingCharges <= expected.healingCharges, "Saved healing supplies exceed the encounter allocation.");
    requireSave(unit.attackSpeed === expected.attackSpeed && unit.loadoutId === expected.loadoutId, "Saved speed or fixed equipment does not match the encounter checkpoint.");
  }
  const prefix = `${saved.battle.instanceId}:`;
  for (const id of saved.rewards.processedEventIds) {
    requireSave(typeof id === "string" && id.startsWith(prefix), "Reward event belongs to another encounter.");
    const suffix = id.slice(prefix.length);
    requireSave(/^[1-9]\d*$/.test(suffix) && Number.isSafeInteger(Number(suffix)) && Number(suffix) <= saved.battle.eventSequence, "Reward event sequence is invalid.");
  }

  requireSave(saved.rewards.outcome === saved.battle.outcome, "Battle outcome and reward ledger disagree.");
  if (saved.screen === "results") requireSave(saved.battle.outcome !== undefined, "Results require a completed encounter.");
  else requireSave(saved.battle.outcome === undefined && !saved.rewards.applied, "An active encounter cannot contain completed rewards.");
  const victorious = saved.screen === "results" && saved.battle.outcome === "victory";
  requireSave(saved.rewards.applied === victorious, "Victory progression must be committed exactly once with results.");

  for (const id of playerIds) {
    const member = saved.party[id];
    const origin = saved.checkpoint.party[id];
    requireSave(member.id === origin.id && member.name === origin.name && member.rootClassId === origin.rootClassId && member.growthSeed === origin.growthSeed, "Party identity changed during the encounter.");
    if (!victorious) requireSave(sameProgression(member, origin), "Progression changed before victory rewards were committed.");
    else {
      const cap = povProgression.levelThresholds.at(-1)!;
      const expectedXp = origin.progression.xp + Math.min(saved.rewards.pendingXp[id], cap - origin.progression.xp);
      requireSave(member.progression.xp === expectedXp, "Saved progression does not match the committed mission reward.");
      requireSave(sameArray(member.progression.learnedAbilityIds, origin.progression.learnedAbilityIds), "Mission rewards cannot add unsupported learned abilities.");
      requireSave(origin.progression.advancementHistory.every((classId, index) => member.progression.advancementHistory[index] === classId), "Promotion history must extend the encounter checkpoint.");
    }
  }
  if (saved.battle.combatModel === "fe7" && saved.battle.eventSequence === 0) requireSave(saved.battle.rngState === saved.checkpoint.rngState, "A fresh encounter must retain its checkpoint RNG.");
  if (saved.screen === "briefing") {
    requireSave(saved.battle.turn === 1 && saved.battle.phase === "player" && saved.battle.eventSequence === 0 && !saved.battle.objectiveSecured && saved.rewards.processedEventIds.length === 0 && playerIds.every(id => saved.rewards.pendingXp[id] === 0), "Briefing cannot contain battle progress.");
    requireSave(templates.every(expected => {
      const unit = saved.battle.units.find(entry => entry.id === expected.id)!;
      return unit.hp === expected.hp && unit.healingCharges === expected.healingCharges &&
        unit.position.x === expected.position.x && unit.position.y === expected.position.y &&
        unit.moved === expected.moved && unit.acted === expected.acted && unit.fe7?.weaponUses === expected.fe7?.weaponUses;
    }), "Briefing roster must match the fresh encounter.");
  }
}

function byteSize(payload: string): number { return new TextEncoder().encode(payload).byteLength; }

function validateSaveKey(key: string): void {
  requireSave(key === POV_SAVE_KEY || key === POV_RELEASE_SAVE_KEY || key === POV_FE7_SAVE_KEY, "Unsupported game save key.");
}

function validateStorageContract(key: string, state: PovState): void {
  validateSaveKey(key);
  requireSave((key === POV_RELEASE_SAVE_KEY) === (state.contentVersion === POV_RELEASE_CONTENT) &&
    (key === POV_FE7_SAVE_KEY) === (state.contentVersion === POV_FE7_CONTENT), "Save content does not match this game's storage namespace.");
}

export function loadSave(storage: SaveStorage, key = POV_SAVE_KEY): LoadResult {
  let payload: string | null;
  try { validateSaveKey(key); payload = storage.getItem(key); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the saved game could not be read." }; }
  if (payload === null) return { status: "missing" };
  try {
    requireSave(byteSize(payload) <= MAX_SAVE_BYTES, "Saved game exceeds the supported size.");
    const state: unknown = JSON.parse(payload);
    validatePovState(state);
    validateStorageContract(key, state);
    return { status: "valid", state };
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : "Unsupported saved data.";
    // Loading is intentionally read-only: recovery must be an explicit UI action.
    return { status: "invalid", message: `Saved game could not be loaded. ${detail}` };
  }
}

export function saveGame(storage: SaveStorage, state: PovState, key = POV_SAVE_KEY): SaveResult {
  let payload: string;
  try {
    validatePovState(state);
    validateStorageContract(key, state);
    payload = JSON.stringify(state);
    requireSave(byteSize(payload) <= MAX_SAVE_BYTES, "Saved game exceeds the supported size.");
  } catch { return { ok: false, message: "This game state could not be saved safely." }; }
  try { storage.setItem(key, payload); }
  catch { return { ok: false, message: "Browser storage did not accept the saved game." }; }
  try {
    if (storage.getItem(key) !== payload) return { ok: false, message: "The saved game could not be verified in browser storage." };
  } catch { return { ok: false, message: "The save write could not be verified because browser storage is unavailable." }; }
  return { ok: true };
}

export function deleteSave(storage: SaveStorage, key = POV_SAVE_KEY): SaveResult {
  try {
    validateSaveKey(key);
    storage.removeItem(key);
    if (storage.getItem(key) !== null) return { ok: false, message: "The saved game could not be cleared." };
    return { ok: true };
  } catch { return { ok: false, message: "Browser storage did not allow clearing the saved game." }; }
}
