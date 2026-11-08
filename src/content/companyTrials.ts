import { createOriginalScenario } from '../got-pov/originalCampaign';
import { evaluateObjective } from '../rules/objectives';
import { requireProgression } from '../rules/progression/profile';
import { validateRuntimeProgression } from '../rules/progression/runtime';
import type { GameState } from '../rules/types';
import { createFe7OrdinaryRewardAdapter, type Fe7OrdinaryRewardMetadata } from '../rules/progression/rewardAdapter';
import { createRuntimeProgressionBattle, type RegisteredProgressionCatalog, type ProgressionContext } from '../rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1, WeaponExperienceCategory } from '../rules/progression/types';

/** Authored neutral campaign balance, NOT a transcription of FE7 character data.
 * Existing fixed/GoT factories and save identities are not changed. */
const categories: WeaponExperienceCategory[] = ['sword', 'lance', 'axe', 'bow', 'staff', 'anima', 'light', 'dark'];
const classBases: Record<string, number[]> = {
  lord: [1,0,0,0,0,0,0,0], mercenary: [31,0,0,0,0,0,0,0], cavalier: [1,1,0,0,0,0,0,0],
  cleric: [0,0,0,0,1,0,0,0], archer: [0,0,0,1,0,0,0,0], pegasus: [1,1,0,0,0,0,0,0],
  bandit: [0,0,1,0,0,0,0,0], armor: [0,0,1,0,0,0,0,0], boss: [0,0,31,0,0,0,0,0]
};
const growthRates = [70, 40, 45, 40, 25, 20, 35] as const;
export function createCompanyTrialsCatalog(stageIndex = 0): RegisteredProgressionCatalog {
  const template = createOriginalScenario(stageIndex);
  template.log = ['Company Trials: neutral authored progression campaign. Prototype RNG edition; not ROM-identical.'];
  const profile: ProgressionProfileV1 = {schemaVersion: 1, id: 'company-trials', version: 1, contentId: `company-trials-stage-${stageIndex}`, contentVersion: 1,
    policies: {experience: {id: 'fe7-us-eliwood-normal-ordinary', version: 1}, weaponExperience: {id: 'fe7-ordinary-wexp', version: 1},
      growth: {id: 'fe7-source-growth-authored-company-rates', version: 1}, promotion: {id: 'not-enabled', version: 1}, random: {id: 'prototype-mulberry32-u16-v1', version: 1}},
    classes: {}, units: {}, growthProfileIds: ['company-growth'], promotionPaths: []};
  const metadata: Fe7OrdinaryRewardMetadata = {mode: 'fe7-us-eliwood-normal', playRewardsSuppressed: false, battleRewardsSuppressed: false, specialBattle: false,
    categories: [...categories], classes: {}, units: {}, items: {}};
  for (const [id, classBase] of Object.entries(classBases)) {
    profile.classes[id] = {maxLevel: 20, maxExperience: 255,
      statCaps: {maxHp: 60, str: 30, mag: 30, skl: 30, spd: 30, lck: 30, def: 30, res: 30, con: 30, mov: 15},
      weaponExperienceCaps: Object.fromEntries(categories.map(c => [c, 181]))};
    metadata.classes[id] = {promoted: false, classPower: 3, linkedClassPower: null, classBase: [...classBase]};
  }
  for (const unit of Object.values(template.units)) {
    profile.units[unit.id] = {initialClassId: unit.classId, growthProfileId: 'company-growth'};
    metadata.units[unit.id] = {level: 1, assassin: false, thief: false, boss: false, finalBoss: false};
  }
  // Explicit authored scenario boss bonus, not inferred from a class/name.
  metadata.units.boss.boss = true;
  for (const [id, category, wexp, cost] of [
    ['ironSword', 'sword', 1, 10], ['steelSword', 'sword', 1, 20], ['armorslayer', 'sword', 1, 30],
    ['ironAxe', 'axe', 1, 10], ['ironBow', 'bow', 1, 10], ['heal', 'staff', 2, 20]
  ] as const) metadata.items[id] = {category, weaponExperience: wexp, costPerUse: cost, weaponOrStaff: true, excludedWeapon: false};
  return {profile, template, categories: [...categories], randomPolicy: 'prototype-mulberry32-u16-v1', levelPolicy: 'fe7-ordinary-v1',
    growth: {'company-growth': {rates: growthRates, caps: [60,30,30,30,30,30,30], powerStat: 'str', growthBoost: false}},
    deriveAwards: createFe7OrdinaryRewardAdapter(metadata, template)};
}
export function createCompanyTrialsContext(stageIndex = 0, catalog = createCompanyTrialsCatalog(stageIndex)): ProgressionContext { return {catalogs: [catalog]}; }
export function createCompanyTrialsState(stageIndex = 0, catalog = createCompanyTrialsCatalog(stageIndex)) {
  const units: Record<string, UnitProgressV1> = {};
  for (const unit of Object.values(catalog.template.units)) units[unit.id] = {level: 1, experience: 0,
    weaponExperience: Object.fromEntries(categories.map((category, i) => [category, classBases[unit.classId][i]])),
    growthProfileId: 'company-growth', classHistory: [unit.classId]};
  return createRuntimeProgressionBattle(catalog, units);
}

/** Explicit neutral training regroup. No legacy/fixed migration or promotion.
 * Player advancement/items persist; HP/death/status/carry reset as training rules. */
export function advanceCompanyTrialsState(current: GameState, nextStageIndex: number): GameState {
  requireProgression(Number.isInteger(nextStageIndex) && nextStageIndex >= 1 && nextStageIndex <= 2, 'Unknown next Company Trial');
  validateRuntimeProgression(current, createCompanyTrialsContext(nextStageIndex - 1));
  requireProgression(current.progression && Object.keys(evaluateObjective(current)).includes('victory'), 'Win the current Company Trial before advancing');
  const next = createCompanyTrialsState(nextStageIndex);
  const playerItemIds = new Set(Object.values(createOriginalScenario(nextStageIndex - 1).units)
    .filter(u => u.faction === 'player').flatMap(u => u.inventory));
  for (const unit of Object.values(next.units).filter(u => u.faction === 'player')) {
    const previous = current.units[unit.id];
    unit.classId = previous.classId; unit.stats = structuredClone(previous.stats); unit.stats.hp = unit.stats.maxHp;
    unit.inventory = [...previous.inventory]; unit.equippedItemId = previous.equippedItemId;
    next.progression!.units[unit.id] = structuredClone(current.progression.units[unit.id]);
  }
  for (const id of playerItemIds) next.itemInstances[id] = structuredClone(current.itemInstances[id]);
  next.rngState = current.rngState;
  next.progression!.operationSequence = current.progression.operationSequence;
  validateRuntimeProgression(next, createCompanyTrialsContext(nextStageIndex));
  return next;
}
