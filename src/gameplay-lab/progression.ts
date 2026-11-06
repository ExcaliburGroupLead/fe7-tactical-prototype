// Independent fixed-class prototype rules. Numeric tuning and the capped career
// XP/no-reset promotion policy are design choices, not reference-game claims.
export interface ClassDefinition {
  id: string;
  name: string;
  role?: string;
  statModifiers?: Record<string, number>;
  abilityIds?: string[];
}

export interface AdvancementEdge {
  fromClassId: string;
  toClassId: string;
  minimumLevel: number;
  requiredAbilityIds?: string[];
}

export interface ProgressionConfig {
  rulesetId: string;
  /** Career XP required for each level, beginning with level one at zero. */
  levelThresholds: number[];
  abilityIds: string[];
  classDefinitions: ClassDefinition[];
  advancements: AdvancementEdge[];
}

export interface ProgressionState {
  schemaVersion: 1;
  rulesetId: string;
  classId: string;
  /** Cumulative career XP up to the final configured level threshold. */
  xp: number;
  /** Explicit learned abilities; current class grants are derived separately. */
  learnedAbilityIds: string[];
  /** Ordered visited class IDs, including the starting and current classes. */
  advancementHistory: string[];
}

export type ProgressionEvent =
  | { type: "level-up"; fromLevel: number; toLevel: number }
  | { type: "class-changed"; fromClassId: string; toClassId: string };

export interface ProgressionTransition {
  state: ProgressionState;
  events: ProgressionEvent[];
}

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function ids(values: string[], label: string, known?: Set<string>): void {
  requireRule(Array.isArray(values), `${label} must be an array`);
  requireRule(values.every(nonempty), `${label} must contain nonempty IDs`);
  requireRule(new Set(values).size === values.length, `${label} contains duplicate IDs`);
  requireRule(!known || values.every((value) => known.has(value)), `${label} contains unknown IDs`);
}

/** Reject invalid configuration rather than silently repairing promotion rules. */
export function validateClassCatalog(config: ProgressionConfig): void {
  requireRule(config && nonempty(config.rulesetId), "A ruleset ID is required");
  const thresholds = config.levelThresholds;
  requireRule(Array.isArray(thresholds) && thresholds.length > 0 && thresholds[0] === 0, "Level thresholds must start at zero");
  requireRule(thresholds.every((value, index) => Number.isSafeInteger(value) && value >= 0 && (index === 0 || value > thresholds[index - 1])), "Level thresholds must be increasing nonnegative safe integers");
  ids(config.abilityIds, "Ability catalog");
  const abilities = new Set(config.abilityIds);
  requireRule(Array.isArray(config.classDefinitions) && config.classDefinitions.length > 0, "At least one class is required");
  ids(config.classDefinitions.map((entry) => entry.id), "Class catalog");
  const classes = new Set(config.classDefinitions.map((entry) => entry.id));
  for (const entry of config.classDefinitions) {
    requireRule(nonempty(entry.name), "A class name is required");
    requireRule(entry.role === undefined || nonempty(entry.role), "Class role must be nonempty when supplied");
    ids(entry.abilityIds ?? [], `Class ${entry.id} abilities`, abilities);
    if (entry.statModifiers !== undefined) {
      requireRule(entry.statModifiers && typeof entry.statModifiers === "object" && !Array.isArray(entry.statModifiers), "Class modifiers must be a numeric record");
      for (const [stat, value] of Object.entries(entry.statModifiers)) {
        requireRule(nonempty(stat) && Number.isSafeInteger(value), "Class modifiers must be signed safe integers");
      }
    }
  }
  requireRule(Array.isArray(config.advancements), "Advancements must be an array");
  const edges = new Set<string>();
  const destinations = new Map<string, string[]>();
  for (const edge of config.advancements) {
    requireRule(classes.has(edge.fromClassId) && classes.has(edge.toClassId), "Advancement refers to an unknown class");
    requireRule(Number.isSafeInteger(edge.minimumLevel) && edge.minimumLevel >= 1 && edge.minimumLevel <= thresholds.length, "Advancement minimum level is outside the career level range");
    ids(edge.requiredAbilityIds ?? [], "Advancement prerequisites", abilities);
    const key = JSON.stringify([edge.fromClassId, edge.toClassId]);
    requireRule(!edges.has(key), "Duplicate advancement edge");
    edges.add(key);
    destinations.set(edge.fromClassId, [...(destinations.get(edge.fromClassId) ?? []), edge.toClassId]);
  }
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const visit = (classId: string) => {
    requireRule(!visiting.has(classId), "Advancement paths must not contain cycles");
    if (visited.has(classId)) return;
    visiting.add(classId);
    for (const next of destinations.get(classId) ?? []) visit(next);
    visiting.delete(classId);
    visited.add(classId);
  };
  for (const classId of classes) visit(classId);
}

function levelForXp(xp: number, config: ProgressionConfig): number {
  let level = 1;
  while (level < config.levelThresholds.length && xp >= config.levelThresholds[level]) level += 1;
  return level;
}

function classById(classId: string, config: ProgressionConfig): ClassDefinition {
  const entry = config.classDefinitions.find((candidate) => candidate.id === classId);
  requireRule(entry, `Unknown class: ${classId}`);
  return entry;
}

function abilitiesFor(classId: string, state: ProgressionState, config: ProgressionConfig): string[] {
  return [...new Set([...(classById(classId, config).abilityIds ?? []), ...state.learnedAbilityIds])];
}

function meetsPrerequisites(edge: AdvancementEdge, state: ProgressionState, config: ProgressionConfig): boolean {
  const abilities = new Set(abilitiesFor(edge.fromClassId, state, config));
  return levelForXp(state.xp, config) >= edge.minimumLevel && (edge.requiredAbilityIds ?? []).every((id) => abilities.has(id));
}

function validateState(state: ProgressionState, config: ProgressionConfig): void {
  validateClassCatalog(config);
  requireRule(state && state.schemaVersion === 1, "Unsupported progression save schema");
  requireRule(state.rulesetId === config.rulesetId, "Progression ruleset mismatch");
  classById(state.classId, config);
  requireRule(Number.isSafeInteger(state.xp) && state.xp >= 0 && state.xp <= config.levelThresholds.at(-1)!, "Career XP is outside the prototype range");
  ids(state.learnedAbilityIds, "Learned abilities", new Set(config.abilityIds));
  ids(state.advancementHistory, "Advancement history", new Set(config.classDefinitions.map((entry) => entry.id)));
  const history = state.advancementHistory;
  requireRule(history.length > 0 && history.at(-1) === state.classId, "Advancement history must end at the current class");
  for (let index = 1; index < history.length; index += 1) {
    const edge = config.advancements.find((candidate) => candidate.fromClassId === history[index - 1] && candidate.toClassId === history[index]);
    requireRule(edge && meetsPrerequisites(edge, state, config), "Save contains an illegal advancement path");
  }
}

export function createProgressionState(config: ProgressionConfig, startClassId: string): ProgressionState {
  validateClassCatalog(config);
  classById(startClassId, config);
  return { schemaVersion: 1, rulesetId: config.rulesetId, classId: startClassId, xp: 0, learnedAbilityIds: [], advancementHistory: [startClassId] };
}

export function getLevel(state: ProgressionState, config: ProgressionConfig): number {
  validateState(state, config);
  return levelForXp(state.xp, config);
}

/** Current class bonuses replace previous class bonuses; they never accumulate. */
export function getClassBenefits(state: ProgressionState, config: ProgressionConfig): { statModifiers: Record<string, number>; abilityIds: string[] } {
  validateState(state, config);
  return { statModifiers: { ...classById(state.classId, config).statModifiers }, abilityIds: abilitiesFor(state.classId, state, config) };
}

export function availableAdvancements(state: ProgressionState, config: ProgressionConfig): AdvancementEdge[] {
  validateState(state, config);
  return config.advancements.filter((edge) => edge.fromClassId === state.classId && !state.advancementHistory.includes(edge.toClassId) && meetsPrerequisites(edge, state, config))
    .map((edge) => ({ ...edge, ...(edge.requiredAbilityIds ? { requiredAbilityIds: [...edge.requiredAbilityIds] } : {}) }));
}

export function grantExperience(state: ProgressionState, amount: number, config: ProgressionConfig): ProgressionTransition {
  validateState(state, config);
  requireRule(Number.isSafeInteger(amount) && amount >= 0, "Experience grant must be a nonnegative safe integer");
  const cap = config.levelThresholds.at(-1)!;
  const next = structuredClone(state);
  // Bound the delta before addition so even a maximum-size grant cannot overflow.
  next.xp += Math.min(amount, cap - state.xp);
  const events: ProgressionEvent[] = [];
  for (let level = levelForXp(state.xp, config) + 1; level <= levelForXp(next.xp, config); level += 1) {
    events.push({ type: "level-up", fromLevel: level - 1, toLevel: level });
  }
  return { state: next, events };
}

export function advanceClass(state: ProgressionState, targetId: string, config: ProgressionConfig): ProgressionTransition {
  const choices = availableAdvancements(state, config);
  requireRule(choices.some((edge) => edge.toClassId === targetId), "Class advancement is not currently available");
  const next = structuredClone(state);
  next.classId = targetId;
  next.advancementHistory.push(targetId);
  return { state: next, events: [{ type: "class-changed", fromClassId: state.classId, toClassId: targetId }] };
}
