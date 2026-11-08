import type { ProgressionPolicyKind, ProgressionProfileV1, ProgressionStat, WeaponExperienceCategory } from "./types";

export const progressionStats: readonly ProgressionStat[] = ["maxHp", "str", "mag", "skl", "spd", "lck", "def", "res", "con", "mov"];
export const weaponExperienceCategories: readonly WeaponExperienceCategory[] = ["sword", "lance", "axe", "bow", "anima", "light", "dark", "staff"];
export const progressionPolicyKinds: readonly ProgressionPolicyKind[] = ["experience", "weaponExperience", "growth", "promotion", "random"];

export function requireProgression(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
export function record(value: unknown, label: string): Record<string, unknown> {
  requireProgression(value !== null && typeof value === "object" && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value)), `${label} must be a plain object`);
  return value as Record<string, unknown>;
}
export function fields(value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []): void {
  const allowed = new Set([...required, ...optional]);
  requireProgression(required.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key => allowed.has(key)), "Missing or unsupported progression fields");
}
export function identifier(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 128 && value.trim() === value && !["__proto__", "prototype", "constructor"].includes(value);
}
export function integer(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isSafeInteger(value) && Number(value) >= min && Number(value) <= max;
}
export function keys(value: Record<string, unknown>, label: string): string[] {
  const result = Object.keys(value);
  requireProgression(result.length > 0 && result.every(identifier), `${label} requires safe nonempty identifiers`);
  return result;
}

export function validateProgressionProfile(value: unknown): asserts value is ProgressionProfileV1 {
  const profile = record(value, "Progression profile");
  fields(profile, ["schemaVersion", "id", "version", "contentId", "contentVersion", "policies", "classes", "growthProfileIds", "promotionPaths", "units"]);
  requireProgression(profile.schemaVersion === 1 && identifier(profile.id) && identifier(profile.contentId) && integer(profile.version, 1) && integer(profile.contentVersion, 1), "Unsupported progression profile identity/version");
  const policies = record(profile.policies, "Progression policies"); fields(policies, progressionPolicyKinds);
  for (const kind of progressionPolicyKinds) {
    const policy = record(policies[kind], `${kind} policy`); fields(policy, ["id", "version"]);
    requireProgression(identifier(policy.id) && integer(policy.version, 1), "Every progression policy needs an explicit identity/version");
  }
  const classes = record(profile.classes, "Progression classes"), classIds = keys(classes, "Progression classes");
  for (const id of classIds) {
    const bounds = record(classes[id], "Class progression bounds"); fields(bounds, ["maxLevel", "maxExperience", "statCaps", "weaponExperienceCaps"]);
    requireProgression(integer(bounds.maxLevel, 1) && integer(bounds.maxExperience, 0), "Class level/EXP bounds must be explicit safe integers");
    const caps = record(bounds.statCaps, "Stat caps"); fields(caps, progressionStats);
    for (const stat of progressionStats) requireProgression(integer(caps[stat], stat === "maxHp" ? 1 : 0), "Stat caps must be explicit nonnegative safe integers (max HP positive)");
    const weaponCaps = record(bounds.weaponExperienceCaps, "Weapon EXP caps"); fields(weaponCaps, [], weaponExperienceCategories);
    for (const cap of Object.values(weaponCaps)) requireProgression(integer(cap, 0), "Weapon EXP caps must be nonnegative safe integers");
  }
  requireProgression(Array.isArray(profile.growthProfileIds) && profile.growthProfileIds.length > 0 && profile.growthProfileIds.every(identifier) && new Set(profile.growthProfileIds).size === profile.growthProfileIds.length, "Growth profile IDs must be nonempty, known and unique");
  requireProgression(Array.isArray(profile.promotionPaths), "Promotion paths must be an explicit array");
  const edges = new Set<string>(), children = new Map<string, string[]>();
  for (const input of profile.promotionPaths) {
    const edge = record(input, "Promotion path"); fields(edge, ["fromClassId", "toClassId"]);
    requireProgression(identifier(edge.fromClassId) && identifier(edge.toClassId) && Object.hasOwn(classes, edge.fromClassId) && Object.hasOwn(classes, edge.toClassId), "Promotion path names an unknown class");
    const key = JSON.stringify([edge.fromClassId, edge.toClassId]);
    requireProgression(!edges.has(key), "Duplicate promotion path"); edges.add(key);
    children.set(edge.fromClassId, [...(children.get(edge.fromClassId) ?? []), edge.toClassId]);
  }
  const visiting = new Set<string>(), visited = new Set<string>();
  const visit = (id: string): void => {
    requireProgression(!visiting.has(id), "Promotion paths cannot contain cycles");
    if (visited.has(id)) return;
    visiting.add(id); for (const child of children.get(id) ?? []) visit(child);
    visiting.delete(id); visited.add(id);
  };
  classIds.forEach(visit);
  const units = record(profile.units, "Progression unit contracts");
  for (const id of keys(units, "Progression unit contracts")) {
    const unit = record(units[id], "Progression unit contract"); fields(unit, ["initialClassId", "growthProfileId"]);
    requireProgression(identifier(unit.initialClassId) && Object.hasOwn(classes, unit.initialClassId), "Unit initial class is unknown");
    requireProgression(identifier(unit.growthProfileId) && profile.growthProfileIds.includes(unit.growthProfileId), "Unit growth profile is unknown");
  }
}

/** Current scaffold reports every referenced policy as pending. No registered
 * runtime implementation or formulas exist yet; serialized IDs cannot enable it. */
export function progressionReadiness(profile: ProgressionProfileV1): { enabled: false; pendingPolicies: { kind: ProgressionPolicyKind; id: string; version: number }[] } {
  validateProgressionProfile(profile);
  return { enabled: false, pendingPolicies: progressionPolicyKinds.map(kind => ({ kind, ...profile.policies[kind] })) };
}
