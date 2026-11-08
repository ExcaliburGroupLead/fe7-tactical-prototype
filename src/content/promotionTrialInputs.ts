import type { PromotionPlanningInput } from '../rules/progression/promotionPlanner';
import { PROMOTION_CATEGORY_ORDER, PROMOTION_EVIDENCE, PROMOTION_POLICY_ID, type PromotionPlanningCatalog, type PromotionClassMetadata } from '../rules/progression/promotionPolicy';

/** Authored neutral inputs. Only the core/rank vector and positive membership
 * match the accepted sample; CON/MOV bases, class powers and rates are authored. */
export type PromotionTrialCaseId = 'wounded' | 'full';
export function createPromotionTrialInputs(caseId: PromotionTrialCaseId): {input: PromotionPlanningInput; catalog: PromotionPlanningCatalog} {
  if (caseId !== 'wounded' && caseId !== 'full') throw new Error('Unknown promotion trial case');
  const full = caseId === 'full';
  const oldCaps = [60, 20, 20, 20, 20, 20], targetCaps = [60, 25, 26, 24, 25, 25];
  const from: PromotionClassMetadata = {sourceClassId: 40, linkedClassId: 'trial-veteran', promoted: false, baseCon: 7, baseMov: 7,
    classBase: [1,1,0,0,0,0,0,0], bonuses: [0,0,0,0,0,0], caps: oldCaps, reward: {classPower: 3, linkedClassPower: null}};
  const to: PromotionClassMetadata = {sourceClassId: 42, linkedClassId: null, promoted: true, baseCon: 9, baseMov: 8,
    classBase: [31,31,1,0,0,0,0,0], bonuses: [2,1,1,1,2,1], caps: targetCaps, reward: {classPower: 3, linkedClassPower: 3}};
  const catalog: PromotionPlanningCatalog = {
    categories: [...PROMOTION_CATEGORY_ORDER],
    profile: {schemaVersion: 1, id: 'promotion-trials', version: 1, contentId: full ? 'promotion-trials-full' : 'promotion-trials-wounded', contentVersion: 1,
      policies: {experience: {id: 'fe7-us-eliwood-normal-ordinary', version: 1}, weaponExperience: {id: 'fe7-ordinary-wexp', version: 1},
        growth: {id: 'authored-promotion-trial-growth', version: 1}, promotion: {id: PROMOTION_POLICY_ID, version: 1}, random: {id: 'prototype-mulberry32-u16-v1', version: 1}},
      classes: {}, growthProfileIds: ['trial-growth'], promotionPaths: [{fromClassId: 'trial-rider', toClassId: 'trial-veteran'}],
      units: {candidate: {initialClassId: 'trial-rider', growthProfileId: 'trial-growth'}}},
    classes: Object.fromEntries(['trial-rider', 'trial-veteran'].map((id, i) => [id, {id, name: i ? 'Veteran Rider' : 'Rider', movementType: 'cavalry', tags: ['mounted'], mounted: true, canto: true, gender: 'male'}])),
    itemDefinitions: {
      'trial-seal': {id: 'trial-seal', name: 'Promotion Seal', itemType: 'item', effect: 'promote', maxUses: 1},
      'practice-sword': {id: 'practice-sword', name: 'Practice Sword', itemType: 'weapon', weaponType: 'sword', damageKind: 'physical', rank: 'D', range: [1], might: 5, hit: 100, crit: 0, weight: 5, maxUses: 46},
      'practice-axe': {id: 'practice-axe', name: 'Practice Axe', itemType: 'weapon', weaponType: 'axe', damageKind: 'physical', rank: 'E', range: [1], might: 6, hit: 100, crit: 0, weight: 8, maxUses: 20},
    },
    promotion: {id: PROMOTION_POLICY_ID, version: 1, evidence: PROMOTION_EVIDENCE, scenario: 2, equipmentModel: 'no-stat-bonuses-v1', finalization: 'ordinary-end-turn',
      categories: [...PROMOTION_CATEGORY_ORDER], classes: {'trial-rider': from, 'trial-veteran': to},
      rules: {'ordinary-trial': {fromClassId: 'trial-rider', toClassId: 'trial-veteran', itemDefinitionId: 'trial-seal', source: {classId: 40, targetClassId: 42, itemId: 100, scenario: 2, classListed: true}}},
      growthByClass: {}},
  };
  for (const [id, data] of Object.entries(catalog.promotion.classes)) {
    catalog.profile.classes[id] = {maxLevel: 20, maxExperience: 255,
      statCaps: {maxHp: data.caps[0], str: data.caps[1], mag: 0, skl: data.caps[2], spd: data.caps[3], def: data.caps[4], res: data.caps[5], lck: 30, con: 20, mov: 15},
      weaponExperienceCaps: Object.fromEntries(PROMOTION_CATEGORY_ORDER.map(k => [k, data.promoted ? 251 : 181]))};
    catalog.promotion.growthByClass[id] = {'trial-growth': {rates: [70,40,45,40,25,20,35], caps: [data.caps[0],data.caps[1],data.caps[2],data.caps[3],data.caps[4],data.caps[5],30], powerStat: 'str', growthBoost: false}};
  }
  const input: PromotionPlanningInput = {
    request: {type: 'promote', unitId: 'candidate', itemInstanceId: 'seal', ruleId: 'ordinary-trial', expectedClassId: 'trial-rider', expectedOperationSequence: 0},
    actor: {id: 'candidate', name: 'Rider', faction: 'player', classId: 'trial-rider', position: {x: 1, y: 1}, hasActed: false, statuses: [],
      stats: {maxHp: 23, hp: full ? 23 : 18, str: 7, mag: 0, skl: 5, spd: 7, def: 7, res: 0, lck: 3, con: 9, mov: 7},
      inventory: ['seal','sword','axe'], equippedItemId: 'sword'},
    progress: {level: 10, experience: 37, weaponExperience: Object.fromEntries(PROMOTION_CATEGORY_ORDER.map((k, i) => [k, i < 2 ? 31 : 0])), growthProfileId: 'trial-growth', classHistory: ['trial-rider']},
    itemInstances: {seal: {id: 'seal', definitionId: 'trial-seal', uses: 1}, sword: {id: 'sword', definitionId: 'practice-sword', uses: 46}, axe: {id: 'axe', definitionId: 'practice-axe', uses: 20}},
    operationSequence: 0, phase: 'player', activation: undefined, fogOfWar: false, weather: 'clear', battleFinished: false,
  };
  return {input, catalog};
}
