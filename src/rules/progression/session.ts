import { committedBattleSnapshot, validateBattleSnapshot } from "../battleSnapshot";
import { calculateAid } from "../stats";
import type { GameState } from "../types";
import { fields, identifier, integer, progressionStats, record, requireProgression, validateProgressionProfile } from "./profile";
import type { ProgressionProfileV1, ProgressionSessionV1, UnitProgressV1 } from "./types";

/** Opt-in envelope only. The caller supplies a trusted factory result/profile;
 * neither can be sourced from the session's own JSON. This checks legal data,
 * not proof that rewards were earned. It does not run any progression policy. */
export function validateProgressionSession(value: unknown, profile: ProgressionProfileV1, template: GameState, equipmentPolicy: "fixed-class" | "numeric-wexp" = "fixed-class"): asserts value is ProgressionSessionV1 {
  validateProgressionProfile(profile);
  const session = record(value, "Progression session"); fields(session, ["schemaVersion", "kind", "profile", "battle", "units"]);
  requireProgression(session.schemaVersion === 1 && session.kind === "shared-progression-session", "Unsupported progression session schema");
  const reference = record(session.profile, "Progression profile reference"); fields(reference, ["id", "version", "contentId", "contentVersion"]);
  for (const key of ["id", "version", "contentId", "contentVersion"] as const) requireProgression(reference[key] === profile[key], "Progression profile/content version mismatch");
  for (const id of Object.keys(profile.classes)) requireProgression(Object.hasOwn(template.classes, id), "Profile class is absent from trusted battle content");
  const battle = record(session.battle, "Progression battle"), battleUnits = record(battle.units, "Battle units");
  const progress = record(session.units, "Unit progression"); fields(progress, Object.keys(profile.units));
  const adjustedTemplate = structuredClone(template);
  for (const [id, contract] of Object.entries(profile.units)) {
    requireProgression(Object.hasOwn(template.units, id) && template.units[id].classId === contract.initialClassId, "Progression roster does not match the trusted starting content");
    const unit = record(battleUnits[id], "Progressing battle unit"), advancement = record(progress[id], "Unit progress");
    fields(advancement, ["level", "experience", "weaponExperience", "growthProfileId", "classHistory"]);
    requireProgression(identifier(unit.classId) && Object.hasOwn(profile.classes, unit.classId), "Progressing unit class is unknown");
    const bounds = profile.classes[unit.classId];
    requireProgression(integer(advancement.level, 1, bounds.maxLevel) && integer(advancement.experience, 0, bounds.maxExperience), "Level or EXP exceeds the explicit profile bounds");
    requireProgression(advancement.growthProfileId === contract.growthProfileId, "Unit growth profile changed");
    const history = advancement.classHistory;
    requireProgression(Array.isArray(history) && history.length > 0 && history.every(identifier) && new Set(history).size === history.length && history[0] === contract.initialClassId && history.at(-1) === unit.classId, "Invalid class history endpoints or repeated classes");
    for (let index = 1; index < history.length; index++) requireProgression(profile.promotionPaths.some(edge => edge.fromClassId === history[index - 1] && edge.toClassId === history[index]), "Class history contains an unsupported promotion path");
    const weaponExperience = record(advancement.weaponExperience, "Unit weapon EXP"); fields(weaponExperience, Object.keys(bounds.weaponExperienceCaps));
    for (const [category, cap] of Object.entries(bounds.weaponExperienceCaps)) requireProgression(integer(weaponExperience[category], 0, cap), "Weapon EXP exceeds the explicit class bounds");
    const stats = record(unit.stats, "Progressed stats"); fields(stats, [...progressionStats, "hp"]);
    for (const stat of progressionStats) requireProgression(integer(stats[stat], stat === "maxHp" ? 1 : 0, bounds.statCaps[stat]), "Progressed stats exceed the explicit class caps");
    requireProgression(integer(stats.hp, 0, Number(stats.maxHp)), "Current HP is outside the progressed maximum");
    // Only class/stats validated above may differ from fixed authored content.
    // All other battle/inventory/activation checks stay in the original validator.
    adjustedTemplate.units[id].classId = unit.classId;
    adjustedTemplate.units[id].stats = structuredClone(unit.stats) as GameState["units"][string]["stats"];
  }
  // Numeric equipment context is built only after every progression field above
  // has passed profile bounds. Keep the strict fixed snapshot shape and all
  // ownership, durability, silence and weapon-type checks unchanged.
  const weaponExperience = equipmentPolicy === "numeric-wexp"
    ? Object.fromEntries(Object.entries(progress).map(([id, value]) => [id, (value as UnitProgressV1).weaponExperience])) : undefined;
  validateBattleSnapshot(session.battle, adjustedTemplate, weaponExperience);
  const validated = session.battle as GameState;
  for (const unit of Object.values(validated.units)) if (unit.rescuedUnitId) {
    requireProgression(calculateAid(validated, unit.id) >= validated.units[unit.rescuedUnitId].stats.con, "Progressed stats invalidate the existing carrying capacity");
  }
}

export function createProgressionSession(battle: GameState, units: Record<string, UnitProgressV1>, profile: ProgressionProfileV1, template: GameState, equipmentPolicy: "fixed-class" | "numeric-wexp" = "fixed-class"): ProgressionSessionV1 {
  validateProgressionProfile(profile);
  const session = structuredClone({ schemaVersion: 1 as const, kind: "shared-progression-session" as const,
    profile: { id: profile.id, version: profile.version, contentId: profile.contentId, contentVersion: profile.contentVersion }, battle, units });
  validateProgressionSession(session, profile, template, equipmentPolicy);
  return session;
}

/** Never writes storage or rewrites an old namespace. Tentative movement uses
 * the original rollback rule, while committed support/Canto is retained. */
export function serializeProgressionSession(session: ProgressionSessionV1, profile: ProgressionProfileV1, template: GameState, equipmentPolicy: "fixed-class" | "numeric-wexp" = "fixed-class"): string {
  validateProgressionSession(session, profile, template, equipmentPolicy);
  const saved = structuredClone(session); saved.battle = committedBattleSnapshot(session.battle);
  validateProgressionSession(saved, profile, template, equipmentPolicy);
  const raw = JSON.stringify(saved);
  requireProgression(raw.length <= MAX_PROGRESSION_SESSION_CHARACTERS, "Progression session exceeds the supported size");
  return raw;
}

export const MAX_PROGRESSION_SESSION_CHARACTERS = 1024 * 1024;

export function parseProgressionSession(raw: string, profile: ProgressionProfileV1, template: GameState, equipmentPolicy: "fixed-class" | "numeric-wexp" = "fixed-class"): ProgressionSessionV1 {
  requireProgression(typeof raw === "string" && raw.length <= MAX_PROGRESSION_SESSION_CHARACTERS, "Progression session exceeds the supported size");
  const parsed: unknown = JSON.parse(raw);
  validateProgressionSession(parsed, profile, template, equipmentPolicy);
  return parsed;
}
