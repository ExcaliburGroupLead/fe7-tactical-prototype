import { createProgressionSession, serializeProgressionSession, parseProgressionSession } from "../../../src/rules/progression/session";
import { validateBattleSnapshot } from "../../../src/rules/battleSnapshot";
import { expect, test } from 'vitest';
import { createReferenceScenario } from '../../../src/content/referenceScenario';
import { normalizeEquipment, canUseItem } from '../../../src/rules/stats';
import { performAction } from '../../../src/rules/actions';
import { progressionStats } from '../../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, serializeRuntimeProgressionBattle, parseRuntimeProgressionBattle, type RegisteredProgressionCatalog } from '../../../src/rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../../src/rules/progression/types';

function fixture() {
  const template = createReferenceScenario();
  for (const unit of Object.values(template.units)) normalizeEquipment(template, unit.id);
  template.classes.lord.weaponRanks = {sword: 'E'};
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: 'rank-review', version: 1, contentId: 'rank-review', contentVersion: 1,
    policies: Object.fromEntries(['experience','weaponExperience','growth','promotion','random'].map(k => [k,{id:k,version:1}])) as ProgressionProfileV1['policies'],
    classes: {lord: {maxLevel:20,maxExperience:255,
      statCaps: Object.fromEntries(progressionStats.map(k=>[k,k==='maxHp'?60:k==='lck'?30:40])) as ProgressionProfileV1['classes'][string]['statCaps'],
      weaponExperienceCaps:{sword:251}}},
    growthProfileIds:['neutral'],promotionPaths:[],units:{lord:{initialClassId:'lord',growthProfileId:'neutral'}}
  };
  const units: Record<string,UnitProgressV1> = {lord:{level:1,experience:0,weaponExperience:{sword:31},growthProfileId:'neutral',classHistory:['lord']}};
  const catalog: RegisteredProgressionCatalog={profile,template,categories:['sword','lance','axe','bow','staff','anima','light','dark'],randomPolicy:'prototype-mulberry32-u16-v1',levelPolicy:'fe7-ordinary-v1',growth:{},deriveAwards:()=>[]};
  return {catalog,units,context:{catalogs:[catalog]}};
}

test('numeric rank equipment remains saveable when it exceeds the fixed class rank',()=>{
  const {catalog,units,context}=fixture();
  const itemId=catalog.template.units.lord.inventory[0];
  const definition=catalog.template.itemDefinitions[catalog.template.itemInstances[itemId].definitionId];
  if (definition.itemType!=='weapon') throw new Error('Expected weapon');
  definition.rank='D';
  delete catalog.template.units.lord.equippedItemId;
  const state=createRuntimeProgressionBattle(catalog,units);
  expect(canUseItem(state,'lord',itemId)).toBe(true);
  performAction(state,{type:'equip',unitId:'lord',itemInstanceId:itemId},context);
  expect(state.units.lord.equippedItemId).toBe(itemId);
  expect(()=>serializeRuntimeProgressionBattle(state,context)).not.toThrow();
  expect(parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state,context),context)).toEqual(state);
});

test('numeric rank validation rejects equipment that only fixed class rank permits',()=>{
  const {catalog,units}=fixture();units.lord.weaponExperience.sword=0;
  expect(()=>createRuntimeProgressionBattle(catalog,units)).toThrow();
});

test('a legal rank-grown equip does not block the next canonical action prevalidation',()=>{
  const {catalog,units,context}=fixture();
  const itemId=catalog.template.units.lord.inventory[0];
  const definition=catalog.template.itemDefinitions[catalog.template.itemInstances[itemId].definitionId];
  if (definition.itemType!=='weapon') throw new Error('Expected weapon');
  definition.rank='D'; delete catalog.template.units.lord.equippedItemId;
  const state=createRuntimeProgressionBattle(catalog,units);
  performAction(state,{type:'equip',unitId:'lord',itemInstanceId:itemId},context);
  expect(canUseItem(state,'lord',itemId)).toBe(true);
  expect(()=>performAction(state,{type:'wait',unitId:'lord'},context)).not.toThrow();
});

test('runtime restore checks numeric rank in both directions',()=>{
  const {catalog,units,context}=fixture();
  const state=createRuntimeProgressionBattle(catalog,units);
  const valid=serializeRuntimeProgressionBattle(state,context);
  const forged=JSON.parse(valid);
  forged.battle.progression.units.lord.weaponExperience.sword=0;
  expect(()=>parseRuntimeProgressionBattle(JSON.stringify(forged),context)).toThrow();
});


test('numeric raw-envelope API is symmetric and fixed snapshot ranks remain strict', () => {
  const {catalog, units, context} = fixture();
  const itemId = catalog.template.units.lord.inventory[0];
  const definition = catalog.template.itemDefinitions[catalog.template.itemInstances[itemId].definitionId];
  if (definition.itemType !== 'weapon') throw Error('Expected weapon');
  definition.rank = 'D'; delete catalog.template.units.lord.equippedItemId;
  let state = createRuntimeProgressionBattle(catalog, units);
  performAction(state, {type: 'equip', unitId: 'lord', itemInstanceId: itemId}, context);
  for (let i = 0; i < 3; i++) state = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state, context), context);
  const plain = structuredClone(state); delete plain.progression;
  expect(() => validateBattleSnapshot(plain, catalog.template)).toThrow('equipped');
  const session = createProgressionSession(plain, units, catalog.profile, catalog.template, 'numeric-wexp');
  const text = serializeProgressionSession(session, catalog.profile, catalog.template, 'numeric-wexp');
  expect(parseProgressionSession(text, catalog.profile, catalog.template, 'numeric-wexp')).toEqual(session);
  const invalid = JSON.parse(text); invalid.units.lord.weaponExperience.sword = 0;
  expect(() => parseProgressionSession(JSON.stringify(invalid), catalog.profile, catalog.template, 'numeric-wexp')).toThrow('equipped');
});

test('same-class units retain distinct numeric ranks across repeated runtime restores', () => {
  const {catalog, units, context} = fixture();
  catalog.template.units.knight.classId = 'lord';
  catalog.profile.units.knight = {initialClassId: 'lord', growthProfileId: 'neutral'};
  units.knight = {...structuredClone(units.lord), weaponExperience: {sword: 0}};
  delete catalog.template.units.knight.equippedItemId;
  const lordSword = 'lord-iron-sword';
  const knightSword = 'knight-iron-sword';
  expect(catalog.template.units.lord.inventory).toContain(lordSword);
  expect(catalog.template.units.knight.inventory).toContain(knightSword);
  const swordDefinitionId = catalog.template.itemInstances[lordSword].definitionId;
  expect(catalog.template.itemInstances[knightSword].definitionId).toBe(swordDefinitionId);
  expect(catalog.template.itemDefinitions[swordDefinitionId]).toMatchObject({itemType: 'weapon', weaponType: 'sword', rank: 'E'});
  let state = createRuntimeProgressionBattle(catalog, units);
  performAction(state, {type: 'equip', unitId: 'lord', itemInstanceId: lordSword}, context);
  for (let i = 0; i < 3; i++) {
    state = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state, context), context);
    expect(canUseItem(state, 'lord', lordSword)).toBe(true);
    expect(canUseItem(state, 'knight', knightSword)).toBe(false);
    expect(state.classes.lord.weaponRanks).toEqual({sword: 'E'});
  }
  const before = JSON.stringify(state);
  expect(() => performAction(state, {type: 'equip', unitId: 'knight', itemInstanceId: knightSword}, context)).toThrow();
  expect(JSON.stringify(state)).toBe(before);
  const forged = JSON.parse(serializeRuntimeProgressionBattle(state, context));
  forged.battle.units.knight.equippedItemId = knightSword;
  expect(() => parseRuntimeProgressionBattle(JSON.stringify(forged), context)).toThrow('equipped');
});

test('historical raw envelope defaults retain fixed-class equipment semantics', () => {
  const {catalog, units} = fixture(); units.lord.weaponExperience.sword = 0;
  const session = createProgressionSession(catalog.template, units, catalog.profile, catalog.template);
  const text = serializeProgressionSession(session, catalog.profile, catalog.template);
  expect(serializeProgressionSession(parseProgressionSession(text, catalog.profile, catalog.template), catalog.profile, catalog.template)).toBe(text);
  expect(() => parseProgressionSession(text, catalog.profile, catalog.template, 'numeric-wexp')).toThrow('equipped');
});
