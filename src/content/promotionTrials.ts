import type { GameState } from '../rules/types';
import { createRuntimeProgressionBattle, type RegisteredProgressionCatalog } from '../rules/progression/runtime';
import type { Fe7OrdinaryRewardMetadata } from '../rules/progression/rewardAdapter';
import { createPromotionTrialInputs, type PromotionTrialCaseId } from './promotionTrialInputs';
import {createFe7OrdinaryRewardAdapter} from '../rules/progression/rewardAdapter';
export type {PromotionTrialCaseId} from './promotionTrialInputs';

/** Explicit authored complete world. No fixture states come from a browser or ROM. */
export function createPromotionTrialsCatalog(caseId: PromotionTrialCaseId): RegisteredProgressionCatalog {
  const material = createPromotionTrialInputs(caseId), {input} = material;
  const template: GameState = {turn: 1, phase: 'player',
    map: {width: 5, height: 5, tiles: Array.from({length: 5}, () => Array.from({length: 5}, () => ({terrainId: 'plain'})))},
    terrain: {plain: {id: 'plain', name: 'Plain', avoid: 0, defense: 0, resistance: 0, healPercent: 0, costs: {cavalry: 1, foot: 1}}},
    classes: material.catalog.classes, itemDefinitions: material.catalog.itemDefinitions,
    itemInstances: {...input.itemInstances, enemySword: {id: 'enemySword', definitionId: 'practice-sword', uses: 46}},
    units: {candidate: input.actor,
      ally: {...structuredClone(input.actor), id: 'ally', name: 'Ally', position: {x: 2, y: 1}, inventory: [], equippedItemId: undefined},
      opponent: {...structuredClone(input.actor), id: 'opponent', name: 'Training Opponent', faction: 'enemy', position: {x: 4, y: 4}, inventory: ['enemySword'], equippedItemId: 'enemySword', ai: {profile: 'stationary'}}},
    objective: {type: 'defeat-boss', bossId: 'opponent'}, requiredUnitIds: ['candidate'], seizeUnitId: 'candidate', rngState: 12345,
    reference: {game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal'},
    log: ['Authored promotion trial. Prototype RNG, not ROM-identical.']};
  const profile = material.catalog.profile;
  profile.units.ally = {...profile.units.candidate}; profile.units.opponent = {...profile.units.candidate};
  const promotion = material.catalog.promotion;
  const promotionRewards: Fe7OrdinaryRewardMetadata = {mode: 'fe7-us-eliwood-normal', playRewardsSuppressed: false, battleRewardsSuppressed: false, specialBattle: false,
    categories: [...material.catalog.categories],
    classes: Object.fromEntries(Object.entries(promotion.classes).map(([id, c]) => [id, {promoted: c.promoted, ...c.reward, classBase: [...c.classBase]}])),
    units: Object.fromEntries(Object.keys(template.units).map(id => [id, {level: 10, assassin: false, thief: false, boss: false, finalBoss: false}])),
    items: {'practice-sword': {category: 'sword', weaponExperience: 1, costPerUse: 10, weaponOrStaff: true, excludedWeapon: false},
      'practice-axe': {category: 'axe', weaponExperience: 1, costPerUse: 10, weaponOrStaff: true, excludedWeapon: false}}};
  const catalog: RegisteredProgressionCatalog = {profile, template, categories: [...material.catalog.categories],
    randomPolicy: 'prototype-mulberry32-u16-v1', levelPolicy: 'fe7-ordinary-v1', promotion, promotionRewards,
    growth: {'trial-growth': structuredClone(promotion.growthByClass['trial-rider']['trial-growth'])},
    deriveAwards: createFe7OrdinaryRewardAdapter(promotionRewards, template)};
  return catalog;
}
export function createPromotionTrialsContext(caseId: PromotionTrialCaseId, catalog = createPromotionTrialsCatalog(caseId)) {
  if (catalog.profile.id !== 'promotion-trials' || catalog.profile.contentId !== `promotion-trials-${caseId}`)
    throw new Error('Promotion catalog/case mismatch');
  return {catalogs: [catalog]};
}
export function createPromotionTrialsState(caseId: PromotionTrialCaseId, catalog = createPromotionTrialsCatalog(caseId)): GameState {
  createPromotionTrialsContext(caseId, catalog);
  const {input} = createPromotionTrialInputs(caseId);
  const units = Object.fromEntries(Object.keys(catalog.template.units).map(id => [id, structuredClone(input.progress)]));
  return createRuntimeProgressionBattle(catalog, units);
}
