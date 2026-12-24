import type { GameState, ItemInstance, Unit } from '../types';
import type { UnitProgressV1 } from './types';
import { fields, identifier, integer, progressionStats, record, requireProgression } from './profile';
import { transformFe7PromotionCore } from './promotion';
import { fe7WeaponRank } from './weaponExperience';
import { PROMOTION_CATEGORY_ORDER, PROMOTION_CORE_STATS, validatePromotionPlanningCatalog, type PromotionPlanningCatalog } from './promotionPolicy';

export interface PromotionMaterialRequest {
  type: 'promote';
  unitId: string;
  itemInstanceId: string;
  ruleId: string;
  expectedClassId: string;
  expectedOperationSequence: number;
}
/** Unsaved direct/controller intent. A canonical context token is validated by
 * the whole-state action adapter, not by the material-only kernel. */
export interface PromoteRequest extends PromotionMaterialRequest {
  expectedContextToken: string;
}
/** Detached canonical projection. The canonical action adapter validates the
 * whole GameState/context first and the whole candidate before its sole commit.
 * These are not client-supplied eligibility flags or a standalone action API. */
export interface PromotionPlanningInput {
  request: PromotionMaterialRequest;
  actor: Unit;
  progress: UnitProgressV1;
  itemInstances: Record<string, ItemInstance>;
  operationSequence: number;
  phase: GameState['phase'];
  activation: GameState['activation'];
  fogOfWar: boolean;
  weather: 'clear' | 'rain' | 'snow';
  battleFinished: boolean;
}
export interface PromotionMaterialPlan {
  ruleId: string;
  operationSequence: number;
  before: { actor: Unit; progress: UnitProgressV1; item: ItemInstance };
  after: { actor: Unit; progress: UnitProgressV1; item: ItemInstance };
  finalization: 'ordinary-end-turn';
}

function validateActor(input: PromotionPlanningInput, catalog: PromotionPlanningCatalog): void {
  const u = record(input.actor, 'Promotion actor');
  fields(u, ['id', 'name', 'faction', 'classId', 'stats', 'position', 'inventory', 'hasActed', 'statuses'], ['equippedItemId', 'rescuedUnitId', 'carriedBy', 'ai', 'hidden', 'defeated', 'supply']);
  requireProgression(identifier(u.id) && identifier(u.name) && identifier(u.classId) && Object.hasOwn(catalog.promotion.classes, u.classId), 'Unknown promotion actor/class');
  requireProgression(u.faction === 'player' && u.hasActed === false && (u.hidden === undefined || u.hidden === false) && (u.defeated === undefined || u.defeated === false) && (u.supply === undefined || u.supply === false), 'Actor cannot use ordinary promotion');
  requireProgression(u.rescuedUnitId === undefined && u.carriedBy === undefined && Array.isArray(u.statuses) && u.statuses.length === 0, 'Promotion with carry/status is unsupported');
  const pos = record(u.position, 'Promotion position'); fields(pos, ['x', 'y']);
  requireProgression(integer(pos.x, 0) && integer(pos.y, 0), 'Invalid promotion position');
  const bounds = catalog.profile.classes[u.classId], stats = record(u.stats, 'Promotion base stats'); fields(stats, [...progressionStats, 'hp']);
  for (const key of progressionStats) requireProgression(integer(stats[key], key === 'maxHp' ? 1 : 0, bounds.statCaps[key]), 'Pre-promotion stats exceed profile bounds');
  requireProgression(integer(stats.hp, 1, Number(stats.maxHp)), 'Invalid promotion current HP');
  const p = record(input.progress, 'Promotion progress'); fields(p, ['level', 'experience', 'weaponExperience', 'growthProfileId', 'classHistory']);
  const contract = catalog.profile.units[u.id]; requireProgression(contract, 'Unregistered promotion unit');
  requireProgression(integer(p.level, 10, 20) && integer(p.experience, 0, 255) && (Number(p.experience) <= 99 || p.experience === 255) && (p.level !== 20 || p.experience === 255), 'Ineligible promotion level/EXP');
  requireProgression(p.growthProfileId === contract.growthProfileId, 'Promotion growth identity mismatch');
  const history = p.classHistory;
  requireProgression(Array.isArray(history) && history.length > 0 && history.length <= Object.keys(catalog.profile.classes).length && history.every(identifier) && new Set(history).size === history.length && history[0] === contract.initialClassId && history.at(-1) === u.classId, 'Invalid promotion class history');
  for (let i = 1; i < history.length; i++) requireProgression(catalog.profile.promotionPaths.some(edge => edge.fromClassId === history[i - 1] && edge.toClassId === history[i]), 'Unsupported promotion history edge');
  const ranks = record(p.weaponExperience, 'Promotion ranks'); fields(ranks, PROMOTION_CATEGORY_ORDER);
  for (const key of PROMOTION_CATEGORY_ORDER) requireProgression(integer(ranks[key], 0, bounds.weaponExperienceCaps[key]), 'Invalid promotion rank');
  requireProgression(Array.isArray(u.inventory) && u.inventory.length > 0 && u.inventory.length <= 5 && new Set(u.inventory).size === u.inventory.length && u.inventory.every(identifier), 'Invalid promotion inventory');
  const instances = record(input.itemInstances, 'Promotion item instances');
  for (const id of u.inventory) {
    requireProgression(Object.hasOwn(instances, id), 'Unknown promotion inventory instance');
    const item = record(instances[id], 'Promotion item instance'); fields(item, ['id', 'definitionId', 'uses']);
    requireProgression(item.id === id && identifier(item.definitionId) && Object.hasOwn(catalog.itemDefinitions, item.definitionId), 'Invalid promotion item instance identity');
    requireProgression(integer(item.uses, 1, catalog.itemDefinitions[item.definitionId].maxUses), 'Invalid promotion item uses');
  }
  requireProgression(u.equippedItemId === undefined || typeof u.equippedItemId === 'string' && input.actor.inventory.includes(u.equippedItemId) && canEquip(input, catalog, u.equippedItemId, input.progress), 'Invalid pre-promotion equipment');
}
function canEquip(input: PromotionPlanningInput, catalog: PromotionPlanningCatalog, id: string, progress: UnitProgressV1): boolean {
  const item = input.itemInstances[id], definition = item && catalog.itemDefinitions[item.definitionId];
  if (!item || item.uses <= 0 || definition.itemType !== 'weapon') return false;
  const rank = fe7WeaponRank(progress.weaponExperience[definition.weaponType] ?? 0);
  return !!rank && 'EDCBAS'.indexOf(rank) >= 'EDCBAS'.indexOf(definition.rank);
}

/** Pure material transformation only. No RNG or reward/growth callback exists
 * on this API; no mutable alias to the caller survives in its result. */
export function planOrdinaryPromotion(input: PromotionPlanningInput, catalog: PromotionPlanningCatalog): PromotionMaterialPlan {
  validatePromotionPlanningCatalog(catalog);
  const raw = record(input, 'Promotion planning input');
  fields(raw, ['request', 'actor', 'progress', 'itemInstances', 'operationSequence', 'phase', 'activation', 'fogOfWar', 'weather', 'battleFinished']);
  const request = record(input.request, 'Promotion request'); fields(request, ['type', 'unitId', 'itemInstanceId', 'ruleId', 'expectedClassId', 'expectedOperationSequence']);
  requireProgression(request.type === 'promote' && ['unitId', 'itemInstanceId', 'ruleId', 'expectedClassId'].every(key => identifier(request[key])), 'Invalid promotion request');
  requireProgression(integer(input.operationSequence, 0, Number.MAX_SAFE_INTEGER - 1) && request.expectedOperationSequence === input.operationSequence, 'Stale or exhausted promotion sequence');
  requireProgression(input.phase === 'player' && input.fogOfWar === false && input.weather === 'clear' && input.battleFinished === false, 'Unsupported promotion battle context');
  validateActor(input, catalog);
  const {actor, progress} = input;
  requireProgression(request.unitId === actor.id && request.expectedClassId === actor.classId && Object.hasOwn(catalog.promotion.rules, input.request.ruleId), 'Stale promotion actor/class/rule');
  const rule = catalog.promotion.rules[input.request.ruleId];
  requireProgression(actor.classId === rule.fromClassId && !progress.classHistory.includes(rule.toClassId), 'Unsupported or repeated promotion target');
  if (input.activation !== undefined) {
    const a = record(input.activation, 'Promotion activation'); fields(a, ['unitId', 'origin', 'movementSpent', 'committed']);
    const origin = record(a.origin, 'Promotion origin'); fields(origin, ['x', 'y']);
    requireProgression(a.unitId === actor.id && a.committed === false && a.movementSpent === 0 && origin.x === actor.position.x && origin.y === actor.position.y, 'Promotion requires a fresh unmoved activation');
  }
  const item = input.itemInstances[input.request.itemInstanceId];
  requireProgression(actor.inventory[0] === input.request.itemInstanceId && item && item.definitionId === rule.itemDefinitionId && item.uses === 1, 'Promotion requires its registered last-use item in slot zero');
  const from = catalog.promotion.classes[rule.fromClassId], to = catalog.promotion.classes[rule.toClassId];
  const core = transformFe7PromotionCore({linkedClassId: to.sourceClassId,
    stats: [...PROMOTION_CORE_STATS.map(k => actor.stats[k]), actor.stats.lck], currentHp: actor.stats.hp,
    targetBonuses: to.bonuses, targetCaps: to.caps,
    weaponExperience: PROMOTION_CATEGORY_ORDER.map(k => progress.weaponExperience[k]!), oldClassBase: from.classBase, targetClassBase: to.classBase});
  const after = structuredClone({actor, progress, item});
  after.actor.classId = rule.toClassId;
  PROMOTION_CORE_STATS.forEach((key, i) => { after.actor.stats[key] = core.stats[i]; });
  after.actor.stats.con = actor.stats.con - from.baseCon + to.baseCon;
  after.actor.stats.mov = actor.stats.mov - from.baseMov + to.baseMov;
  requireProgression(integer(actor.stats.con - from.baseCon, -128, 127) && integer(actor.stats.mov - from.baseMov, -128, 127), 'Unsupported personal CON/MOV residual');
  const bounds = catalog.profile.classes[rule.toClassId];
  for (const key of progressionStats) requireProgression(integer(after.actor.stats[key], key === 'maxHp' || key === 'mov' ? 1 : 0, bounds.statCaps[key]), 'Post-promotion stats exceed profile bounds');
  requireProgression(after.actor.stats.hp <= after.actor.stats.maxHp, 'Promotion HP clipping is unsupported');
  after.progress.level = 1; after.progress.experience = 0;
  after.progress.classHistory.push(rule.toClassId);
  PROMOTION_CATEGORY_ORDER.forEach((key, i) => { after.progress.weaponExperience[key] = core.weaponExperience[i]; });
  after.item.uses = 0;
  after.actor.inventory = actor.inventory.filter(id => id !== item.id);
  after.actor.equippedItemId = after.actor.inventory.find(id => canEquip(input, catalog, id, after.progress));
  after.actor.hasActed = true;
  return {ruleId: input.request.ruleId, operationSequence: input.operationSequence,
    before: structuredClone({actor, progress, item}), after, finalization: 'ordinary-end-turn'};
}
