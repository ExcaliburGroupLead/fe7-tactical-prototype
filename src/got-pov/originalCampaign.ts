import type { BattleController } from "../battleController";
import { restoreBattleController } from "../battleSnapshotController";
import { createPlayableScenario } from "../content/playableScenario";
import { committedBattleSnapshot, validateBattleSnapshot } from "../rules/battleSnapshot";
import { evaluateObjective, type ObjectiveResult } from "../rules/objectives";
import type { GameState } from "../rules/types";
import { getEncounter } from "./catalog";
import type { SaveResult, SaveStorage } from "./persistence";

export const ORIGINAL_SAVE_KEY = "got-original:save:v1";
export const ORIGINAL_ENCOUNTER_NAMES = ["Eastern Watchpost", "Ridge Patrol", "Beacon Road"] as const;
export interface OriginalCampaign {
  schemaVersion: 1;
  gameId: "got-original";
  stageIndex: number;
  screen: "briefing" | "battle" | "results";
  battle: GameState;
  checkpoint: GameState;
}
export type OriginalLoadResult = { status: "missing" } | { status: "valid"; state: OriginalCampaign } |
  { status: "invalid" | "unavailable"; message: string };
const MAX_BYTES = 256 * 1024;
const integer = (value: unknown, min: number, max: number) => Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max;
function requireOriginal(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function object(value: unknown, label: string): Record<string, unknown> {
  requireOriginal(value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value)), `${label} must be a plain object.`);
  return value as Record<string, unknown>;
}
function fields(value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []) {
  const allowed = new Set([...required, ...optional]);
  requireOriginal(required.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key => allowed.has(key)), "Original save contains missing or unsupported fields.");
}
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value).filter(([, entry]) => entry !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => `${JSON.stringify(key)}:${stable(entry)}`).join(",")}}`;
  return JSON.stringify(value);
}
const equal = (a: unknown, b: unknown) => stable(a) === stable(b);

export function originalEncounterName(stageIndex: number): string {
  requireOriginal(integer(stageIndex, 0, ORIGINAL_ENCOUNTER_NAMES.length - 1), "Unknown original trial.");
  return ORIGINAL_ENCOUNTER_NAMES[stageIndex];
}

/** Stage zero is byte-for-byte the original playable factory. Later changes are
 * map content only; the original roster, items, classes, AI and objectives remain. */
export function createOriginalScenario(stageIndex = 0): GameState {
  originalEncounterName(stageIndex);
  const battle = createPlayableScenario();
  if (stageIndex === 0) return battle;
  const map = getEncounter(stageIndex === 1 ? "ridge-patrol" : "beacon-road");
  battle.map = { width: map.width, height: map.height, tiles: map.tiles.map(row => row.map(terrain => ({ terrainId: terrain === "plain" ? "plains" : terrain }))) };
  battle.units.bandit.position = { x: 5, y: 4 };
  battle.units.armor.position = { x: stageIndex === 1 ? 6 : 7, y: 3 };
  battle.units.boss.position = { ...map.objective };
  for (const unit of Object.values(battle.units)) unit.stats.hp = unit.stats.maxHp;
  battle.log = [`${originalEncounterName(stageIndex)}: defeat the commander. Rowan must survive.`];
  return battle;
}

function validateOriginalBattle(value: unknown, stageIndex: number): asserts value is GameState {
  validateBattleSnapshot(value, createOriginalScenario(stageIndex));
}

export function originalCampaignOutcome(campaign: OriginalCampaign): ObjectiveResult { return evaluateObjective(campaign.battle); }

export function validateOriginalCampaign(value: unknown): asserts value is OriginalCampaign {
  const raw = object(value, "Original campaign"); fields(raw, ["schemaVersion", "gameId", "stageIndex", "screen", "battle", "checkpoint"]);
  requireOriginal(raw.schemaVersion === 1 && raw.gameId === "got-original" && integer(raw.stageIndex, 0, ORIGINAL_ENCOUNTER_NAMES.length - 1), "Unsupported original campaign version or trial.");
  requireOriginal(["briefing", "battle", "results"].includes(String(raw.screen)), "Invalid original campaign screen.");
  const campaign = value as OriginalCampaign;
  validateOriginalBattle(raw.battle, campaign.stageIndex); validateOriginalBattle(raw.checkpoint, campaign.stageIndex);
  const expected = createOriginalScenario(campaign.stageIndex); expected.rngState = campaign.checkpoint.rngState;
  requireOriginal(equal(campaign.checkpoint, expected), "Original trial checkpoint differs from its fresh content.");
  const finished = Object.keys(evaluateObjective(campaign.battle)).length > 0;
  requireOriginal((campaign.screen === "results") === finished, "Original outcome and campaign screen disagree.");
  if (campaign.screen === "briefing") requireOriginal(equal(campaign.battle, campaign.checkpoint), "Original briefing cannot contain battle progress.");
}

export function createOriginalCampaign(): OriginalCampaign {
  const battle = createOriginalScenario();
  return { schemaVersion: 1, gameId: "got-original", stageIndex: 0, screen: "briefing", battle, checkpoint: structuredClone(battle) };
}
export function startOriginalEncounter(campaign: OriginalCampaign): OriginalCampaign {
  validateOriginalCampaign(campaign); requireOriginal(campaign.screen === "briefing", "Original trial is already started.");
  return { ...structuredClone(campaign), screen: "battle" };
}
export function updateOriginalBattle(campaign: OriginalCampaign, battle: GameState): OriginalCampaign {
  validateOriginalCampaign(campaign); requireOriginal(campaign.screen === "battle", "No original trial is active.");
  validateOriginalBattle(battle, campaign.stageIndex);
  const next = { ...structuredClone(campaign), battle: committedBattleSnapshot(battle) };
  next.screen = Object.keys(evaluateObjective(next.battle)).length ? "results" : "battle";
  validateOriginalCampaign(next); return next;
}
export function nextOriginalEncounter(campaign: OriginalCampaign): OriginalCampaign {
  validateOriginalCampaign(campaign); requireOriginal(campaign.screen === "results" && evaluateObjective(campaign.battle).victory, "Win the original trial before continuing.");
  const stageIndex = campaign.stageIndex + 1; const battle = createOriginalScenario(stageIndex);
  // Independent training trials restore the exact base roster/equipment. Only
  // battle RNG carries; no invented XP, promotions or custom growth are applied.
  battle.rngState = campaign.battle.rngState;
  return { ...structuredClone(campaign), stageIndex, screen: "briefing", battle, checkpoint: structuredClone(battle) };
}
export function retryOriginalEncounter(campaign: OriginalCampaign): OriginalCampaign {
  validateOriginalCampaign(campaign);
  return { ...structuredClone(campaign), screen: "battle", battle: structuredClone(campaign.checkpoint) };
}
export function createOriginalController(campaign: OriginalCampaign): BattleController {
  validateOriginalCampaign(campaign);
  return restoreBattleController(campaign.battle, () => structuredClone(campaign.checkpoint));
}

export function loadOriginalCampaign(storage: SaveStorage): OriginalLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(ORIGINAL_SAVE_KEY); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the original-rules campaign could not be read." }; }
  if (raw === null) return { status: "missing" };
  try {
    requireOriginal(new TextEncoder().encode(raw).byteLength <= MAX_BYTES, "Original campaign save is too large.");
    const campaign: unknown = JSON.parse(raw); validateOriginalCampaign(campaign);
    const snapshot = { ...campaign, battle: committedBattleSnapshot(campaign.battle) };
    validateOriginalCampaign(snapshot);
    return { status: "valid", state: snapshot };
  } catch { return { status: "invalid", message: "This original-rules save is invalid or belongs to different content. The saved data has not been changed." }; }
}
export function saveOriginalCampaign(storage: SaveStorage, campaign: OriginalCampaign): SaveResult {
  let payload: string;
  try {
    validateOriginalCampaign(campaign);
    const snapshot = { ...structuredClone(campaign), battle: committedBattleSnapshot(campaign.battle) };
    validateOriginalCampaign(snapshot); payload = JSON.stringify(snapshot);
    requireOriginal(new TextEncoder().encode(payload).byteLength <= MAX_BYTES, "Original campaign save is too large.");
  } catch { return { ok: false, message: "The original-rules campaign could not be saved safely." }; }
  try {
    storage.setItem(ORIGINAL_SAVE_KEY, payload);
    if (storage.getItem(ORIGINAL_SAVE_KEY) !== payload) return { ok: false, message: "The original-rules save could not be verified." };
  } catch { return { ok: false, message: "Browser storage did not accept or verify the original-rules save." }; }
  return { ok: true };
}
