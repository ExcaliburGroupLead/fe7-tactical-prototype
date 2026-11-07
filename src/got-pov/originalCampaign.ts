import { BattleController } from "../battleController";
import { createPlayableScenario } from "../content/playableScenario";
import { performAction } from "../rules/actions";
import { movementCost } from "../rules/movement";
import { evaluateObjective, type ObjectiveResult } from "../rules/objectives";
import { canControl, canUseItem, isOnMap, positionKey } from "../rules/stats";
import type { GameState, Position } from "../rules/types";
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
const uint32 = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= 0xffffffff;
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

function validatePosition(value: unknown, battle: GameState): asserts value is Position {
  const point = object(value, "Position"); fields(point, ["x", "y"]);
  requireOriginal(integer(point.x, 0, battle.map.width - 1) && integer(point.y, 0, battle.map.height - 1), "Original unit position is outside the map.");
}

/** Strict content/shape validation, not authentication that local play was earned. */
function validateOriginalBattle(value: unknown, stageIndex: number): asserts value is GameState {
  const raw = object(value, "Original battle");
  const template = createOriginalScenario(stageIndex);
  fields(raw, ["turn", "phase", "map", "terrain", "classes", "itemDefinitions", "itemInstances", "units", "objective", "requiredUnitIds", "seizeUnitId", "rngState", "reference", "log"], ["fogOfWar", "weather", "victoryAchieved", "activation"]);
  for (const key of ["map", "terrain", "classes", "itemDefinitions", "objective", "requiredUnitIds", "seizeUnitId", "reference", "fogOfWar", "weather"] as const) requireOriginal(equal(raw[key], template[key]), `Original ${key} differs from the trial content.`);
  requireOriginal(integer(raw.turn, 1, Number.MAX_SAFE_INTEGER) && ["player", "enemy", "npc"].includes(String(raw.phase)) && uint32(raw.rngState), "Invalid original turn, phase or RNG.");
  requireOriginal(raw.victoryAchieved === undefined, "This trial does not use a separate seized-objective flag.");
  requireOriginal(Array.isArray(raw.log) && raw.log.length <= 5000 && raw.log.every(line => typeof line === "string" && line.length <= 1000), "Invalid original battle history.");
  const units = object(raw.units, "Original roster"), items = object(raw.itemInstances, "Original inventory instances");
  fields(units, Object.keys(template.units)); fields(items, Object.keys(template.itemInstances));
  const battle = value as GameState;
  for (const [id, expected] of Object.entries(template.itemInstances)) {
    const item = object(items[id], "Original item"); fields(item, ["id", "definitionId", "uses"]);
    requireOriginal(item.id === id && item.definitionId === expected.definitionId && integer(item.uses, 0, expected.uses), "Invalid original item identity or durability.");
  }
  const occupied = new Set<string>(), owned = new Set<string>();
  for (const [id, expected] of Object.entries(template.units)) {
    const unit = object(units[id], "Original unit");
    fields(unit, ["id", "name", "faction", "classId", "stats", "position", "inventory", "hasActed", "statuses"], ["equippedItemId", "rescuedUnitId", "carriedBy", "ai", "hidden", "defeated"]);
    for (const key of ["id", "name", "faction", "classId", "ai"] as const) requireOriginal(equal(unit[key], expected[key]), "Original roster identity or AI changed.");
    const stats = object(unit.stats, "Original stats"); fields(stats, Object.keys(expected.stats));
    for (const key of Object.keys(expected.stats) as Array<keyof typeof expected.stats>) if (key !== "hp") requireOriginal(stats[key] === expected.stats[key], "Original base stats changed.");
    requireOriginal(integer(stats.hp, 0, expected.stats.maxHp) && typeof unit.hasActed === "boolean", "Invalid original HP or activation flag.");
    requireOriginal(unit.hidden === undefined || unit.hidden === false, "This trial does not use hidden units.");
    requireOriginal(unit.defeated === undefined || typeof unit.defeated === "boolean", "Invalid original defeated flag.");
    requireOriginal(!unit.defeated || stats.hp === 0, "A defeated unit cannot have HP.");
    requireOriginal(Array.isArray(unit.statuses) && unit.statuses.length === 0, "These original trials do not apply status effects.");
    validatePosition(unit.position, battle);
    requireOriginal(movementCost(battle, battle.units[id], battle.units[id].position) !== undefined, "Original unit occupies blocked terrain.");
    requireOriginal(Array.isArray(unit.inventory) && unit.inventory.length <= 5, "Invalid original inventory size.");
    for (const itemId of unit.inventory) {
      requireOriginal(typeof itemId === "string" && Object.hasOwn(items, itemId) && !owned.has(itemId) && battle.itemInstances[itemId].uses > 0, "Original inventory contains a duplicate, broken or unknown item.");
      owned.add(itemId);
    }
    requireOriginal(unit.equippedItemId === undefined || (typeof unit.equippedItemId === "string" && unit.inventory.includes(unit.equippedItemId) && canUseItem(battle, id, unit.equippedItemId) && battle.itemDefinitions[battle.itemInstances[unit.equippedItemId].definitionId].itemType === "weapon"), "Invalid original equipped weapon.");
    for (const key of ["rescuedUnitId", "carriedBy"] as const) requireOriginal(unit[key] === undefined || (typeof unit[key] === "string" && Object.hasOwn(units, unit[key]) && unit[key] !== id), "Invalid original rescue link.");
    if (isOnMap(battle.units[id])) {
      const key = positionKey(battle.units[id].position); requireOriginal(!occupied.has(key), "Original living units overlap."); occupied.add(key);
    }
  }
  for (const [id, item] of Object.entries(battle.itemInstances)) requireOriginal(item.uses === 0 || owned.has(id), "A usable original item has lost its owner.");
  for (const unit of Object.values(battle.units)) {
    if (unit.carriedBy) {
      const carrier = battle.units[unit.carriedBy];
      requireOriginal(carrier.rescuedUnitId === unit.id && !carrier.carriedBy && !unit.rescuedUnitId && carrier.stats.hp > 0 && unit.stats.hp > 0 && carrier.faction === unit.faction, "Original carrier/passenger links disagree.");
    }
    if (unit.rescuedUnitId) requireOriginal(battle.units[unit.rescuedUnitId].carriedBy === unit.id, "Original rescue link has no passenger.");
  }
  if (raw.activation !== undefined) {
    const activation = object(raw.activation, "Original activation"); fields(activation, ["unitId", "origin", "movementSpent", "committed"], ["canto"]);
    requireOriginal(typeof activation.unitId === "string" && Object.hasOwn(units, activation.unitId), "Original activation unit is unknown.");
    const actor = battle.units[activation.unitId];
    requireOriginal(canControl(actor) && actor.faction === battle.phase && typeof activation.committed === "boolean" && integer(activation.movementSpent, 0, actor.stats.mov), "Invalid original active-unit state.");
    validatePosition(activation.origin, battle);
    requireOriginal(movementCost(battle, actor, activation.origin) !== undefined, "Original activation origin is blocked.");
    if (activation.canto !== undefined) {
      const canto = object(activation.canto, "Original Canto anchor"); fields(canto, ["origin", "movementSpent"]); validatePosition(canto.origin, battle);
      requireOriginal(activation.committed && battle.classes[actor.classId].canto && integer(canto.movementSpent, 0, Number(activation.movementSpent)), "Invalid original Canto commitment.");
      requireOriginal(movementCost(battle, actor, canto.origin) !== undefined, "Original Canto origin is blocked.");
    }
    const rollback = battle.activation!.canto?.origin ?? (!activation.committed ? battle.activation!.origin : undefined);
    if (rollback) requireOriginal(!Object.values(battle.units).some(other => other.id !== actor.id && isOnMap(other) && positionKey(other.position) === positionKey(rollback)), "Original rollback anchor is occupied.");
  }
}

/** Exclude uncommitted movement previews without changing the live controller.
 * Canto's action remains committed; only tentative post-action movement rolls back. */
function committedSnapshot(battle: GameState): GameState {
  const snapshot = structuredClone(battle);
  const activation = snapshot.activation;
  if (activation && (!activation.committed || activation.canto)) performAction(snapshot, { type: "cancel", unitId: activation.unitId });
  return snapshot;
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
  const next = { ...structuredClone(campaign), battle: committedSnapshot(battle) };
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
  const restored = committedSnapshot(campaign.battle);
  const controller = new BattleController(() => structuredClone(campaign.checkpoint));
  controller.state = restored;
  const activation = controller.state.activation;
  if (activation?.committed) { controller.selectedId = activation.unitId; controller.mode = activation.canto ? "canto" : "command"; }
  return controller;
}

export function loadOriginalCampaign(storage: SaveStorage): OriginalLoadResult {
  let raw: string | null;
  try { raw = storage.getItem(ORIGINAL_SAVE_KEY); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the original-rules campaign could not be read." }; }
  if (raw === null) return { status: "missing" };
  try {
    requireOriginal(new TextEncoder().encode(raw).byteLength <= MAX_BYTES, "Original campaign save is too large.");
    const campaign: unknown = JSON.parse(raw); validateOriginalCampaign(campaign);
    const snapshot = { ...campaign, battle: committedSnapshot(campaign.battle) };
    validateOriginalCampaign(snapshot);
    return { status: "valid", state: snapshot };
  } catch { return { status: "invalid", message: "This original-rules save is invalid or belongs to different content. The saved data has not been changed." }; }
}
export function saveOriginalCampaign(storage: SaveStorage, campaign: OriginalCampaign): SaveResult {
  let payload: string;
  try {
    validateOriginalCampaign(campaign);
    const snapshot = { ...structuredClone(campaign), battle: committedSnapshot(campaign.battle) };
    validateOriginalCampaign(snapshot); payload = JSON.stringify(snapshot);
    requireOriginal(new TextEncoder().encode(payload).byteLength <= MAX_BYTES, "Original campaign save is too large.");
  } catch { return { ok: false, message: "The original-rules campaign could not be saved safely." }; }
  try {
    storage.setItem(ORIGINAL_SAVE_KEY, payload);
    if (storage.getItem(ORIGINAL_SAVE_KEY) !== payload) return { ok: false, message: "The original-rules save could not be verified." };
  } catch { return { ok: false, message: "Browser storage did not accept or verify the original-rules save." }; }
  return { ok: true };
}
