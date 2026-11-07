import { createReferenceScenario } from "../content/referenceScenario";
import type { WeaponDefinition } from "../rules/types";
import { exampleProgression } from "../gameplay-lab/example";
import { draftRoster } from "../gameplay-lab/roster";
import { createProgressionState, getClassBenefits, getLevel, grantExperience } from "../gameplay-lab/progression";
import { simulateGrowth } from "../gameplay-lab/growth";
import type { GrowthMode } from "../gameplay-lab/growth";
import type { BattleUnit, CombatModel, EncounterDefinition, FixedLoadout, Party, PlayerId, RewardPolicy } from "./types";

export const POV_RULESET = "got-pov-neutral-v1";
export const POV_CONTENT = "neutral-training-v1";
/** Additive campaign content; existing first-encounter saves keep their version. */
export const POV_CAMPAIGN_CONTENT = "neutral-campaign-v1";
export const POV_SAVE_KEY = "got-pov:save:v1";
export const POV_RELEASE_CONTENT = "neutral-release-v1";
export const POV_RELEASE_SAVE_KEY = "got-pov:release:v1";
export const POV_FE7_CONTENT = "neutral-fe7-v1";
export const POV_FE7_SAVE_KEY = "got-pov:fe7:v1";
export const FE7_INITIAL_SEED = 7;
// Reuse the original reference definitions by value, without changing its data.
const referenceWeapons = createReferenceScenario().itemDefinitions;
export function getFe7Weapon(id: string): WeaponDefinition {
  const weapon = referenceWeapons[id];
  if (!weapon || weapon.itemType !== "weapon") throw new Error("Unknown FE7 prototype weapon");
  return structuredClone(weapon);
}
// Fixed neutral equipment and agility-derived AS are a reversible release
// assumption, not final cast equipment or FE7 constitution/weight behavior.
export const fixedLoadouts: readonly FixedLoadout[] = [
  { id: "training-sword", name: "Training sword", might: 3, minRange: 1, maxRange: 1 },
  { id: "short-bow", name: "Short bow", might: 3, minRange: 2, maxRange: 3 },
  { id: "field-knife", name: "Field knife", might: 0, minRange: 1, maxRange: 1 },
  { id: "raider-blade", name: "Raider blade", might: 3, minRange: 1, maxRange: 1 },
  { id: "patrol-bow", name: "Patrol bow", might: 3, minRange: 2, maxRange: 2 },
  { id: "captain-blade", name: "Captain blade", might: 3, minRange: 1, maxRange: 1 }
];
export function getLoadout(id: string): FixedLoadout {
  const loadout = fixedLoadouts.find(entry => entry.id === id);
  if (!loadout) throw new Error("Unknown fixed loadout");
  return { ...loadout };
}
export const playerIds: PlayerId[] = ["guard", "bow", "medic"];
export const povProgression = { ...exampleProgression, rulesetId: POV_RULESET };
export const rewardPolicy: RewardPolicy = { attack: 10, kill: 20, heal: 15, objective: 25, victory: 100, maxPerUnit: 175, maxCarePerTarget: 30 };

// Original mechanics arenas only. The other chat owns canonical scene layouts
// and cast bindings. These maps teach the same provisional tactical rules.
function arena(id: string, name: string, briefing: string, rows: string[], objective: { x: number; y: number }, maxTurns = 20): EncounterDefinition {
  return {
    id, name, briefing, width: rows[0].length, height: rows.length,
    tiles: rows.map(row => [...row].map(cell => cell === "w" ? "wall" : cell === "f" ? "forest" : "plain")),
    objective, maxTurns
  };
}

export const encounters: EncounterDefinition[] = [
  arena("signal-drill", "Signal Drill", "Learn the company: melee, bow range and care. Defeat the three training opponents and secure the beacon at G2.",
    ["........", "..ww....", "...w....", "...f.f..", "..f.....", "........", "........"], { x: 6, y: 1 }),
  arena("ridge-patrol", "Ridge Patrol", "Use the two paths around the ridge. Keep the medic protected while the bow supports the advance. Defeat the patrol and secure the beacon at G2.",
    ["........", "...w....", "...w.f..", "...w....", "...w.f..", "..f.....", "........"], { x: 6, y: 1 }),
  arena("beacon-road", "Beacon Road", "Advance along the broken road. Coordinate the company through forest and stone barriers, defeat the road guard and secure the final beacon at H1.",
    [".........", "....w....", "..f.w.f..", "....w....", "..f......", "...ww....", "........."], { x: 7, y: 0 }, 22)
];
/** Historical alias preserves the first encounter and existing tests/saves. */
export const encounter = encounters[0];

export function encounterIndex(id: string): number {
  const index = encounters.findIndex(entry => entry.id === id);
  if (index < 0) throw new Error("Unknown encounter");
  return index;
}

export function getEncounter(id: string): EncounterDefinition { return encounters[encounterIndex(id)]; }
export function nextEncounterDefinition(id: string): EncounterDefinition | undefined { return encounters[encounterIndex(id) + 1]; }

export function createParty(): Party {
  const roles = { guard: "soldier", bow: "archer", medic: "field-medic" };
  const names = { guard: "Shieldbearer", bow: "Bowhand", medic: "Field Medic" };
  return Object.fromEntries(playerIds.map((id, index) => {
    const initial = createProgressionState(povProgression, roles[id]);
    // Explicit demo fixture: level four exposes promotion after one real mission.
    const progression = grantExperience(initial, 300, povProgression).state;
    return [id, { id, name: names[id], rootClassId: roles[id], progression, growthSeed: index + 7 }];
  })) as Party;
}

export function createBattleUnits(party: Party, growthMode: GrowthMode, encounterId = encounter.id, combatModel?: CombatModel): BattleUnit[] {
  if (combatModel !== undefined && combatModel !== "exchange" && combatModel !== "fe7") throw new Error("Unknown combat model");
  const stage = encounterIndex(encounterId);
  const positions = { guard: { x: 1, y: 4 }, bow: { x: 0, y: 5 }, medic: { x: 1, y: 5 } };
  const players = playerIds.map(id => {
    const member = party[id];
    const role = draftRoster.find(entry => entry.id === member.rootClassId);
    if (!role) throw new Error("Unknown party growth profile");
    const grown = simulateGrowth(role.growth, getLevel(member.progression, povProgression) - 1, growthMode, member.growthSeed).stats;
    const modifiers = getClassBenefits(member.progression, povProgression).statModifiers;
    const stat = (key: string) => Math.max(0, (grown[key] ?? 0) + (modifiers[key] ?? 0));
    const maxHp = stat("vitality");
    const loadoutId = id === "bow" ? "short-bow" : id === "medic" ? "field-knife" : "training-sword";
    const loadout = getLoadout(loadoutId);
    const fe7Weapon = getFe7Weapon(id === "bow" ? "ironBow" : "ironSword");
    return {
      id, name: member.name, team: "player" as const, classId: member.progression.classId,
      // The opening wound teaches care; later camps restore the full company, including temporary knockouts.
      position: { ...positions[id] }, hp: maxHp - (stage === 0 && id === "guard" ? 4 : 0), maxHp,
      power: stat("power") + (combatModel === "fe7" ? 0 : combatModel === "exchange" ? loadout.might : id === "medic" ? 0 : 3), guard: stat("guard"), movement: 4,
      minRange: combatModel === "fe7" ? Math.min(...fe7Weapon.range) : combatModel === "exchange" ? loadout.minRange : id === "bow" ? 2 : 1, maxRange: combatModel === "fe7" ? Math.max(...fe7Weapon.range) : combatModel === "exchange" ? loadout.maxRange : id === "bow" ? 3 : 1,
      healingPower: id === "medic" ? 4 + Math.floor(stat("care") / 2) : 0,
      healingCharges: id === "medic" ? 3 : 0, moved: false, acted: false,
      ...(combatModel === "exchange" ? { attackSpeed: stat("agility"), loadoutId } : {}),
      ...(combatModel === "fe7" ? { fe7: {
        skill: stat("precision"), speed: stat("agility"), luck: 0, magic: 0, resistance: 0,
        constitution: id === "guard" ? 8 : id === "bow" ? 6 : 4,
        weaponId: fe7Weapon.id, weaponUses: fe7Weapon.maxUses
      } } : {})
    };
  });
  const enemy = (id: string, name: string, x: number, y: number, hp: number, power: number, guard: number, range = 1): BattleUnit => ({
    id, name, team: "enemy", classId: range > 1 ? "archer" : "soldier", position: { x, y }, hp, maxHp: hp,
    power: combatModel === "fe7" ? Math.max(0, power - getFe7Weapon(range > 1 ? "ironBow" : "ironAxe").might) : power, guard, movement: 3, minRange: range, maxRange: range, healingPower: 0, healingCharges: 0, moved: false, acted: false,
    ...(combatModel === "exchange" ? { attackSpeed: id === "foe-leader" ? 3 : range > 1 ? 5 : 6, loadoutId: id === "foe-leader" ? "captain-blade" : range > 1 ? "patrol-bow" : "raider-blade" } : {}),
    ...(combatModel === "fe7" ? { fe7: {
      skill: 5 + stage, speed: id === "foe-leader" ? 3 : range > 1 ? 5 : 6,
      luck: 0, magic: 0, resistance: 0, constitution: range > 1 ? 6 : 10,
      weaponId: range > 1 ? "ironBow" : "ironAxe",
      weaponUses: getFe7Weapon(range > 1 ? "ironBow" : "ironAxe").maxUses
    } } : {})
  });
  if (stage === 0) return [...players, enemy("foe-scout", "Training Raider", 5, 4, 14, 10, 3), enemy("foe-bow", "Training Bow", 6, 3, 12, 9, 2, 2), enemy("foe-leader", "Training Captain", 6, 1, 20, 11, 5)];
  if (stage === 1) return [...players, enemy("foe-scout", "Ridge Raider", 5, 4, 18, 12, 4), enemy("foe-bow", "Ridge Bow", 6, 3, 14, 11, 3, 2), enemy("foe-leader", "Patrol Captain", 6, 1, 23, 13, 5)];
  return [...players, enemy("foe-scout", "Road Guard", 5, 4, 20, 13, 4), enemy("foe-bow", "Road Bow", 7, 3, 16, 12, 3, 2), enemy("foe-leader", "Beacon Captain", 7, 0, 28, 14, 6)];
}
