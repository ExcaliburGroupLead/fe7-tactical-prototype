import { BattleController } from "../battleController";
import { advanceCompanyTrialsState, createCompanyTrialsContext, createCompanyTrialsState } from "../content/companyTrials";
import { evaluateObjective } from "../rules/objectives";
import { parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle, validateRuntimeProgression } from "../rules/progression/runtime";
import type { GameState } from "../rules/types";
import type { SaveResult, SaveStorage } from "./persistence";

export const COMPANY_TRIALS_SAVE_KEY = "got-company-trials:progression:v2";
export interface CompanyTrialsCampaign {
  schemaVersion: 2;
  gameId: "company-trials-progression";
  stageIndex: number;
  screen: "briefing" | "battle" | "results";
  battle: GameState;
  checkpoint: GameState;
}
export type CompanyTrialsLoadResult = { status: "missing" } | { status: "valid"; state: CompanyTrialsCampaign } |
  { status: "invalid" | "unavailable"; message: string };
const MAX_LENGTH = 2 * 1024 * 1024;
function requireCampaign(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  return JSON.stringify(value);
}
function header(value: unknown): asserts value is CompanyTrialsCampaign {
  requireCampaign(value !== null && typeof value === "object" && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value)), "Invalid Company Trials campaign.");
  const raw = value as Record<string, unknown>;
  const keys = ["schemaVersion", "gameId", "stageIndex", "screen", "battle", "checkpoint"];
  requireCampaign(Object.keys(raw).length === keys.length && keys.every(key => Object.hasOwn(raw, key)), "Unsupported Company Trials fields.");
  requireCampaign(raw.schemaVersion === 2 && raw.gameId === "company-trials-progression", "Unsupported Company Trials edition.");
  requireCampaign(Number.isInteger(raw.stageIndex) && Number(raw.stageIndex) >= 0 && Number(raw.stageIndex) < 3, "Unknown Company Trial.");
  requireCampaign(["briefing", "battle", "results"].includes(String(raw.screen)), "Invalid Company Trials screen.");
}
function snapshot(battle: GameState, stageIndex: number) {
  const context = createCompanyTrialsContext(stageIndex);
  return parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(battle, context), context);
}
/** Validates a regroup checkpoint without resetting its carried progression.
 * Validators establish legal data, not proof that a player's save was earned. */
function validateCheckpoint(checkpoint: GameState, stageIndex: number) {
  const expected = createCompanyTrialsState(stageIndex);
  if (stageIndex > 0) {
    const playerItems = new Set(Object.values(expected.units).filter(unit => unit.faction === "player").flatMap(unit => unit.inventory));
    for (const unit of Object.values(expected.units).filter(unit => unit.faction === "player")) {
      const saved = checkpoint.units[unit.id];
      unit.classId = saved.classId; unit.stats = structuredClone(saved.stats); unit.stats.hp = unit.stats.maxHp;
      unit.inventory = [...saved.inventory]; unit.equippedItemId = saved.equippedItemId;
      expected.progression!.units[unit.id] = structuredClone(checkpoint.progression!.units[unit.id]);
    }
    for (const id of playerItems) expected.itemInstances[id] = structuredClone(checkpoint.itemInstances[id]);
    expected.rngState = checkpoint.rngState;
    expected.progression!.operationSequence = checkpoint.progression!.operationSequence;
  }
  requireCampaign(stable(checkpoint) === stable(expected), "Invalid Company Trials starting checkpoint.");
}
export function validateCompanyTrialsCampaign(value: unknown): asserts value is CompanyTrialsCampaign {
  header(value);
  const context = createCompanyTrialsContext(value.stageIndex);
  for (const battle of [value.battle, value.checkpoint]) {
    requireCampaign(battle?.progression, "Company Trials requires explicit progression metadata.");
    validateRuntimeProgression(battle, context);
  }
  validateCheckpoint(value.checkpoint, value.stageIndex);
  requireCampaign(value.battle.progression!.operationSequence >= value.checkpoint.progression!.operationSequence, "Battle precedes its checkpoint.");
  const finished = Object.keys(evaluateObjective(value.battle)).length > 0;
  requireCampaign((value.screen === "results") === finished, "Company Trials outcome and screen disagree.");
  if (value.screen === "briefing") requireCampaign(stable(value.battle) === stable(value.checkpoint), "Briefing cannot contain battle progress.");
}
export function createCompanyTrialsCampaign(): CompanyTrialsCampaign {
  const battle = createCompanyTrialsState();
  return { schemaVersion: 2, gameId: "company-trials-progression", stageIndex: 0, screen: "briefing", battle, checkpoint: structuredClone(battle) };
}
export function startCompanyTrialsEncounter(campaign: CompanyTrialsCampaign): CompanyTrialsCampaign {
  validateCompanyTrialsCampaign(campaign); requireCampaign(campaign.screen === "briefing", "Trial already started.");
  return { ...structuredClone(campaign), screen: "battle" };
}
export function updateCompanyTrialsBattle(campaign: CompanyTrialsCampaign, battle: GameState): CompanyTrialsCampaign {
  validateCompanyTrialsCampaign(campaign); requireCampaign(campaign.screen === "battle", "No Company Trial is active.");
  const next = { ...structuredClone(campaign), battle: snapshot(battle, campaign.stageIndex) };
  next.screen = Object.keys(evaluateObjective(next.battle)).length ? "results" : "battle";
  validateCompanyTrialsCampaign(next); return next;
}
export function nextCompanyTrialsEncounter(campaign: CompanyTrialsCampaign): CompanyTrialsCampaign {
  validateCompanyTrialsCampaign(campaign); requireCampaign(campaign.screen === "results" && evaluateObjective(campaign.battle).victory, "Win this trial before continuing.");
  const stageIndex = campaign.stageIndex + 1, battle = advanceCompanyTrialsState(campaign.battle, stageIndex);
  const next: CompanyTrialsCampaign = { ...structuredClone(campaign), stageIndex, screen: "briefing", battle, checkpoint: structuredClone(battle) };
  validateCompanyTrialsCampaign(next); return next;
}
export function retryCompanyTrialsEncounter(campaign: CompanyTrialsCampaign): CompanyTrialsCampaign {
  validateCompanyTrialsCampaign(campaign);
  return { ...structuredClone(campaign), screen: "battle", battle: structuredClone(campaign.checkpoint) };
}
export function createCompanyTrialsController(campaign: CompanyTrialsCampaign): BattleController {
  validateCompanyTrialsCampaign(campaign);
  const controller = new BattleController(() => structuredClone(campaign.checkpoint), createCompanyTrialsContext(campaign.stageIndex));
  controller.state = snapshot(campaign.battle, campaign.stageIndex);
  if (controller.state.activation?.committed) {
    controller.selectedId = controller.state.activation.unitId;
    controller.mode = controller.state.activation.canto ? "canto" : "command";
  }
  return controller;
}
/** Disk fields embed the explicit runtime-v2 envelope, never fixed-v1 battle bytes. */
export function serializeCompanyTrialsCampaign(campaign: CompanyTrialsCampaign): string {
  validateCompanyTrialsCampaign(campaign);
  const context = createCompanyTrialsContext(campaign.stageIndex);
  const raw = JSON.stringify({ ...campaign,
    battle: JSON.parse(serializeRuntimeProgressionBattle(campaign.battle, context)),
    checkpoint: JSON.parse(serializeRuntimeProgressionBattle(campaign.checkpoint, context)) });
  requireCampaign(raw.length <= MAX_LENGTH, "Company Trials save is too large."); return raw;
}
export function parseCompanyTrialsCampaign(raw: string): CompanyTrialsCampaign {
  requireCampaign(raw.length <= MAX_LENGTH, "Company Trials save is too large.");
  const value: unknown = JSON.parse(raw); header(value);
  const context = createCompanyTrialsContext(value.stageIndex);
  const campaign = { ...value,
    battle: snapshot(parseRuntimeProgressionBattle(JSON.stringify(value.battle), context), value.stageIndex),
    checkpoint: parseRuntimeProgressionBattle(JSON.stringify(value.checkpoint), context) };
  validateCompanyTrialsCampaign(campaign); return campaign;
}
export function loadCompanyTrialsCampaign(storage: SaveStorage): CompanyTrialsLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(COMPANY_TRIALS_SAVE_KEY); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the progression save could not be read." }; }
  if (raw === null) return { status: "missing" };
  try { return { status: "valid", state: parseCompanyTrialsCampaign(raw) }; }
  catch { return { status: "invalid", message: "This progression save is invalid or belongs to another content version. Its bytes have not been changed." }; }
}
export function saveCompanyTrialsCampaign(storage: SaveStorage, campaign: CompanyTrialsCampaign): SaveResult {
  let raw: string;
  try { raw = serializeCompanyTrialsCampaign(campaign); }
  catch { return { ok: false, message: "The progression campaign could not be saved safely." }; }
  try {
    storage.setItem(COMPANY_TRIALS_SAVE_KEY, raw);
    if (storage.getItem(COMPANY_TRIALS_SAVE_KEY) !== raw) return { ok: false, message: "The progression save could not be verified." };
  } catch { return { ok: false, message: "Browser storage did not accept or verify the progression save." }; }
  return { ok: true };
}
