import { describe, expect, it } from "vitest";
import { createWolfswoodRescue, WolfswoodRescue } from "../../src/got-story/wolfswood/scenario";
import { applyWolfswoodInput, openWolfswoodRescue, replayWolfswoodRescue, WOLFSWOOD_RESCUE_SAVE_KEY, WOLFSWOOD_REVIEW_SAVE_KEY, type WolfswoodInput } from "../../src/got-story/wolfswood/tape";
import { actionError } from "../../src/rules/actions";
import { evaluateObjective } from "../../src/rules/objectives";
import { isAlive } from "../../src/rules/stats";
const clearPressure:WolfswoodInput[]=[
  {tile:[1,2]},{tile:[3,2]},{command:"attack"},{tile:[4,2]},{command:"confirm"},
  {tile:[1,3]},{tile:[3,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},
  {tile:[0,3]},{tile:[4,3]},{command:"attack"},{tile:[4,2]},{command:"confirm"},{command:"end"}
];
function fixture(key?:string){
 const values=new Map([["got-story:high-road-escape:v1","untouched"],["got-story:post-high-road:v1","untouched"]]);
 let writes=0;
 const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{writes++;values.set(k,v)},removeItem:(k:string)=>{values.delete(k)}};
 const session=openWolfswoodRescue(storage,key);
 const input=(...steps:WolfswoodInput[])=>{for(const step of steps)session.input(step);};
 return {session,values,storage,input,writes:()=>writes};
}
describe("Wolfswood rescue level",()=>{
 it.each(["robb","theon"] as const)("requires explicit %s Secure Bran after clearing immediate pressure, with distant foe still alive",id=>{
   const f=fixture(),s=f.session.scenario,b=s.battle;
   f.input(...clearPressure);
   expect(s.dangerIds()).toEqual([]);expect(s.outcome()).toBe("in-progress");
   const p=b.state.units[id].position;
   f.input({tile:[p.x,p.y]},{tile:[4,2]});
   expect(s.canSecure()).toBe(true);expect(s.outcome()).toBe("in-progress");
   f.input({command:"back"});expect(s.outcome()).toBe("in-progress");
   f.input({tile:[4,2]},{command:"secure"});
   expect(s.outcome()).toBe("rescued");expect(s.securedBy()).toBe(id);
   expect(isAlive(b.state.units["wildling-far"])).toBe(true);
   expect(isAlive(b.state.units.osha)).toBe(true);
   expect(b.state.units.osha.faction).toBe("neutral");
   expect(b.state.log.filter(line=>line.includes("secured Bran"))).toHaveLength(1);
   const saved=f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY),writes=f.writes();
   expect(()=>f.input({command:"secure"})).toThrow();
   expect(f.writes()).toBe(writes);
   const replay=replayWolfswoodRescue(saved);
   expect(replay.scenario.outcome()).toBe("rescued");expect(replay.scenario.securedBy()).toBe(id);
   expect(replay.scenario.battle.state).toEqual(b.state);
   expect(f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toBe(saved);
 });
 it("does not permit Secure Bran during hostile pressure or from an unapproved wolf proxy",()=>{
   const s=new WolfswoodRescue(),b=s.battle;
   applyWolfswoodInput(s,{tile:[1,3]});applyWolfswoodInput(s,{tile:[5,3]});
   expect(s.dangerIds()).toEqual(["wildling-near"]);expect(s.canSecure()).toBe(false);
   expect(()=>s.secure()).toThrow(/clear/);
   const f=fixture();f.input(...clearPressure);
   f.input({tile:[4,3]},{tile:[4,2]});expect(f.session.scenario.canSecure()).toBe(false);
   expect(()=>f.session.scenario.secure()).toThrow();
   expect(b.state.units.bran.stats.hp).toBe(16);
 });
 it("Osha remains an untargetable protected neutral; Bran is unarmed NPC, not player-controlled",()=>{
   const s=new WolfswoodRescue(),b=s.battle;
   expect(b.state.units.osha).toMatchObject({faction:"neutral",inventory:[]});
   expect(b.state.units.bran).toMatchObject({faction:"npc",inventory:[]});
   expect(b.state.requiredUnitIds).toEqual(["bran","osha"]);
   b.state.units.theon.position={x:4,y:1};
   applyWolfswoodInput(s,{tile:[4,1]});applyWolfswoodInput(s,{tile:[4,1]});applyWolfswoodInput(s,{command:"attack"});
   expect(b.targets()).not.toContain("osha");expect(b.targets()).not.toContain("bran");
   expect(actionError(b.previewState(),{type:"attack",attackerId:"theon",defenderId:"osha"})).toBeTruthy();
   expect(()=>applyWolfswoodInput(s,{tile:[6,1]})).toThrow();
   expect(b.state.units.osha.stats.hp).toBe(b.state.units.osha.stats.maxHp);
 });
 it("real enemy turns can defeat Bran; replay and retry keep Osha alive and clear only chapter data",()=>{
   const f=fixture(),s=f.session.scenario;
   f.input({command:"end"});expect(s.battle.state.units.bran.stats.hp).toBe(4);
   const first=f.session.takePlayback();expect(first.failed).toBe(false);
   expect(first.clips[0]).toMatchObject({actor:{name:"Wildling by Bran"},target:{name:"Bran"},hpBefore:16,hpAfter:4,amount:12});
   f.input({command:"end"},{command:"end"});
   expect(s.outcome()).toBe("defeat");expect(s.battle.state.units.bran.stats.hp).toBe(0);
   expect(isAlive(s.battle.state.units.osha)).toBe(true);
   const saved=f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY);expect(replayWolfswoodRescue(saved).scenario.outcome()).toBe("defeat");
   expect(()=>f.input({command:"secure"})).toThrow();
   expect(f.session.retry().ok).toBe(true);expect(s.outcome()).toBe("in-progress");
   expect(s.battle.state).toEqual(createWolfswoodRescue());
   expect(f.values.get("got-story:high-road-escape:v1")).toBe("untouched");
   expect(f.values.get("got-story:post-high-road:v1")).toBe("untouched");
 });
 it("does not declare rout, movement, waiting or Osha loss a victory",()=>{
   const s=new WolfswoodRescue(),b=s.battle;
   // Isolated invariant fixture: all opponents removed, no secure command issued.
   for(const u of Object.values(b.state.units))if(u.faction==="enemy")u.stats.hp=0;
   expect(evaluateObjective(b.state)).toEqual({});expect(s.outcome()).toBe("in-progress");
   applyWolfswoodInput(s,{tile:[1,2]});applyWolfswoodInput(s,{tile:[4,2]});expect(s.canSecure()).toBe(true);
   applyWolfswoodInput(s,{command:"wait"});expect(s.outcome()).toBe("in-progress");
   b.state.units.osha.stats.hp=0;expect(s.outcome()).toBe("defeat");expect(evaluateObjective(b.state).defeat).toBeTruthy();
 });
 it("real melee forecast/counter and ranged no-counter clips follow resolver order without replaying or saving previews",()=>{
   const f=fixture(),b=f.session.scenario.battle;
   f.input(...clearPressure.slice(0,4));
   const forecast=b.forecast()!;
   expect(forecast.range).toBe(1);expect(forecast.defender.canCounter).toBe(true);expect(f.writes()).toBe(0);
   const hp=b.state.units["wildling-near"].stats.hp,uses=b.state.itemInstances[b.state.units.robb.equippedItemId!].uses;
   f.input({command:"back"});expect(b.state.units["wildling-near"].stats.hp).toBe(hp);
   expect(b.state.itemInstances[b.state.units.robb.equippedItemId!].uses).toBe(uses);
   f.input({tile:[4,2]},{command:"confirm"});
   const a=f.session.takePlayback();expect(a.failed).toBe(false);
   expect(a.clips.map(c=>[c.actor.name,c.strikeRole,c.amount])).toEqual([["Robb","initial",11],["Wildling by Bran","counter",8]]);
   expect(f.session.takePlayback().clips).toEqual([]);expect(f.writes()).toBe(1);
   f.input(...clearPressure.slice(5,9));expect(b.forecast()!.defender.canCounter).toBe(false);
   f.input({command:"confirm"});
   const bow=f.session.takePlayback();expect(bow.failed).toBe(false);expect(bow.clips[0]).toMatchObject({actor:{name:"Theon"},ranged:true,amount:9});
   expect(openWolfswoodRescue(f.storage).takePlayback().clips).toEqual([]);
   expect(replayWolfswoodRescue(f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).scenario.battle.state).toEqual(b.state);
 });
 it("review checkpoint stays separate; stale or corrupt data cannot be overwritten",()=>{
   const f=fixture(WOLFSWOOD_REVIEW_SAVE_KEY),stale=openWolfswoodRescue(f.storage,WOLFSWOOD_REVIEW_SAVE_KEY);
   f.input({command:"end"});const saved=f.storage.getItem(WOLFSWOOD_REVIEW_SAVE_KEY);
   expect(saved).not.toBeNull();expect(f.storage.getItem(WOLFSWOOD_RESCUE_SAVE_KEY)).toBeNull();
   expect(stale.input({command:"end"})?.ok).toBe(false);expect(f.storage.getItem(WOLFSWOOD_REVIEW_SAVE_KEY)).toBe(saved);
   f.values.set(WOLFSWOOD_REVIEW_SAVE_KEY,"bad");
   expect(()=>openWolfswoodRescue(f.storage,WOLFSWOOD_REVIEW_SAVE_KEY)).toThrow();
   expect(f.values.get(WOLFSWOOD_REVIEW_SAVE_KEY)).toBe("bad");
   expect(()=>replayWolfswoodRescue(JSON.stringify({version:1,content:"wolfswood-rescue-v1",inputs:[{tile:[1,2]}]}))).toThrow();
 });
});
