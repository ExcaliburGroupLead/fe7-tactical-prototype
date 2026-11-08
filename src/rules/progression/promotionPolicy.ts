import type { ClassDefinition, ItemDefinition, Stats } from '../types';
import type { Fe7GrowthVector } from './growth';
import type { ProgressionProfileV1, WeaponExperienceCategory } from './types';
import { fields, identifier, integer, record, requireProgression, validateProgressionProfile } from './profile';

export type { PromotionItemDefinition } from '../types';
export interface PromotionGrowthPolicy {
  rates: Fe7GrowthVector;
  caps: Fe7GrowthVector;
  powerStat: 'str';
  growthBoost: boolean;
}
export interface PromotionClassMetadata {
  sourceClassId: number;
  linkedClassId: string | null;
  promoted: boolean;
  baseCon: number;
  baseMov: number;
  classBase: number[];
  bonuses: number[];
  caps: number[];
  reward: { classPower: number; linkedClassPower: number | null };
}
export interface RegisteredPromotionRuleV1 {
  fromClassId: string;
  toClassId: string;
  itemDefinitionId: string;
  /** Positive membership for this exact pair only, not an invented full list. */
  source: { classId: 40; targetClassId: 42; itemId: 100; scenario: 2; classListed: true };
}
export interface RegisteredPromotionPolicyV1 {
  id: 'fe7-ordinary-item-promotion-v1';
  version: 1;
  evidence: '37e3ccfbf7ca5bf822c935fb307e75755e99ea4f83bf77c75acbcdbe5aa40d93';
  scenario: 2;
  equipmentModel: 'no-stat-bonuses-v1';
  finalization: 'ordinary-end-turn';
  categories: WeaponExperienceCategory[];
  classes: Record<string, PromotionClassMetadata>;
  rules: Record<string, RegisteredPromotionRuleV1>;
  growthByClass: Record<string, Record<string, PromotionGrowthPolicy>>;
}
/** Trusted content supplied by an adapter, never accepted from an action/save. */
export interface PromotionPlanningCatalog {
  profile: ProgressionProfileV1;
  categories: readonly WeaponExperienceCategory[];
  classes: Record<string, ClassDefinition>;
  itemDefinitions: Record<string, ItemDefinition>;
  promotion: RegisteredPromotionPolicyV1;
}
export const PROMOTION_POLICY_ID = 'fe7-ordinary-item-promotion-v1';
export const PROMOTION_EVIDENCE = '37e3ccfbf7ca5bf822c935fb307e75755e99ea4f83bf77c75acbcdbe5aa40d93';
export const PROMOTION_CATEGORY_ORDER = ['sword', 'lance', 'axe', 'bow', 'staff', 'anima', 'light', 'dark'] as const;
export const PROMOTION_CORE_STATS = ['maxHp', 'str', 'skl', 'spd', 'def', 'res'] as const satisfies readonly (keyof Stats)[];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export function promotionVector(value: unknown, count: number, max: number): asserts value is number[] {
  requireProgression(Array.isArray(value) && value.length === count && Object.keys(value).length === count, 'Invalid ordered promotion vector');
  for (let i = 0; i < count; i++) requireProgression(integer(value[i], 0, max), 'Invalid promotion vector entry');
}
/** Strict support boundary. Unknown effect/bonus metadata cannot silently work. */
function validateItemDefinitions(definitions: PromotionPlanningCatalog['itemDefinitions']): void {
  record(definitions, 'Promotion item definitions');
  for (const [id, value] of Object.entries(definitions)) {
    const item = record(value, 'Promotion item definition');
    requireProgression(identifier(id) && item.id === id && identifier(item.name), 'Invalid promotion item identity');
    requireProgression(integer(item.maxUses, 1, 255), 'Invalid item maximum uses');
    if (item.itemType === 'weapon') {
      fields(item, ['id', 'name', 'itemType', 'weaponType', 'damageKind', 'rank', 'range', 'might', 'hit', 'crit', 'weight', 'maxUses'], ['effectiveAgainst', 'brave', 'reaver', 'unbreakable', 'consumeOnMiss']);
      requireProgression(typeof item.weaponType === 'string' && ['sword', 'lance', 'axe', 'bow', 'anima', 'light', 'dark'].includes(item.weaponType), 'Unknown weapon category');
      requireProgression(typeof item.damageKind === 'string' && ['physical', 'magical'].includes(item.damageKind), 'Unknown weapon damage kind');
      requireProgression(typeof item.rank === 'string' && ['E', 'D', 'C', 'B', 'A', 'S'].includes(item.rank), 'Invalid weapon rank');
      requireProgression(Array.isArray(item.range) && item.range.length > 0 && item.range.length <= 10 && Object.keys(item.range).length === item.range.length && item.range.every(n => integer(n, 1, 10)), 'Invalid weapon range');
      for (const field of ['might', 'hit', 'crit', 'weight']) requireProgression(integer(item[field], 0, 255), 'Invalid weapon parameter');
      for (const field of ['brave', 'reaver', 'unbreakable', 'consumeOnMiss']) requireProgression(item[field] === undefined || typeof item[field] === 'boolean', 'Invalid weapon flag');
      requireProgression(item.effectiveAgainst === undefined || Array.isArray(item.effectiveAgainst) && Object.keys(item.effectiveAgainst).length === item.effectiveAgainst.length && item.effectiveAgainst.every(identifier), 'Invalid effectiveness metadata');
    } else if (item.itemType === 'staff') {
      fields(item, ['id', 'name', 'itemType', 'rank', 'range', 'maxUses', 'effect'], ['power']);
      requireProgression(item.effect === 'heal', 'Unsupported staff in promotion catalog');
      requireProgression(typeof item.rank === 'string' && ['E', 'D', 'C', 'B', 'A', 'S'].includes(item.rank), 'Invalid staff rank');
      requireProgression(Array.isArray(item.range) && item.range.length > 0 && item.range.length <= 10 && Object.keys(item.range).length === item.range.length && item.range.every(n => integer(n, 1, 10)), 'Invalid staff range');
      requireProgression(item.power === undefined || integer(item.power, 0, 255), 'Invalid staff power');
    } else {
      requireProgression(item.itemType === 'item', 'Unsupported item type');
      if (item.effect === 'promote') {
        fields(item, ['id', 'name', 'itemType', 'effect', 'maxUses']);
        requireProgression(item.maxUses === 1, 'Only last-use promotion items are supported');
      } else {
        fields(item, ['id', 'name', 'itemType', 'effect', 'maxUses'], ['power']);
        requireProgression(item.effect === 'heal' && integer(item.power, 0, 255), 'Unsupported consumable in promotion catalog');
      }
    }
  }
}

export function validatePromotionPlanningCatalog(catalog: PromotionPlanningCatalog): void {
  validateProgressionProfile(catalog.profile);
  requireProgression(Object.keys(catalog.profile.growthProfileIds).length === catalog.profile.growthProfileIds.length, 'Sparse growth profile metadata');
  validateItemDefinitions(catalog.itemDefinitions);
  const p = record(catalog.promotion, 'Registered promotion policy');
  fields(p, ['id', 'version', 'evidence', 'scenario', 'equipmentModel', 'finalization', 'categories', 'classes', 'rules', 'growthByClass']);
  requireProgression(p.id === PROMOTION_POLICY_ID && p.version === 1 && p.evidence === PROMOTION_EVIDENCE && p.scenario === 2, 'Unsupported promotion policy/evidence');
  requireProgression(p.equipmentModel === 'no-stat-bonuses-v1' && p.finalization === 'ordinary-end-turn', 'Unsupported promotion equipment/finalization');
  requireProgression(catalog.profile.policies.promotion.id === p.id && catalog.profile.policies.promotion.version === p.version, 'Profile promotion policy mismatch');
  requireProgression(same(p.categories, PROMOTION_CATEGORY_ORDER) && same(catalog.categories, p.categories), 'Promotion category order mismatch');
  const classes = record(p.classes, 'Promotion classes'), growth = record(p.growthByClass, 'Class growth policies');
  requireProgression(Object.keys(classes).length === 2, 'Exactly one bounded source/target pair is required');
  fields(growth, Object.keys(classes));
  const sourceIds = new Set<number>();
  for (const [id, value] of Object.entries(classes)) {
    requireProgression(identifier(id) && Object.hasOwn(catalog.classes, id) && Object.hasOwn(catalog.profile.classes, id), 'Unknown promotion class');
    const cls = record(value, 'Promotion class');
    fields(cls, ['sourceClassId', 'linkedClassId', 'promoted', 'baseCon', 'baseMov', 'classBase', 'bonuses', 'caps', 'reward']);
    requireProgression(integer(cls.sourceClassId, 1, 255) && !sourceIds.has(Number(cls.sourceClassId)), 'Duplicate/invalid source class identity'); sourceIds.add(Number(cls.sourceClassId));
    requireProgression(cls.linkedClassId === null || identifier(cls.linkedClassId) && Object.hasOwn(classes, cls.linkedClassId), 'Unknown fixed promotion link');
    requireProgression(typeof cls.promoted === 'boolean' && integer(cls.baseCon, 0, 127) && integer(cls.baseMov, 1, 127), 'Invalid class attributes/bases');
    promotionVector(cls.classBase, 8, 255); promotionVector(cls.bonuses, 6, 127); promotionVector(cls.caps, 6, 127);
    const bounds = catalog.profile.classes[id], definition = catalog.classes[id];
    const classDefinition = record(definition, 'Promotion class definition');
    fields(classDefinition, ['id', 'name', 'movementType', 'tags'], ['supply', 'mounted', 'canto', 'gender', 'classCritBonus', 'canSeize', 'weaponRanks']);
    requireProgression(identifier(definition.name) && ['foot', 'armor', 'cavalry', 'flier', 'bandit', 'pirate', 'mage'].includes(definition.movementType) && Array.isArray(definition.tags) && Object.keys(definition.tags).length === definition.tags.length && definition.tags.every(identifier), 'Malformed class definition');
    if (definition.weaponRanks !== undefined) {
      const ranks = record(definition.weaponRanks, 'Promotion class weapon ranks'); fields(ranks, [], PROMOTION_CATEGORY_ORDER);
      requireProgression(Object.values(ranks).every(rank => typeof rank === 'string' && ['E', 'D', 'C', 'B', 'A', 'S'].includes(rank)), 'Invalid class weapon rank');
    }
    requireProgression(definition.id === id && definition.mounted === true && definition.canto === true && typeof definition.gender === 'string' && ['male', 'female'].includes(definition.gender), 'Explicit supported mounted class required');
    requireProgression((definition.supply === undefined || definition.supply === false) && (definition.classCritBonus === undefined || definition.classCritBonus === 0) && (definition.canSeize === undefined || definition.canSeize === false), 'Unsupported class ability');
    requireProgression(bounds.maxLevel === 20 && bounds.maxExperience === 255, 'Unsupported level/EXP bounds');
    requireProgression(PROMOTION_CORE_STATS.every((key, i) => bounds.statCaps[key] === (cls.caps as number[])[i]) && bounds.statCaps.lck === 30 && bounds.statCaps.mag === 0, 'Promotion stat/profile bounds mismatch');
    requireProgression(integer(bounds.statCaps.con, 0, 127) && integer(bounds.statCaps.mov, 1, 127), 'Unsupported CON/MOV bounds');
    requireProgression(same(Object.keys(bounds.weaponExperienceCaps).sort(), [...PROMOTION_CATEGORY_ORDER].sort()) && Object.values(bounds.weaponExperienceCaps).every(n => n === (cls.promoted ? 251 : 181)), 'Promotion WEXP caps mismatch');
    const reward = record(cls.reward, 'Promotion reward class'); fields(reward, ['classPower', 'linkedClassPower']);
    requireProgression(integer(reward.classPower, 1, 127) && (cls.promoted ? integer(reward.linkedClassPower, 1, 127) : reward.linkedClassPower === null), 'Missing target reward metadata');
    const classGrowth = record(growth[id], 'Class growth policies'); fields(classGrowth, catalog.profile.growthProfileIds);
    for (const policy of Object.values(classGrowth)) {
      const g = record(policy, 'Class growth policy'); fields(g, ['rates', 'caps', 'powerStat', 'growthBoost']);
      promotionVector(g.rates, 7, 255); promotionVector(g.caps, 7, 127);
      requireProgression(g.powerStat === 'str' && typeof g.growthBoost === 'boolean' && same(g.caps, [...cls.caps, 30]) && (g.caps as number[])[0] === 60, 'Unsupported or mismatched class growth caps');
    }
  }
  const rules = record(p.rules, 'Promotion rules'); requireProgression(Object.keys(rules).length === 1, 'Exactly one bounded promotion rule required');
  const edges = new Set<string>();
  for (const [id, value] of Object.entries(rules)) {
    requireProgression(identifier(id), 'Invalid promotion rule identity');
    const r = record(value, 'Promotion rule'); fields(r, ['fromClassId', 'toClassId', 'itemDefinitionId', 'source']);
    requireProgression(identifier(r.fromClassId) && identifier(r.toClassId) && r.fromClassId !== r.toClassId && Object.hasOwn(classes, r.fromClassId) && Object.hasOwn(classes, r.toClassId), 'Invalid promotion rule classes');
    const from = catalog.promotion.classes[r.fromClassId], to = catalog.promotion.classes[r.toClassId];
    requireProgression(from.sourceClassId === 40 && to.sourceClassId === 42 && from.linkedClassId === r.toClassId && to.linkedClassId === null && !from.promoted && to.promoted, 'Unsupported fixed promotion pair');
    requireProgression(same(catalog.classes[r.fromClassId].tags, catalog.classes[r.toClassId].tags) && catalog.classes[r.fromClassId].gender === catalog.classes[r.toClassId].gender, 'Unsupported class-attribute transition');
    const source = record(r.source, 'Promotion source membership'); fields(source, ['classId', 'targetClassId', 'itemId', 'scenario', 'classListed']);
    requireProgression(source.classId === 40 && source.targetClassId === 42 && source.itemId === 100 && source.scenario === 2 && source.classListed === true, 'Unproved promotion membership');
    requireProgression(identifier(r.itemDefinitionId), 'Invalid promotion item identity');
    const item = catalog.itemDefinitions[r.itemDefinitionId];
    requireProgression(item?.itemType === 'item' && item.effect === 'promote' && item.maxUses === 1, 'Missing explicit promotion item');
    requireProgression(catalog.profile.promotionPaths.some(edge => edge.fromClassId === r.fromClassId && edge.toClassId === r.toClassId), 'Promotion rule is not a declared history edge');
    edges.add(JSON.stringify([r.fromClassId, r.toClassId]));
  }
  requireProgression(catalog.profile.promotionPaths.length === edges.size && catalog.profile.promotionPaths.every(edge => edges.has(JSON.stringify([edge.fromClassId, edge.toClassId]))), 'Unsupported extra promotion path');
}
