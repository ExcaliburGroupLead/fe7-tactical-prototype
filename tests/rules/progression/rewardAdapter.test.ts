import {createFe7OrdinaryRewardAdapter, type Fe7OrdinaryRewardMetadata} from "../../../src/rules/progression/rewardAdapter";
import {describe, expect, test} from 'vitest';
import {createCompanyTrialsCatalog, createCompanyTrialsContext, createCompanyTrialsState, advanceCompanyTrialsState} from '../../../src/content/companyTrials';
import {performActionDetailed} from '../../../src/rules/actions';
import {parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle} from '../../../src/rules/progression/runtime';

function combat() {
  const catalog = createCompanyTrialsCatalog(), state = createCompanyTrialsState(0, catalog), context = createCompanyTrialsContext(0, catalog);
  state.units.lord.position = {x:0,y:4}; state.units.bandit.position = {x:1,y:4};
  return {catalog,state,context};
}
const attack = () => ({type:'attack' as const, attackerId:'lord',defenderId:'bandit',randomNumbers:[0,0,99]});
describe('shared ordinary action reward adapter', () => {
  test('real resolver counters drive ordinary combat and lethal extra count', () => {
    const {state,context} = combat(); state.units.bandit.stats.hp = 1;
    const result = performActionDetailed(state, attack(), context);
    const strikes = result.facts.effects.filter(e => e.kind === 'combat-strike');
    expect(strikes[0].strike.weaponExperienceCount).toBe(2);
    expect(result.facts.weaponAvailability?.find(f=>f.unitId==='bandit')?.available).toBe(true);
    expect(strikes.some(e=>e.strike.actorId==='bandit')).toBe(false);
    expect(strikes[0].strike.positiveDamageRecorded).toBe(true);
    expect(state.progression!.units.lord.weaponExperience.sword).toBe(3);
    expect(state.progression!.units.lord.experience).toBeGreaterThan(1);
  });
  test('physical miss counts attempt without durability or positive damage', () => {
    const {state,context} = combat();
    const result = performActionDetailed(state, {...attack(),randomNumbers:[99]}, context);
    const first = result.facts.effects.find(e => e.kind === 'combat-strike')!;
    expect(first.kind).toBe('combat-strike'); if(first.kind !== 'combat-strike') return;
    expect(first.strike).toMatchObject({hit:false,positiveDamageRecorded:false,weaponExperienceCount:1});
    expect(first.strike.usesAfter).toBe(first.strike.usesBefore);
    expect(state.progression!.units.lord.experience).toBe(1);
    expect(state.progression!.units.lord.weaponExperience.sword).toBeGreaterThan(1);
  });
  test.each([30,1])('staff uses pre-use cost and original post-use durability (%s uses)', uses => {
    const state = createCompanyTrialsState(), context = createCompanyTrialsContext();
    state.units.knight.position = {x:0,y:6};
    const staff = state.units.cleric.inventory[0]; state.itemInstances[staff].uses = uses;
    // Give a legal backup sword to prove reward never uses normalized equipment.
    const sword = state.units.lord.inventory[0]; state.units.lord.inventory.shift(); delete state.units.lord.equippedItemId;
    state.units.cleric.inventory.push(sword); state.progression!.units.cleric.weaponExperience.sword = 1;
    const result = performActionDetailed(state, {type:'staff',unitId:'cleric',targetId:'knight',itemInstanceId:staff}, context);
    expect(state.progression!.units.cleric.experience).toBe(11);
    expect(state.progression!.units.cleric.weaponExperience.staff).toBe(uses === 1 ? 1 : 3);
    expect(state.progression!.units.cleric.weaponExperience.sword).toBe(1);
    expect(result.progressionEvents[0].experienceAward).toBe(11);
    expect(result.facts.weaponAvailability).toEqual([{unitId:'cleric',available:true,itemInstanceId:staff,itemDefinitionId:'heal'}]);
  });
  test('staff at disabled EXP still earns independent WEXP', () => {
    const state=createCompanyTrialsState(), context=createCompanyTrialsContext(); state.units.knight.position={x:0,y:6};
    state.progression!.units.cleric.experience=255;
    performActionDetailed(state,{type:'staff',unitId:'cleric',targetId:'knight',itemInstanceId:state.units.cleric.inventory[0]},context);
    expect(state.progression!.units.cleric.experience).toBe(255);expect(state.progression!.units.cleric.weaponExperience.staff).toBe(3);
  });
  test('all three authored trials retain advancement, durability and stream at regroup', () => {
    let state=createCompanyTrialsState();
    state.progression!.units.knight.level=2;state.progression!.units.knight.experience=17;state.progression!.units.knight.weaponExperience.sword=40;
    state.units.knight.stats.str++;const item=state.units.knight.inventory[0];state.itemInstances[item].uses=8;state.rngState=123;state.progression!.operationSequence=4;
    for(let next=1;next<=2;next++) {
      state.units.boss.stats.hp=0;state.units.boss.defeated=true;
      state=advanceCompanyTrialsState(state,next);
      expect(state.progression!.units.knight).toMatchObject({level:2,experience:17,weaponExperience:{sword:40}});
      expect(state.itemInstances[item].uses).toBe(8);expect(state.rngState).toBe(123);expect(state.progression!.operationSequence).toBe(4);
      expect(state.units.knight.stats.hp).toBe(state.units.knight.stats.maxHp);
      state=parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state,createCompanyTrialsContext(next)),createCompanyTrialsContext(next));
    }
    expect(()=>advanceCompanyTrialsState(state,3)).toThrow();
  });
  test('depleted weapon earns no WEXP and a dead actor earns no combat rewards', () => {
    const first=combat(), item=first.state.units.lord.equippedItemId!;
    first.state.itemInstances[item].uses=1;
    const depleted=performActionDetailed(first.state,attack(),first.context);
    expect(depleted.facts.weaponAvailability?.find(f=>f.unitId==='lord')?.available).toBe(true);
    expect(first.state.progression!.units.lord.weaponExperience.sword).toBe(1);
    const second=combat();second.state.units.lord.stats.hp=1;
    const result=performActionDetailed(second.state,attack(),second.context);
    expect(second.state.units.lord.stats.hp).toBe(0);
    expect(second.state.progression!.units.lord.experience).toBe(0);
    expect(second.state.progression!.units.lord.weaponExperience.sword).toBe(1);
    const terminal=result.facts.effects.filter(e=>e.kind==='combat-strike').at(-1)!;
    expect(terminal.strike.actorId).toBe('bandit');expect(terminal.strike.weaponExperienceCount).toBe(2);
  });
  test('staff level-up commits growth without healing the actor or replaying target healing', () => {
    const state=createCompanyTrialsState(),context=createCompanyTrialsContext();state.units.knight.position={x:0,y:6};
    state.progression!.units.cleric.experience=99;state.units.cleric.stats.hp=10;
    const result=performActionDetailed(state,{type:'staff',unitId:'cleric',targetId:'knight',itemInstanceId:state.units.cleric.inventory[0]},context);
    expect(state.progression!.units.cleric).toMatchObject({level:2,experience:10});
    expect(state.units.cleric.stats.hp).toBe(10);expect(result.progressionEvents[0].growth!.drawCount).toBeGreaterThanOrEqual(7);
    expect(result.facts.effects).toHaveLength(1);expect(result.facts.rngAfter).toBe(state.rngState);
  });
  test('checked metadata rejects missing flags/special contexts and category mismatches atomically', () => {
    const {state,context,catalog}=combat();
    const meta:Fe7OrdinaryRewardMetadata={mode:'fe7-us-eliwood-normal',playRewardsSuppressed:false,battleRewardsSuppressed:false,specialBattle:false,
      categories:['sword','lance','axe','bow','staff','anima','light','dark'],
      classes:{lord:{promoted:false,classPower:3,linkedClassPower:null,classBase:[1,0,0,0,0,0,0,0]},bandit:{promoted:false,classPower:3,linkedClassPower:null,classBase:[0,0,1,0,0,0,0,0]}},
      units:{lord:{level:1,assassin:false,thief:false,boss:false,finalBoss:false},bandit:{level:1,assassin:false,thief:false,boss:false,finalBoss:false}},
      items:{ironSword:{category:'sword',weaponExperience:1,costPerUse:10,weaponOrStaff:true,excludedWeapon:false},ironAxe:{category:'axe',weaponExperience:1,costPerUse:10,weaponOrStaff:true,excludedWeapon:false}}};
    const missing=structuredClone(meta);delete (missing.units.lord as Partial<typeof missing.units.lord>).boss;
    expect(()=>createFe7OrdinaryRewardAdapter(missing,catalog.template)).toThrow();
    expect(()=>createFe7OrdinaryRewardAdapter({...meta,battleRewardsSuppressed:true},catalog.template)).toThrow('override');
    const mismatch=structuredClone(meta);mismatch.categories.reverse();catalog.deriveAwards=createFe7OrdinaryRewardAdapter(mismatch,catalog.template);
    const before=JSON.stringify(state);
    expect(()=>performActionDetailed(state,attack(),context)).toThrow('ordering');expect(JSON.stringify(state)).toBe(before);
    delete meta.items.ironSword;catalog.deriveAwards=createFe7OrdinaryRewardAdapter(meta,catalog.template);
    expect(()=>performActionDetailed(state,attack(),context)).toThrow('used-item');expect(JSON.stringify(state)).toBe(before);
  });

  test('unarmed and out-of-range defenders have explicit unavailable facts, independent of zero strikes', () => {
    const unarmed=combat();delete unarmed.state.units.bandit.equippedItemId;
    const result=performActionDetailed(unarmed.state,attack(),unarmed.context);
    expect(result.facts.weaponAvailability?.find(f=>f.unitId==='bandit')?.available).toBe(false);
    const ranged=combat();ranged.state.phase='enemy';ranged.state.units.lord.position={x:0,y:5};ranged.state.units.archer.position={x:0,y:4};
    const counter=performActionDetailed(ranged.state,{type:'attack',attackerId:'bandit',defenderId:'archer',randomNumbers:[99]},ranged.context);
    expect(counter.facts.weaponAvailability?.find(f=>f.unitId==='archer')?.available).toBe(false);
    expect(ranged.state.progression!.units.archer.weaponExperience.bow).toBe(1);
  });
  test('unsupported sleep availability rejects the opt-in transaction without changing fixed combat', () => {
    const {state,context}=combat();state.units.bandit.statuses=[{type:'sleep',turns:2}];
    const before=JSON.stringify(state);
    expect(()=>performActionDetailed(state,attack(),context)).toThrow('status effects');
    expect(JSON.stringify(state)).toBe(before);
  });

});
