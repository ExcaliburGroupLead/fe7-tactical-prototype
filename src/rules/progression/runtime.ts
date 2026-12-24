import { calculateFe7StaffExperience, calculateFe7StaffWeaponExperience, type Fe7StaffExperienceInput } from "./staffRewards";
import type { GameState, Stats } from '../types';
import type { ActionFactsV1 } from '../actionFacts';
import type { ProgressionProfileV1, UnitProgressV1, WeaponExperienceCategory } from './types';
import { validateProgressionSession } from './session';
import { fields, integer, record, requireProgression, weaponExperienceCategories } from './profile';
import { calculateFe7EliwoodNormalCombatExperience, type Fe7NormalCombatExperience } from './experience';
import { calculateFe7WeaponExperience, type Fe7WeaponExperienceInput } from './weaponExperience';
import { calculateFe7Growth, type Fe7GrowthVector, type Fe7GrowthResult } from './growth';
import { planFe7LevelTransition } from './levelTransition';
import { committedBattleSnapshot } from '../battleSnapshot';
import { validatePromotionPlanningCatalog, type RegisteredPromotionPolicyV1 } from './promotionPolicy';
import { createFe7OrdinaryRewardAdapter, validateFe7OrdinaryRewardMetadata, type Fe7OrdinaryRewardMetadata } from './rewardAdapter';
import { battleRandom } from '../random';

/** Opt-in metadata only. Policy implementations never come from a save. */
export interface ProgressionRuntimeState {
  schemaVersion: 1;
  profile: Pick<ProgressionProfileV1, 'id' | 'version' | 'contentId' | 'contentVersion'>;
  operationSequence: number;
  units: Record<string, UnitProgressV1>;
}
export interface ProgressionAwardInput {
  unitId: string;
  experience?: Fe7NormalCombatExperience;
  staffExperience?: Fe7StaffExperienceInput;
  weaponExperience?: Omit<Fe7WeaponExperienceInput, 'current' | 'categoryIndex'> & { category: WeaponExperienceCategory; categoryOrder?: readonly WeaponExperienceCategory[] };
}
export interface RegisteredProgressionCatalog {
  profile: ProgressionProfileV1;
  template: GameState;
  /** Explicit table ordering, not inferred from the application's enum order. */
  categories: readonly WeaponExperienceCategory[];
  randomPolicy: 'prototype-mulberry32-u16-v1';
  /** Trusted adapter consumes detached facts. Must supply actual source markers,
   * post-resolution item identity/counters and eligibility, never animation. */
  deriveAwards(facts: ActionFactsV1, units: Record<string, UnitProgressV1>): ProgressionAwardInput[];
  /** Explicit registered level application policy; no default campaign policy. */
  levelPolicy: 'fe7-ordinary-v1';
  /** Additive trusted capability; neither field is accepted from saved JSON. */
  promotion?: RegisteredPromotionPolicyV1;
  promotionRewards?: Fe7OrdinaryRewardMetadata;
  growth: Record<string, { rates: Fe7GrowthVector; caps: Fe7GrowthVector; powerStat: 'str' | 'mag'; growthBoost: boolean }>;
}
export interface ProgressionContext { catalogs: readonly RegisteredProgressionCatalog[] }
export interface ProgressionEvent {
  operationSequence: number;
  unitId: string;
  experienceAward: number;
  before: UnitProgressV1;
  after: UnitProgressV1;
  growth?: Fe7GrowthResult;
}
export function resolveRuntimeProgressionCatalog(state: GameState, context?: ProgressionContext): RegisteredProgressionCatalog {
  requireProgression(state.progression, 'Promotion requires explicit runtime progression');
  const meta = state.progression;
  const matches = context?.catalogs.filter(c => ['id', 'version', 'contentId', 'contentVersion'].every(k =>
    c.profile[k as keyof typeof meta.profile] === meta.profile[k as keyof typeof meta.profile]));
  requireProgression(matches?.length === 1, 'A unique trusted progression catalog is required');
  const catalog = matches[0];
  requireProgression(catalog.levelPolicy === 'fe7-ordinary-v1', 'Unsupported registered level policy');
  requireProgression(catalog.randomPolicy === 'prototype-mulberry32-u16-v1', 'Unsupported registered RNG policy');
  requireProgression(catalog.categories.length === 8 && new Set(catalog.categories).size === 8 && catalog.categories.every(c => weaponExperienceCategories.includes(c)), 'Eight explicit distinct WEXP categories required');
  if (catalog.promotion) {
    validatePromotionPlanningCatalog({profile: catalog.profile, categories: catalog.categories,
      classes: catalog.template.classes, itemDefinitions: catalog.template.itemDefinitions, promotion: catalog.promotion});
    validateFe7OrdinaryRewardMetadata(catalog.promotionRewards, catalog.template);
    const rewards = catalog.promotionRewards!;
    fields(rewards.classes, Object.keys(catalog.template.classes));
    fields(rewards.units, Object.keys(catalog.template.units));
    fields(rewards.items, Object.keys(catalog.template.itemDefinitions).filter(id => catalog.template.itemDefinitions[id].itemType !== 'item'));
    requireProgression(JSON.stringify(rewards.categories) === JSON.stringify(catalog.categories), 'Promotion reward categories mismatch');
    for (const [id, cls] of Object.entries(catalog.promotion.classes)) {
      const r = rewards.classes[id];
      requireProgression(r.promoted === cls.promoted && r.classPower === cls.reward.classPower && r.linkedClassPower === cls.reward.linkedClassPower &&
        JSON.stringify(r.classBase) === JSON.stringify(cls.classBase), 'Promotion reward class mismatch');
    }
    // All class/growth combinations in this opt-in edition must be explicit.
    for (const id of Object.keys(catalog.profile.classes))
      requireProgression(catalog.promotion.growthByClass[id], 'Missing class-specific promotion growth');
  } else requireProgression(catalog.promotionRewards === undefined, 'Promotion rewards require a registered promotion policy');
  return catalog;
}
export function validateRuntimeProgression(state: GameState, context?: ProgressionContext): void {
  if (!state.progression) return;
  const meta = record(state.progression, 'Runtime progression');
  fields(meta, ['schemaVersion', 'profile', 'operationSequence', 'units']);
  requireProgression(meta.schemaVersion === 1 && integer(meta.operationSequence, 0), 'Invalid progression operation sequence');
  const catalog = resolveRuntimeProgressionCatalog(state, context);
  for (const unit of Object.values(state.progression.units))
    planFe7LevelTransition({level: unit.level, experience: unit.experience, award: 0, eligible: true});
  const battle = structuredClone(state); delete battle.progression;
  validateProgressionSession({schemaVersion: 1, kind: 'shared-progression-session', profile: meta.profile,
    battle, units: meta.units}, catalog.profile, catalog.template, "numeric-wexp");
}

/** Runs only inside the original canonical action draft, before its sole commit.
 * No public reducer consumes these returned events to award anything again. */
export function applyRuntimeProgression(draft: GameState, facts: ActionFactsV1, context?: ProgressionContext): ProgressionEvent[] {
  if (!draft.progression) return [];
  const catalog = resolveRuntimeProgressionCatalog(draft, context), meta = draft.progression;
  if (facts.stage !== 'action') return [];
  requireProgression(meta.operationSequence < Number.MAX_SAFE_INTEGER, 'Progression sequence exhausted');
  meta.operationSequence++;
  // Adapter cannot mutate draft, facts or live RNG through its arguments.
  const awards = facts.action.type === 'attack' || facts.action.type === 'staff'
    ? structuredClone(catalog.promotion
      ? createFe7OrdinaryRewardAdapter(catalog.promotionRewards!, catalog.template)(structuredClone(facts), structuredClone(meta.units))
      : catalog.deriveAwards(structuredClone(facts), structuredClone(meta.units))) : [];
  const order = facts.action.type === 'attack' ? [facts.action.attackerId, facts.action.defenderId] : [facts.actorId];
  requireProgression(new Set(awards.map(a => a.unitId)).size === awards.length, 'Duplicate progression award');
  requireProgression(awards.every(a => order.includes(a.unitId) && Object.hasOwn(meta.units, a.unitId)), 'Award for an unrelated or unregistered unit');
  awards.sort((a, b) => order.indexOf(a.unitId) - order.indexOf(b.unitId));
  const initialProgress = structuredClone(meta.units);
  const pending = awards.map(award => {
    const progress = meta.units[award.unitId], before = structuredClone(progress);
    let experienceAward = 0, levelUp = false;
    if (award.experience) {
      requireProgression(facts.action.type === 'attack', 'Ordinary combat EXP cannot award a staff action');
      requireProgression(award.experience.actor.level === progress.level && award.experience.actor.experience === progress.experience,
        'Experience input does not match canonical progression');
      const actor = facts.units[award.unitId].after;
      const opponentId = award.unitId === facts.action.attackerId ? facts.action.defenderId : facts.action.attackerId;
      const opponent = facts.units[opponentId].after;
      requireProgression(award.experience.actor.player === (actor.faction === 'player') &&
        award.experience.actor.alive === (!actor.defeated && actor.stats.hp > 0) &&
        award.experience.target.player === (opponent.faction === 'player') &&
        award.experience.target.alive === (!opponent.defeated && opponent.stats.hp > 0) &&
        (!initialProgress[opponentId] || award.experience.target.level === initialProgress[opponentId].level),
        'Experience input does not match resolved participants');
      experienceAward = calculateFe7EliwoodNormalCombatExperience(award.experience).amount;
    }
    if (award.staffExperience) {
      const actor = facts.units[award.unitId].after;
      requireProgression(!award.experience && facts.action.type === 'staff' && award.unitId === facts.actorId &&
        award.staffExperience.player === (actor.faction === 'player') && award.staffExperience.experience === progress.experience,
        'Staff EXP input does not match canonical action/progression');
      experienceAward = calculateFe7StaffExperience(award.staffExperience);
    }
    if (award.experience || award.staffExperience) {
      const next = planFe7LevelTransition({level: progress.level, experience: progress.experience, award: experienceAward, eligible: true});
      experienceAward = next.displayedAward;
      requireProgression(integer(next.level, progress.level, progress.level + 1) && integer(next.experience, 0, 255) &&
        next.growthRequired === (next.level === progress.level + 1), 'Invalid registered level transition');
      progress.level = next.level; progress.experience = next.experience; levelUp = next.growthRequired;
    }
    if (award.weaponExperience) {
      const input = award.weaponExperience, categoryIndex = catalog.categories.indexOf(input.category);
      requireProgression(!input.categoryOrder || input.categoryOrder.length === catalog.categories.length && input.categoryOrder.every((c, i) => c === catalog.categories[i]), 'Reward adapter category ordering mismatch');
      requireProgression(categoryIndex >= 0 && Object.hasOwn(progress.weaponExperience, input.category), 'Unregistered WEXP category');
      const current = catalog.categories.map(c => progress.weaponExperience[c] ?? 0);
      requireProgression(facts.action.type !== 'staff' || input.countedAttempts === 1, 'Ordinary staff requires one canonical WEXP count');
      const result = facts.action.type === 'staff' ? calculateFe7StaffWeaponExperience({...input, categoryIndex, current})
        : calculateFe7WeaponExperience({...input, categoryIndex, current});
      progress.weaponExperience[input.category] = result.after;
    }
    return {award, levelUp, event: {operationSequence: meta.operationSequence, unitId: award.unitId, experienceAward, before,
      after: structuredClone(progress)} as ProgressionEvent};
  });
  // Both EXP awards precede actor then target growth. Max-HP growth does not heal.
  for (const {award, levelUp, event} of pending) {
    if (!levelUp) continue;
    const progress = meta.units[award.unitId];
    const policy = catalog.promotion
      ? catalog.promotion.growthByClass[draft.units[award.unitId].classId]?.[progress.growthProfileId]
      : catalog.growth[progress.growthProfileId];
    requireProgression(policy, 'Missing explicitly registered growth policy');
    const stats = draft.units[award.unitId].stats;
    const keys: (keyof Stats)[] = ['maxHp', policy.powerStat, 'skl', 'spd', 'def', 'res', 'lck'];
    const random = battleRandom(draft);
    const result = calculateFe7Growth({...policy, current: keys.map(k => stats[k]) as unknown as Fe7GrowthVector,
      nextUint16: () => random.nextInt(65536)});
    keys.forEach((k, i) => { stats[k] = result.after[i]; });
    event.growth = result;
  }
  validateRuntimeProgression(draft, context);
  return structuredClone(pending.map(p => p.event));
}

/** Explicit opt-in creation. Fixed/legacy states are never migrated implicitly. */
export function createRuntimeProgressionBattle(catalog: RegisteredProgressionCatalog, units: Record<string, UnitProgressV1>): GameState {
  const battle = structuredClone(catalog.template);
  const {id, version, contentId, contentVersion} = catalog.profile;
  battle.progression = {schemaVersion: 1, profile: {id, version, contentId, contentVersion}, operationSequence: 0, units: structuredClone(units)};
  validateRuntimeProgression(battle, {catalogs: [catalog]});
  return battle;
}
export function serializeRuntimeProgressionBattle(state: GameState, context: ProgressionContext): string {
  requireProgression(state.progression, 'Expected an explicitly opted-in battle');
  validateRuntimeProgression(state, context);
  const plain = structuredClone(state), meta = plain.progression!;
  delete plain.progression;
  const battle = committedBattleSnapshot(plain);
  battle.progression = meta;
  validateRuntimeProgression(battle, context);
  const text = JSON.stringify({schemaVersion: 2, kind: 'shared-progression-runtime', battle});
  requireProgression(text.length <= 1024 * 1024, 'Progression snapshot too large');
  return text;
}
export function parseRuntimeProgressionBattle(text: string, context: ProgressionContext): GameState {
  requireProgression(text.length <= 1024 * 1024, 'Progression snapshot too large');
  const value = record(JSON.parse(text), 'Progression snapshot');
  fields(value, ['schemaVersion', 'kind', 'battle']);
  requireProgression(value.schemaVersion === 2 && value.kind === 'shared-progression-runtime', 'Unsupported progression snapshot');
  const battle = record(value.battle, 'Progression battle') as unknown as GameState;
  requireProgression(battle.progression, 'Missing progression metadata');
  validateRuntimeProgression(battle, context);
  return structuredClone(battle);
}
