import {describe, expect, test} from 'vitest';
import {BattleController} from '../../src/battleController';
import {createReferenceScenario} from '../../src/content/referenceScenario';
import {performAction, performActionDetailed} from '../../src/rules/actions';
import {validateBattleSnapshot, committedBattleSnapshot} from '../../src/rules/battleSnapshot';
import {canGive, calculateAid, getEffectiveStats, normalizeEquipment} from '../../src/rules/stats';
import type {GameState} from '../../src/rules/types';

function fixture() {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = 'plains';
  state.units.cavalier.position = {x:1,y:5}; state.units.cavalier.stats.mov = 8;
  state.units.cavalier.rescuedUnitId = 'lord'; state.units.lord.carriedBy = 'cavalier';
  state.units.lord.position = {x:1,y:5}; state.units.knight.position = {x:3,y:4};
  return state;
}
function prepared(kind = 'mounted') {
  const template = fixture();
  if (kind === 'foot') template.units.cavalier.classId = 'armor';
  if (kind === 'exhausted') template.units.cavalier.stats.mov = 2;
  for (const unit of Object.values(template.units)) normalizeEquipment(template,unit.id);
  if (kind === 'ended-receiver') template.units.knight.hasActed = true;
  const c = new BattleController(() => structuredClone(template));
  c.clickTile({x:1,y:5}); c.clickTile({x:3,y:5});
  return {c, template};
}
function select(c: BattleController) { c.beginSupport('give'); c.clickTile(c.state.units.knight.position); }
const give = {type:'give' as const,unitId:'cavalier',targetId:'knight'};

describe('Give: four reference-confirmed cases', () => {
  test.each(['mounted','foot','exhausted','ended-receiver'])('%s confirms atomically, retains commands and finishes donor', kind => {
    const {c,template} = prepared(kind); const before = structuredClone(c.state);
    select(c); expect(c.state).toEqual(before); c.cancel(); c.cancel(); expect(c.state).toEqual(before);
    expect(c.mode).toBe('command'); select(c);
    const direct = structuredClone(before); const {facts,progressionEvents} = performActionDetailed(direct,give);
    c.confirmSupport(); expect(c.state).toEqual(direct); expect(progressionEvents).toEqual([]);
    expect(Object.keys(facts.units)).toEqual(expect.arrayContaining(['cavalier','knight','lord']));
    expect(c.state.units.cavalier.rescuedUnitId).toBeUndefined();
    expect(c.state.units.knight.rescuedUnitId).toBe('lord');
    expect(c.state.units.lord).toEqual({...before.units.lord,carriedBy:'knight',position:{x:3,y:4},hasActed:true});
    for(const id of ['cavalier','knight']) expect(c.state.units[id].hasActed).toBe(before.units[id].hasActed);
    expect(c.state.rngState).toBe(before.rngState); expect(c.state.itemInstances).toEqual(before.itemInstances);
    for(const id of Object.keys(before.units)) {
      expect(c.state.units[id].stats).toEqual(before.units[id].stats);
      expect(c.state.units[id].inventory).toEqual(before.units[id].inventory);
    }
    expect(getEffectiveStats(c.state,'cavalier').spd).toBe(c.state.units.cavalier.stats.spd);
    expect(getEffectiveStats(c.state,'knight').spd).toBe(Math.floor(c.state.units.knight.stats.spd/2));
    expect(c.state.activation).toMatchObject({committed:true,transferUsed:true,movementSpent:2});
    validateBattleSnapshot(c.state,template);
    const raw = JSON.stringify(committedBattleSnapshot(c.state));
    const restored = JSON.parse(raw); validateBattleSnapshot(restored,template); expect(JSON.stringify(restored)).toBe(raw);
    c.state=restored; const committed=structuredClone(c.state);
    expect(c.alliedTargets('take')).toEqual([]); expect(c.alliedTargets('give')).toEqual([]);
    expect(()=>performAction(c.state,{type:'take',unitId:'cavalier',targetId:'knight'})).toThrow(); expect(c.state).toEqual(committed);
    c.cancel(); expect(c.state.units.cavalier.position).toEqual({x:3,y:5});
    expect(c.state.units.lord.carriedBy).toBe('knight'); expect(c.state.activation?.transferUsed).toBeUndefined();
    expect(c.mode).toBe(kind==='mounted'||kind==='ended-receiver'?'canto':'idle');
    if(c.mode==='canto') expect(c.state.activation).toMatchObject({movementSpent:2,canto:{origin:{x:3,y:5},movementSpent:2}});
    else expect(c.state.units.cavalier.hasActed).toBe(true);
    validateBattleSnapshot(c.state,template);
  });
  test('pre-confirm Back leaves transfer untouched and command Back rolls donor/passenger to origin',()=>{
    const {c}=prepared();select(c);c.cancel();c.cancel();c.cancel();
    expect(c.mode).toBe('move');expect(c.state.activation).toBeUndefined();
    expect(c.state.units.cavalier.position).toEqual({x:1,y:5});expect(c.state.units.lord.position).toEqual({x:1,y:5});
    expect(c.state.units.lord.carriedBy).toBe('cavalier');expect(c.state.units.lord.hasActed).toBe(false);
  });
});

describe('Give source-derived and conservative boundaries, not extra runtime observations',()=>{
 test('inclusive Aid, same faction, reciprocal passenger, statuses and explicit Supply',()=>{
   const base=prepared().c.state; base.units.lord.stats.con=calculateAid(base,'knight');expect(canGive(base,'cavalier','knight')).toBe(true);
   const rejects: Array<(s:GameState)=>void> = [
     s=>{s.units.lord.stats.con++;}, s=>{s.units.knight.faction='npc';},
     s=>{s.units.knight.statuses=[{type:'sleep',turns:1}];},s=>{s.units.knight.statuses=[{type:'berserk',turns:1}];},
     s=>{s.units.knight.supply=true;},s=>{s.classes[s.units.knight.classId].supply=true;},
     s=>{s.units.knight.rescuedUnitId='archer';},s=>{s.units.lord.carriedBy='knight';},
     s=>{s.units.lord.faction='npc';},s=>{s.units.knight.stats.hp=0;},s=>{s.units.knight.hidden=true;},
   ];
   for(const mutate of rejects){const state=structuredClone(base);mutate(state);const before=JSON.stringify(state);
     expect(()=>performAction(state,give)).toThrow();expect(JSON.stringify(state)).toBe(before);}
 });
 test('legacy committed or existing post-Take allowance never grants an uncertain repeated transfer',()=>{
   for(const marker of ['absent','true','false'] as const){const {c,template}=prepared();c.state.activation!.committed=true;
     if(marker!=='absent') c.state.activation!.postTakeTrade=marker==='true';
     validateBattleSnapshot(c.state,template);const raw=JSON.stringify(c.state);const restored=JSON.parse(raw);
     validateBattleSnapshot(restored,template);expect(JSON.stringify(restored)).toBe(raw);
     expect(()=>performAction(restored,give)).toThrow();expect(JSON.stringify(restored)).toBe(raw);
   }
 });
 test('new markers are strict and legacy false/absent Supply bytes remain distinct',()=>{
   const {c,template}=prepared();select(c);c.confirmSupport();
   for(const value of [false,0,'true']) {const bad=structuredClone(c.state);(bad.activation as any).transferUsed=value;expect(()=>validateBattleSnapshot(bad,template)).toThrow();}
   const bad=structuredClone(c.state);bad.activation!.committed=false;expect(()=>validateBattleSnapshot(bad,template)).toThrow();
   const changed=structuredClone(c.state);changed.units.knight.supply=false;expect(()=>validateBattleSnapshot(changed,template)).toThrow();
   const explicit=structuredClone(template);explicit.units.knight.supply=false;const raw=JSON.stringify(explicit);validateBattleSnapshot(JSON.parse(raw),explicit);expect(JSON.stringify(JSON.parse(raw))).toBe(raw);
 });
});

test('fresh move/equip permits Give; a newly committed Trade remains conservatively blocked',()=>{
 const equipped=prepared().c;
 const sword='lord-iron-sword';equipped.state.units.lord.inventory=[];delete equipped.state.units.lord.equippedItemId;
 equipped.state.units.cavalier.inventory=[sword];
 performAction(equipped.state,{type:'equip',unitId:'cavalier',itemInstanceId:sword});
 expect(equipped.state.activation?.committed).toBe(false);expect(equipped.alliedTargets('give')).toContain('knight');
 select(equipped);expect(()=>equipped.confirmSupport()).not.toThrow();
 const traded=prepared().c;
 traded.execute({type:'trade',unitId:'cavalier',targetId:'knight',unitSlot:0,targetSlot:0});
 expect(traded.state.activation?.committed).toBe(true);expect(traded.alliedTargets('give')).toEqual([]);
 const before=JSON.stringify(traded.state);expect(()=>performAction(traded.state,give)).toThrow();expect(JSON.stringify(traded.state)).toBe(before);
});
