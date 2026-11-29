import type { GameState, Position, WeaponCategory, WeaponDefinition } from "./types";
import { battleRandom, type RandomSource, rollPercent, twoRnSuccessRate } from "./random";
import { distance, getEffectiveStats, getEquippedWeapon, isOnMap, normalizeEquipment, terrainAt } from "./stats";

export interface StrikeForecast {
  attackSpeed: number;
  followUp: boolean;
  attackCount: number;
  canCounter: boolean;
  effectiveMultiplier: number;
  triangle: { damage: number; hit: number };
  damage: number;
  hit: number;
  crit: number;
}

export interface CombatForecast {
  range: number;
  attacker: StrikeForecast;
  defender: StrikeForecast;
}

export interface CombatStrike {
  actorId: string;
  targetId: string;
  hit: boolean;
  critical: boolean;
  baseDamage: number;
  damage: number;
  targetHpAfter: number;
}

/** Exact strike metadata captured before durability/equipment mutation. */
export interface CombatStrikeFact extends CombatStrike {
  /** Source ordinary hit-effects counter: attempt plus terminal extra to striker. */
  weaponExperienceCount: number;
  /** Landed positive computed damage before HP-loss clamp; not effective loss. */
  positiveDamageRecorded: boolean;
  weaponInstanceId: string;
  weaponDefinitionId: string;
  weaponCategory: WeaponCategory;
  targetHpBefore: number;
  effectiveDamage: number;
  usesBefore: number;
  usesAfter: number;
}

export interface WeaponAvailabilityFact {
  unitId: string;
  available: boolean;
  itemInstanceId?: string;
  itemDefinitionId?: string;
}
export interface DetailedCombatResult extends CombatResult {
  weaponAvailability: WeaponAvailabilityFact[];
  strikeFacts: CombatStrikeFact[];
}

export interface CombatResult {
  forecast: CombatForecast;
  rounds: CombatStrike[];
}

type CombatArithmetic = Readonly<{
  triangleHit: number;
  reaverMultiplier: number;
  effectiveness: number;
}>;

const LEGACY_ARITHMETIC: CombatArithmetic = { triangleHit: 15, reaverMultiplier: 2, effectiveness: 2 };
// Partial research candidate only. It keeps legacy RNG, status, range, and
// equipment semantics; do not wire this to a campaign without approval.
const BINDING_BLADE_CANDIDATE: CombatArithmetic = { triangleHit: 10, reaverMultiplier: 1, effectiveness: 3 };

const TRIANGLE: Partial<Record<WeaponCategory, WeaponCategory>> = {
  sword: "axe",
  axe: "lance",
  lance: "sword",
  anima: "light",
  light: "dark",
  dark: "anima"
};

export function attackSpeed(state: GameState, unitId: string, weapon: WeaponDefinition): number {
  const stats = getEffectiveStats(state, unitId);
  return Math.max(0, stats.spd - Math.max(0, weapon.weight - stats.con));
}

function triangleBonus(policy: CombatArithmetic, weapon?: WeaponDefinition, defenderWeapon?: WeaponDefinition): { damage: number; hit: number } {
  if (!weapon || !defenderWeapon) {
    return { damage: 0, hit: 0 };
  }

  const winsAgainst = TRIANGLE[weapon.weaponType];
  const losesTo = TRIANGLE[defenderWeapon.weaponType];
  let direction = 0;
  if (winsAgainst === defenderWeapon.weaponType) {
    direction = 1;
  } else if (losesTo === weapon.weaponType) {
    direction = -1;
  }

  const reversed = Boolean(weapon.reaver) !== Boolean(defenderWeapon.reaver);
  if (reversed) {
    direction *= -1;
  }

  const multiplier = reversed ? policy.reaverMultiplier : 1;
  return { damage: direction * multiplier, hit: direction * policy.triangleHit * multiplier };
}

function effectiveMultiplier(state: GameState, weapon: WeaponDefinition, targetId: string, policy: CombatArithmetic): number {
  const targetClass = state.classes[state.units[targetId].classId];
  return weapon.effectiveAgainst?.some((tag) => targetClass.tags.includes(tag)) ? policy.effectiveness : 1;
}

function canReach(weapon: WeaponDefinition | undefined, from: Position, to: Position): boolean {
  return Boolean(weapon && weapon.range.includes(distance(from, to)));
}

function strikeForecast(state: GameState, actorId: string, targetId: string, policy: CombatArithmetic): StrikeForecast {
  const actor = state.units[actorId];
  const target = state.units[targetId];
  const weapon = getEquippedWeapon(state, actorId);
  const targetWeapon = getEquippedWeapon(state, targetId);
  const actorStats = getEffectiveStats(state, actorId);
  const targetStats = getEffectiveStats(state, targetId);
  const terrain = terrainAt(state, target.position);

  if (!weapon) {
    return {
      attackSpeed: actorStats.spd,
      followUp: false,
      attackCount: 0,
      canCounter: false,
      effectiveMultiplier: 1,
      triangle: { damage: 0, hit: 0 },
      damage: 0,
      hit: 0,
      crit: 0
    };
  }

  const actorAs = attackSpeed(state, actorId, weapon);
  const targetAs = targetWeapon ? attackSpeed(state, targetId, targetWeapon) : targetStats.spd;
  const triangle = triangleBonus(policy, weapon, targetWeapon);
  const multiplier = effectiveMultiplier(state, weapon, targetId, policy);
  const attack = weapon.damageKind === "physical" ? actorStats.str : actorStats.mag;
  const defense = weapon.damageKind === "physical" ? targetStats.def + terrain.defense : targetStats.res + terrain.resistance;
  const rawDamage = attack + (weapon.might + triangle.damage) * multiplier - defense;
  const hit = weapon.hit + actorStats.skl * 2 + Math.floor(actorStats.lck / 2) + triangle.hit - (targetAs * 2 + targetStats.lck + terrain.avoid);
  const classCritBonus = state.classes[actor.classId].classCritBonus ?? 0;
  const crit = Math.max(0, weapon.crit + Math.floor(actorStats.skl / 2) + classCritBonus - targetStats.lck);
  const followUp = actorAs - targetAs >= 4;
  const canCounter = canReach(weapon, actor.position, target.position);
  const pairSize = weapon.brave ? 2 : 1;
  const uses = state.itemInstances[actor.equippedItemId!].uses;
  const rounds = Math.min(followUp ? 2 : 1, weapon.unbreakable ? 2 : Math.ceil(uses / pairSize));

  return {
    attackSpeed: actorAs,
    followUp,
    attackCount: canCounter ? rounds * pairSize : 0,
    canCounter,
    effectiveMultiplier: multiplier,
    triangle,
    damage: Math.max(0, rawDamage),
    hit: Math.max(0, Math.min(100, hit)),
    crit: Math.min(100, crit)
  };
}

function forecastWithArithmetic(state: GameState, attackerId: string, defenderId: string, policy: CombatArithmetic): CombatForecast {
  const attacker = state.units[attackerId];
  const defender = state.units[defenderId];
  const attackerWeapon = getEquippedWeapon(state, attackerId);
  const defenderWeapon = getEquippedWeapon(state, defenderId);
  const range = distance(attacker.position, defender.position);
  const attackerForecast = strikeForecast(state, attackerId, defenderId, policy);
  const defenderForecast = strikeForecast(state, defenderId, attackerId, policy);

  return {
    range,
    attacker: {
      ...attackerForecast,
      canCounter: Boolean(attackerWeapon?.range.includes(range))
    },
    defender: {
      ...defenderForecast,
      canCounter: Boolean(defenderWeapon?.range.includes(range))
    }
  };
}

export function forecastCombat(state: GameState, attackerId: string, defenderId: string): CombatForecast {
  return forecastWithArithmetic(state, attackerId, defenderId, LEGACY_ARITHMETIC);
}

/** Isolated candidate probe, not a saved or playable ruleset. */
export function forecastBindingBladeCandidate(state: GameState, attackerId: string, defenderId: string): CombatForecast {
  return forecastWithArithmetic(state, attackerId, defenderId, BINDING_BLADE_CANDIDATE);
}

function spendUse(state: GameState, unitId: string): void {
  const unit = state.units[unitId];
  if (!unit.equippedItemId) {
    return;
  }

  const instance = state.itemInstances[unit.equippedItemId];
  instance.uses -= 1;
  if (instance.uses <= 0) {
    unit.inventory = unit.inventory.filter((itemId) => itemId !== unit.equippedItemId);
    unit.equippedItemId = undefined;
  }
}

function applyStrike(
  state: GameState,
  actorId: string,
  targetId: string,
  forecast: StrikeForecast,
  weapon: WeaponDefinition,
  random: RandomSource
): CombatStrike {
  const target = state.units[targetId];
  const hit = twoRnSuccessRate(forecast.hit, random);
  const critical = hit && rollPercent(forecast.crit, random);
  const damage = hit ? forecast.damage * (critical ? 3 : 1) : 0;
  if (!weapon.unbreakable && (hit || weapon.damageKind === "magical" || weapon.consumeOnMiss)) spendUse(state, actorId);
  target.stats.hp = Math.max(0, target.stats.hp - damage);
  if (target.stats.hp <= 0) {
    target.defeated = true;
  }

  return {
    actorId,
    targetId,
    hit,
    critical,
    baseDamage: forecast.damage,
    damage,
    targetHpAfter: target.stats.hp
  };
}

function resolveCombatInternal(
  state: GameState,
  attackerId: string,
  defenderId: string,
  random: RandomSource,
  policy: CombatArithmetic,
  strikeFacts?: CombatStrikeFact[],
  weaponAvailability?: WeaponAvailabilityFact[]
): CombatResult {
  const forecast = forecastWithArithmetic(state, attackerId, defenderId, policy);
  const rounds: CombatStrike[] = [];
  for (const [unitId, available] of [[attackerId, forecast.attacker.canCounter], [defenderId, forecast.defender.canCounter]] as const) {
    const itemInstanceId = state.units[unitId].equippedItemId;
    weaponAvailability?.push({unitId, available, itemInstanceId,
      itemDefinitionId: itemInstanceId ? state.itemInstances[itemInstanceId].definitionId : undefined});
  }

  if (!forecast.attacker.canCounter || !isOnMap(state.units[attackerId]) || !isOnMap(state.units[defenderId])) return { forecast, rounds };
  const strike = (actorId: string, targetId: string, side: StrikeForecast) => {
    const weapon = getEquippedWeapon(state, actorId);
    if (!side.canCounter || !weapon) return;
    const weaponInstanceId = state.units[actorId].equippedItemId!;
    const count = weapon.brave ? 2 : 1;
    // FE7 completes the current Brave pair even if its first strike breaks the weapon.
    for (let i = 0; i < count; i += 1) {
      if (!isOnMap(state.units[actorId]) || !isOnMap(state.units[targetId])) break;
      const targetHpBefore = state.units[targetId].stats.hp;
      const usesBefore = state.itemInstances[weaponInstanceId].uses;
      const round = applyStrike(state, actorId, targetId, side, weapon, random);
      rounds.push(round);
      strikeFacts?.push({ ...round, weaponInstanceId, weaponDefinitionId: weapon.id, weaponCategory: weapon.weaponType,
        targetHpBefore, effectiveDamage: targetHpBefore - round.targetHpAfter,
        positiveDamageRecorded: round.hit && round.damage > 0,
        weaponExperienceCount: 1 + Number(state.units[actorId].stats.hp === 0 || state.units[targetId].stats.hp === 0),
        usesBefore, usesAfter: state.itemInstances[weaponInstanceId].uses });
    }
  };
  strike(attackerId, defenderId, forecast.attacker);
  strike(defenderId, attackerId, forecast.defender);
  if (forecast.attacker.followUp) strike(attackerId, defenderId, forecast.attacker);
  else if (forecast.defender.followUp) strike(defenderId, attackerId, forecast.defender);
  // Backup equipment is eligible only after the entire exchange has ended.
  for (const id of [attackerId, defenderId]) {
    if (!state.units[id].equippedItemId) normalizeEquipment(state, id);
  }

  return { forecast, rounds };
}


/** Legacy result shape and exactly the original resolution/RNG semantics. */
export function resolveCombat(state: GameState, attackerId: string, defenderId: string, random: RandomSource = battleRandom(state)): CombatResult {
  return resolveCombatInternal(state, attackerId, defenderId, random, LEGACY_ARITHMETIC);
}

/** Additive observation API. This resolves once; it never replays an exchange. */
export function resolveCombatDetailed(state: GameState, attackerId: string, defenderId: string, random: RandomSource = battleRandom(state)): DetailedCombatResult {
  const strikeFacts: CombatStrikeFact[] = [];
  const weaponAvailability: WeaponAvailabilityFact[] = [];
  return { ...resolveCombatInternal(state, attackerId, defenderId, random, LEGACY_ARITHMETIC, strikeFacts, weaponAvailability), strikeFacts, weaponAvailability };
}


/** Isolated candidate probe; only fixture callers should opt in.
 * Clone inputs before calling so this cannot modify a campaign's state.
 */
export function resolveBindingBladeCandidate(
  state: GameState, attackerId: string, defenderId: string, random: RandomSource
): CombatResult {
  return resolveCombatInternal(structuredClone(state), attackerId, defenderId, random, BINDING_BLADE_CANDIDATE);
}
