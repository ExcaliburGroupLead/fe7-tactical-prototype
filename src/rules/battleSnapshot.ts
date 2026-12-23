import type { WeaponExperienceCategory } from "./progression/types";
import { performAction } from "./actions";
import { movementCost } from "./movement";
import { isOwnCarriedPassenger, canControl, canUseItem, isOnMap, positionKey } from "./stats";
import type { GameState, Position } from "./types";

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

function validatePosition(value: unknown, battle: GameState): asserts value is Position {
  const point = object(value, "Position"); fields(point, ["x", "y"]);
  requireOriginal(integer(point.x, 0, battle.map.width - 1) && integer(point.y, 0, battle.map.height - 1), "Original unit position is outside the map.");
}

/** Fixed-content profile for canonical tactical scenes. The caller supplies a
 * trusted authored factory result, never a template read from saved data.
 * Mutable combat/support state is validated; progression, recruitment and
 * changing statuses are deliberately unsupported until versioned contracts exist.
 * This validates shape/content, not authentication that local play was earned. */
export function validateBattleSnapshot(value: unknown, template: GameState, validatedWeaponExperience?: Record<string, Partial<Record<WeaponExperienceCategory, number>>>): asserts value is GameState {
  const raw = object(value, "Original battle");
  fields(raw, ["turn", "phase", "map", "terrain", "classes", "itemDefinitions", "itemInstances", "units", "objective", "requiredUnitIds", "seizeUnitId", "rngState", "reference", "log"], ["fogOfWar", "weather", "victoryAchieved", "activation"]);
  for (const key of ["map", "terrain", "classes", "itemDefinitions", "objective", "requiredUnitIds", "seizeUnitId", "reference", "fogOfWar", "weather"] as const) requireOriginal(equal(raw[key], template[key]), `Original ${key} differs from the trial content.`);
  requireOriginal(integer(raw.turn, 1, Number.MAX_SAFE_INTEGER) && ["player", "enemy", "npc"].includes(String(raw.phase)) && uint32(raw.rngState), "Invalid original turn, phase or RNG.");
  requireOriginal(raw.victoryAchieved === undefined || (raw.victoryAchieved === "seize" && template.objective.type === "seize"), "This scenario does not support that victory flag.");
  requireOriginal(Array.isArray(raw.log) && raw.log.length <= 5000 && raw.log.every(line => typeof line === "string" && line.length <= 1000), "Invalid original battle history.");
  const units = object(raw.units, "Original roster"), items = object(raw.itemInstances, "Original inventory instances");
  fields(units, Object.keys(template.units)); fields(items, Object.keys(template.itemInstances));
  const battle = value as GameState;
  for (const cls of Object.values(battle.classes)) requireOriginal(cls.supply === undefined || typeof cls.supply === "boolean", "Invalid class Supply attribute.");
  for (const [id, expected] of Object.entries(template.itemInstances)) {
    const item = object(items[id], "Original item"); fields(item, ["id", "definitionId", "uses"]);
    requireOriginal(item.id === id && item.definitionId === expected.definitionId && integer(item.uses, 0, expected.uses), "Invalid original item identity or durability.");
  }
  const occupied = new Set<string>(), owned = new Set<string>();
  for (const [id, expected] of Object.entries(template.units)) {
    const unit = object(units[id], "Original unit");
    fields(unit, ["id", "name", "faction", "classId", "stats", "position", "inventory", "hasActed", "statuses"], ["equippedItemId", "rescuedUnitId", "carriedBy", "ai", "hidden", "defeated", "supply"]);
    for (const key of ["id", "name", "faction", "classId", "ai"] as const) requireOriginal(equal(unit[key], expected[key]), "Original roster identity or AI changed.");
    requireOriginal(unit.supply === expected.supply && (unit.supply === undefined || typeof unit.supply === "boolean"), "Original Supply attribute changed.");
    const stats = object(unit.stats, "Original stats"); fields(stats, Object.keys(expected.stats));
    for (const key of Object.keys(expected.stats) as Array<keyof typeof expected.stats>) if (key !== "hp") requireOriginal(stats[key] === expected.stats[key], "Original base stats changed.");
    requireOriginal(integer(stats.hp, 0, expected.stats.maxHp) && typeof unit.hasActed === "boolean", "Invalid original HP or activation flag.");
    requireOriginal(unit.hidden === undefined || unit.hidden === false, "This trial does not use hidden units.");
    requireOriginal(unit.defeated === undefined || typeof unit.defeated === "boolean", "Invalid original defeated flag.");
    requireOriginal(!unit.defeated || stats.hp === 0, "A defeated unit cannot have HP.");
    requireOriginal(Array.isArray(unit.statuses) && unit.statuses.length === 0, "These original trials do not apply status effects.");
    validatePosition(unit.position, battle);
    // A carried passenger is not an independent terrain occupant. Its stored
    // position remains bounded, and the carrier must pass its own terrain and
    // reciprocal living-link checks below. Do not synchronize legacy positions.
    if (unit.carriedBy === undefined) requireOriginal(movementCost(battle, battle.units[id], battle.units[id].position) !== undefined, "Original unit occupies blocked terrain.");
    requireOriginal(Array.isArray(unit.inventory) && unit.inventory.length <= 5, "Invalid original inventory size.");
    for (const itemId of unit.inventory) {
      requireOriginal(typeof itemId === "string" && Object.hasOwn(items, itemId) && !owned.has(itemId) && battle.itemInstances[itemId].uses > 0, "Original inventory contains a duplicate, broken or unknown item.");
      owned.add(itemId);
    }
    requireOriginal(unit.equippedItemId === undefined || (typeof unit.equippedItemId === "string" && unit.inventory.includes(unit.equippedItemId) && canUseItem(battle, id, unit.equippedItemId, validatedWeaponExperience?.[id]) && battle.itemDefinitions[battle.itemInstances[unit.equippedItemId].definitionId].itemType === "weapon"), "Invalid original equipped weapon.");
    for (const key of ["rescuedUnitId", "carriedBy"] as const) requireOriginal(unit[key] === undefined || (typeof unit[key] === "string" && Object.hasOwn(units, unit[key]) && unit[key] !== id), "Invalid original rescue link.");
    if (isOnMap(battle.units[id])) {
      const key = positionKey(battle.units[id].position); requireOriginal(!occupied.has(key), "Original living units overlap."); occupied.add(key);
    }
  }
  for (const [id, item] of Object.entries(battle.itemInstances)) requireOriginal(item.uses === 0 || owned.has(id), "A usable original item has lost its owner.");
  for (const unit of Object.values(battle.units)) {
    if (unit.carriedBy) {
      const carrier = battle.units[unit.carriedBy];
      // Rescue admits player/NPC allies. This relationship check does not
      // change each unit's strict trusted-template faction identity above.
      const alliedFactions = carrier.faction !== "neutral" && (carrier.faction === unit.faction ||
        carrier.faction === "player" && unit.faction === "npc" || carrier.faction === "npc" && unit.faction === "player");
      requireOriginal(carrier.rescuedUnitId === unit.id && !carrier.carriedBy && !unit.rescuedUnitId && carrier.stats.hp > 0 && unit.stats.hp > 0 && alliedFactions, "Original carrier/passenger links disagree.");
    }
    if (unit.rescuedUnitId) requireOriginal(battle.units[unit.rescuedUnitId].carriedBy === unit.id, "Original rescue link has no passenger.");
  }
  if (raw.victoryAchieved === "seize") {
    const actor = battle.units[battle.seizeUnitId];
    requireOriginal(battle.objective.type === "seize" && actor && isOnMap(actor) &&
      positionKey(actor.position) === positionKey(battle.objective.tile) &&
      actor.hasActed && !battle.activation, "Invalid canonical Seize completion.");
  }
  if (raw.activation !== undefined) {
    const activation = object(raw.activation, "Original activation"); fields(activation, ["unitId", "origin", "movementSpent", "committed"], ["canto", "postTakeTrade", "transferUsed"]);
    requireOriginal(typeof activation.unitId === "string" && Object.hasOwn(units, activation.unitId), "Original activation unit is unknown.");
    const actor = battle.units[activation.unitId];
    requireOriginal(canControl(actor) && actor.faction === battle.phase && typeof activation.committed === "boolean" && integer(activation.movementSpent, 0, actor.stats.mov), "Invalid original active-unit state.");
    if (activation.transferUsed !== undefined) requireOriginal(activation.transferUsed === true && activation.committed === true && activation.canto === undefined, "Invalid transfer history.");
    if (activation.postTakeTrade !== undefined) {
      requireOriginal(typeof activation.postTakeTrade === "boolean" && activation.committed === true && activation.canto === undefined &&
        !!actor.rescuedUnitId && isOwnCarriedPassenger(battle, actor.id, actor.rescuedUnitId), "Invalid post-Take exchange allowance.");
    }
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
export function committedBattleSnapshot(battle: GameState): GameState {
  const snapshot = structuredClone(battle);
  const activation = snapshot.activation;
  if (activation && (!activation.committed || activation.canto)) performAction(snapshot, { type: "cancel", unitId: activation.unitId });
  return snapshot;
}

