import type { WeaponExperienceCategory } from "./progression/types";
import { fe7WeaponRank } from "./progression/weaponExperience";
import type { GameState, ItemDefinition, Position, Stats, Unit, WeaponDefinition } from "./types";

export function positionKey(position: Position): string {
  return `${position.x},${position.y}`;
}

export function distance(a: Position, b: Position): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function isAlive(unit: Unit): boolean {
  return Boolean(unit && !unit.defeated && unit.stats.hp > 0);
}

export function isOnMap(unit: Unit): boolean {
  return isAlive(unit) && unit.carriedBy === undefined;
}

export function canControl(unit: Unit): boolean {
  return isOnMap(unit) && !unit.hasActed && !unit.statuses.some((status) => status.type === "sleep" || status.type === "berserk");
}

export function canUseItem(state: GameState, unitId: string, itemId: string, validatedWeaponExperience?: Partial<Record<WeaponExperienceCategory, number>>): boolean {
  const unit = state.units[unitId];
  const instance = state.itemInstances[itemId];
  if (!unit || !instance || instance.uses <= 0 || !unit.inventory.includes(itemId)) return false;
  const item = state.itemDefinitions[instance.definitionId];
  if (!item) return false;
  if (item.itemType === "item") return true;
  if (unit.statuses.some((s) => s.type === "silence") && (item.itemType === "staff" || item.damageKind === "magical")) return false;
  const category = item.itemType === "staff" ? "staff" : item.weaponType;
  const weaponExperience = validatedWeaponExperience ?? state.progression?.units[unitId]?.weaponExperience;
  const rank = weaponExperience ? fe7WeaponRank(weaponExperience[category] ?? 0) ?? undefined
    : state.classes[unit.classId].weaponRanks?.[category];
  return rank !== undefined && "EDCBAS".indexOf(rank) >= "EDCBAS".indexOf(item.rank);
}

export function normalizeEquipment(state: GameState, unitId: string): void {
  const unit = state.units[unitId];
  unit.equippedItemId = unit.inventory.find((id) =>
    canUseItem(state, unitId, id) && getItemDefinition(state, id).itemType === "weapon");
}

export function getItemDefinition(state: GameState, instanceId: string): ItemDefinition {
  const instance = state.itemInstances[instanceId];
  if (!instance) {
    throw new Error(`Unknown item instance: ${instanceId}`);
  }

  const definition = state.itemDefinitions[instance.definitionId];
  if (!definition) {
    throw new Error(`Unknown item definition: ${instance.definitionId}`);
  }

  return definition;
}

export function getEquippedWeapon(state: GameState, unitId: string): WeaponDefinition | undefined {
  const unit = state.units[unitId];
  if (!unit?.equippedItemId || !canUseItem(state, unitId, unit.equippedItemId)) {
    return undefined;
  }

  const definition = getItemDefinition(state, unit.equippedItemId);
  return definition.itemType === "weapon" ? definition : undefined;
}

export function getEffectiveStats(state: GameState, unitId: string): Stats {
  const unit = state.units[unitId];
  if (!unit) {
    throw new Error(`Unknown unit: ${unitId}`);
  }

  const effective = { ...unit.stats };
  if (unit.rescuedUnitId) {
    effective.skl = Math.floor(effective.skl / 2);
    effective.spd = Math.floor(effective.spd / 2);
  }

  return effective;
}

export function calculateAid(state: GameState, unitId: string): number {
  const unit = state.units[unitId];
  const unitClass = state.classes[unit.classId];
  if (!unitClass) {
    throw new Error(`Unknown class: ${unit.classId}`);
  }

  if (unitClass.mounted) {
    const base = unitClass.gender === "female" ? 20 : 25;
    return base - unit.stats.con;
  }

  return unit.stats.con - 1;
}

export function canRescue(state: GameState, rescuerId: string, targetId: string): boolean {
  const rescuer = state.units[rescuerId];
  const target = state.units[targetId];
  return Boolean(
      rescuer &&
      target &&
      rescuerId !== targetId && isOnMap(rescuer) && isOnMap(target) &&
      !isEnemy(rescuer, target) && target.faction !== "neutral" &&
      !rescuer.rescuedUnitId &&
      !target.rescuedUnitId &&
      !target.carriedBy &&
      calculateAid(state, rescuerId) >= target.stats.con
  );
}

/** Take donor eligibility uses exact faction and excludes donor Supply,
 * matching FE7 08023EF8. Passenger safety/capacity bounds remain independent.
 * Adjacency, acting phase and action economy are checked by the action layer.
 * Only the positive transfer/retained-command path is directly FE7-observed;
 * source-derived and provisional bounds remain separately documented. */
export function canTake(state: GameState, receiverId: string, donorId: string): boolean {
  const receiver = state.units[receiverId], donor = state.units[donorId];
  const passenger = donor?.rescuedUnitId ? state.units[donor.rescuedUnitId] : undefined;
  return Boolean(receiver && donor && passenger && receiver.id !== donor.id && passenger.id !== receiver.id &&
    isOnMap(receiver) && isOnMap(donor) && isAlive(passenger) &&
    receiver.faction === donor.faction && !isEnemy(receiver, passenger) && donor.faction !== "neutral" && passenger.faction !== "neutral" &&
    !donor.supply && !state.classes[donor.classId].supply &&
    !receiver.rescuedUnitId && !passenger.rescuedUnitId && passenger.carriedBy === donor.id &&
    calculateAid(state, receiverId) >= passenger.stats.con);
}

/** FE7 08021E10 actor Supply and 08023CC0 direct-target eligibility.
 * Applies also to the already-supported own passenger, not a different
 * carrier's passenger. Phase, adjacency/passenger access, slots and history
 * remain action-layer checks. Sleeping and ended targets are not excluded. */
export function canTradeWith(state: GameState, actorId: string, targetId: string): boolean {
  const actor = state.units[actorId], target = state.units[targetId];
  return Boolean(actor && target && actorId !== targetId && actor.faction === target.faction &&
    !actor.supply && !state.classes[actor.classId].supply &&
    !target.supply && !state.classes[target.classId].supply &&
    !target.statuses.some(status => status.type === 'berserk'));
}

export function terrainAt(state: GameState, position: Position) {
  const tile = state.map.tiles[position.y]?.[position.x];
  if (!tile) {
    throw new Error(`Position outside map: ${positionKey(position)}`);
  }

  const terrain = state.terrain[tile.terrainId];
  if (!terrain) {
    throw new Error(`Unknown terrain: ${tile.terrainId}`);
  }

  return terrain;
}

export function unitAt(state: GameState, position: Position, exceptUnitId?: string): Unit | undefined {
  return Object.values(state.units).find(
    (unit) => unit.id !== exceptUnitId && isOnMap(unit) && unit.position.x === position.x && unit.position.y === position.y
  );
}

export function isEnemy(a: Unit, b: Unit): boolean {
  if (a.faction === "neutral" || b.faction === "neutral") {
    return false;
  }
  return (a.faction === "enemy") !== (b.faction === "enemy");
}

/** Narrow observed own-phase passenger target, never an unrelated hidden ally. */
export function isOwnCarriedPassenger(state: GameState, actorId: string, targetId: string): boolean {
  const actor = state.units[actorId], target = state.units[targetId];
  return !!(actor && target && actorId !== targetId && actor.rescuedUnitId === targetId &&
    target.carriedBy === actorId && !target.rescuedUnitId && target.stats.hp > 0 && !target.defeated &&
    actor.faction === state.phase && target.faction === state.phase);
}

/** Source Give receiver filter, restricted to supported own-phase passengers.
 * Does not require an unacted receiver. Action layer checks adjacency/phase. */
export function canGive(state: GameState, donorId: string, receiverId: string): boolean {
  const donor = state.units[donorId], receiver = state.units[receiverId];
  const passenger = donor?.rescuedUnitId ? state.units[donor.rescuedUnitId] : undefined;
  return Boolean(donor && receiver && passenger && donorId !== receiverId && receiverId !== passenger.id &&
    isOnMap(donor) && isOnMap(receiver) && !donor.hidden && !receiver.hidden && isAlive(passenger) &&
    donor.faction === receiver.faction && passenger.faction === state.phase &&
    passenger.carriedBy === donorId && !passenger.rescuedUnitId && !receiver.rescuedUnitId &&
    !receiver.statuses.some(s => s.type === 'sleep' || s.type === 'berserk') &&
    !receiver.supply && !state.classes[receiver.classId].supply &&
    calculateAid(state, receiverId) >= passenger.stats.con);
}
