import { describe, expect, test } from "vitest";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { makeFixedRandom, twoRnSuccessRate } from "../../src/rules/random";
import type { GameState, WeaponDefinition } from "../../src/rules/types";

function fixture() {
  const state = createPlayableScenario();
  const attacker = state.units.knight, defender = state.units.bandit;
  attacker.position = {x:3,y:3};
  defender.position = {x:4,y:3};
  const sword = state.itemDefinitions.ironSword as WeaponDefinition;
  Object.assign(sword, {might:6,hit:75,crit:5,weight:6});
  state.classes[defender.classId].weaponRanks = {sword:"E"};
  state.itemInstances[defender.equippedItemId!].definitionId = "ironSword";
  Object.assign(attacker.stats,{hp:30,maxHp:30,str:10,mag:4,skl:8,spd:10,lck:4,def:4,res:3,con:6});
  Object.assign(defender.stats,{hp:30,maxHp:30,str:6,mag:0,skl:6,spd:7,lck:6,def:5,res:3,con:8});
  state.map.tiles[3][4].terrainId="plains";
  return state;
}
const attack = (s:GameState) => forecastCombat(s,"knight","bandit").attacker;
const first = (s:GameState, rolls:number[]) => resolveCombat(structuredClone(s),"knight","bandit",makeFixedRandom(rolls)).rounds[0];

describe("stats in the authoritative combat forecast", () => {
  test("physical damage responds to Strength, Defense and target cover, not Magic or Resistance",()=>{
    const state=fixture(), before=structuredClone(state);
    expect(attack(state)).toMatchObject({damage:11,hit:73,crit:3,attackSpeed:10,followUp:false,attackCount:1});
    expect(state).toEqual(before);
    for (const [change,damage,hit] of [
      [(s:GameState)=> {s.units.knight.stats.str+=3;},14,73],
      [(s:GameState)=> {s.units.bandit.stats.def+=2;},9,73],
      [(s:GameState)=> {s.units.knight.stats.mag+=6;s.units.bandit.stats.res+=6;},11,73],
      [(s:GameState)=> {s.map.tiles[3][4].terrainId="forest";},10,53],
    ] as const) {
      const variant=structuredClone(state);
      change(variant);
      expect(attack(variant)).toMatchObject({damage,hit,crit:3});
      expect(first(variant,[0,0,99])).toMatchObject({hit:true,critical:false,damage});
    }
  });

  test("magical damage uses Magic and Resistance, not Strength and physical Defense",()=>{
    const state=fixture();
    const weapon = state.itemDefinitions.ironSword as WeaponDefinition;
    Object.assign(weapon,{damageKind:"magical",weaponType:"anima"});
    for(const id of ["knight","bandit"]) state.classes[state.units[id].classId].weaponRanks={anima:"E"};
    expect(attack(state).damage).toBe(7);
    state.units.knight.stats.str+=7; state.units.bandit.stats.def+=7;
    expect(attack(state).damage).toBe(7);
    state.units.knight.stats.mag+=4; state.units.bandit.stats.res+=2;
    expect(attack(state).damage).toBe(9);
    expect(first(state,[0,0,99])).toMatchObject({hit:true,critical:false,damage:9});
  });

  test("Skill and Luck affect displayed hit; the same roll misses then lands when Skill changes",()=>{
    const a=fixture(), b=structuredClone(a), c=structuredClone(a);
    b.units.knight.stats.skl+=1;
    c.units.knight.stats.lck+=2; c.units.bandit.stats.lck+=3;
    expect([attack(a).hit,attack(b).hit,attack(c).hit]).toEqual([73,75,71]);
    expect(first(a,[74,74,99])).toMatchObject({hit:false,critical:false,damage:0});
    expect(first(b,[74,74,99])).toMatchObject({hit:true,critical:false,damage:11});
    // This quantifies ordinary two-RN hit. Displayed HIT is not true hit.
    const hits=(chance:number)=>{
      let n=0;
      for(let i=0;i<100;i++) for(let j=0;j<100;j++) if(twoRnSuccessRate(chance,makeFixedRandom([i,j]))) n++;
      return n;
    };
    expect([hits(attack(a).hit),hits(attack(b).hit)]).toEqual([8569,8775]);
  });

  test("Skill, defender Luck and class crit bonus affect criticals after a successful hit",()=>{
    const a=fixture(), b=structuredClone(a), c=structuredClone(a);
    b.units.knight.stats.skl+=2; b.units.bandit.stats.lck-=1;
    c.classes[c.units.knight.classId].classCritBonus=4;
    expect([attack(a).crit,attack(b).crit,attack(c).crit]).toEqual([3,5,7]);
    expect(first(a,[0,0,3])).toMatchObject({hit:true,critical:false,damage:11});
    expect(first(b,[0,0,3])).toMatchObject({hit:true,critical:true,damage:33});
    expect(first(c,[99,99,0])).toMatchObject({hit:false,critical:false,damage:0});
  });

  test("Speed and Constitution vs weight move follow-up eligibility across the four-point boundary",()=>{
    const a=fixture(), b=structuredClone(a), c=structuredClone(a);
    b.units.knight.stats.spd=11;
    c.units.knight.stats.spd=11; c.units.knight.stats.con=5;
    expect(attack(a)).toMatchObject({attackSpeed:10,followUp:false,attackCount:1});
    expect(attack(b)).toMatchObject({attackSpeed:11,followUp:true,attackCount:2});
    expect(attack(c)).toMatchObject({attackSpeed:10,followUp:false,attackCount:1});
    const enemyBefore=forecastCombat(a,"knight","bandit").defender.hit;
    expect(forecastCombat(b,"knight","bandit").defender.hit).toBe(enemyBefore-2);
    const ids=(s:GameState)=>resolveCombat(structuredClone(s),"knight","bandit",makeFixedRandom([0,0,99])).rounds.map(x=>x.actorId);
    expect(ids(a)).toEqual(["knight","bandit"]);
    expect(ids(b)).toEqual(["knight","bandit","knight"]);
    expect(ids(c)).toEqual(ids(a));
  });
});
