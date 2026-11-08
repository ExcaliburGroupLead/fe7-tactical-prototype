import {describe,expect,test} from 'vitest';
import {createReferenceScenario} from '../../src/content/referenceScenario';
import {hasAffordableCantoStep,reachableTiles} from '../../src/rules/movement';
import {performAction,type GameAction} from '../../src/rules/actions';
import {validateBattleSnapshot,committedBattleSnapshot} from '../../src/rules/battleSnapshot';
import {normalizeEquipment} from '../../src/rules/stats';
import {BattleController} from '../../src/battleController';
import type {GameState} from '../../src/rules/types';
function fixture() {
 const s=createReferenceScenario();
 for(const row of s.map.tiles) for(const tile of row) tile.terrainId='plains';
 s.units.cavalier.position={x:2,y:2};s.units.cavalier.stats.mov=7;
 s.units.bandit.position={x:5,y:4};s.units.knight.position={x:3,y:2};s.units.lord.position={x:2,y:3};
 for(const unit of Object.values(s.units)) normalizeEquipment(s,unit.id);
 s.activation={unitId:'cavalier',origin:{x:2,y:2},movementSpent:6,committed:false};
 return s;
}
const neighbors=[{x:3,y:2},{x:1,y:2},{x:2,y:3},{x:2,y:1}];
function ring(s:GameState,terrain:string){for(const {x,y} of neighbors)s.map.tiles[y][x].terrainId=terrain;}

describe('Canto geometry-verified source spatial predicate',()=>{
 test.each(neighbors)('each cardinal affordable neighbor qualifies, exact budget included: %j',point=>{
  const s=fixture();ring(s,'wall');s.map.tiles[point.y][point.x].terrainId='forest';
  expect(hasAffordableCantoStep(s,'cavalier',5)).toBe(false);
  expect(hasAffordableCantoStep(s,'cavalier',4)).toBe(true);
 });
 test('walls, undefined/negative cost, diagonals and out-of-bounds cannot create a step',()=>{
  const s=fixture();ring(s,'wall');expect(hasAffordableCantoStep(s,'cavalier',0)).toBe(false);
  ring(s,'mountain');expect(hasAffordableCantoStep(s,'cavalier',0)).toBe(false);
  ring(s,'plains');s.terrain.plains.costs.cavalry=-1;expect(hasAffordableCantoStep(s,'cavalier',0)).toBe(false);
  s.terrain.plains.costs.cavalry=0;expect(hasAffordableCantoStep(s,'cavalier',6)).toBe(true);
  s.units.cavalier.position={x:0,y:0};s.map.tiles[0][1].terrainId='wall';s.map.tiles[1][0].terrainId='wall';
  expect(hasAffordableCantoStep(s,'cavalier',0)).toBe(false);
  expect(hasAffordableCantoStep(s,'cavalier',7)).toBe(false);
 });
 test.each(['player','npc','enemy'] as const)('occupant %s is checked by red side, not stopping legality',faction=>{
  const s=fixture();ring(s,'wall');s.map.tiles[2][3].terrainId='plains';s.units.knight.faction=faction;
  expect(hasAffordableCantoStep(s,'cavalier',6)).toBe(faction!=='enemy');
  // One MOV cannot pass through the occupied neighbor to a stopping tile.
  expect(reachableTiles(s,'cavalier').has('3,2')).toBe(false);
 });
 test('red-side exclusion is absolute, not reversed for an enemy actor',()=>{
  const s=fixture();ring(s,'wall');s.map.tiles[2][3].terrainId='plains';s.units.cavalier.faction='enemy';
  s.units.knight.faction='player';expect(hasAffordableCantoStep(s,'cavalier',6)).toBe(true);
  s.units.knight.faction='enemy';expect(hasAffordableCantoStep(s,'cavalier',6)).toBe(false);
 });
});

describe('shared noncombat finish integration',()=>{
 test.each(['rescue','drop','item','trade','take','give'] as const)('%s finishes when every adjacent terrain cost exceeds budget',kind=>{
  const s=fixture();ring(s,'forest');
  let action:GameAction;
  if(kind==='rescue') action={type:'rescue',unitId:'cavalier',targetId:'lord'};
  else if(kind==='drop'||kind==='give'){
   s.units.cavalier.rescuedUnitId='lord';s.units.lord.carriedBy='cavalier';s.units.lord.position={x:2,y:2};
   action=kind==='drop'?{type:'drop',unitId:'cavalier',to:{x:2,y:3}}:{type:'give',unitId:'cavalier',targetId:'knight'};
  } else if(kind==='take') {
   s.units.knight.rescuedUnitId='lord';s.units.lord.carriedBy='knight';s.units.lord.position={x:3,y:2};
   action={type:'take',unitId:'cavalier',targetId:'knight'};
  } else if(kind==='trade') action={type:'trade',unitId:'cavalier',targetId:'knight',unitSlot:0,targetSlot:0};
  else {
   const item='knight-vulnerary';s.units.knight.inventory=s.units.knight.inventory.filter(id=>id!==item);s.units.cavalier.inventory.push(item);s.units.cavalier.stats.hp--;
   action={type:'useItem',unitId:'cavalier',itemInstanceId:item};
  }
  const template=structuredClone(s);delete template.activation;const rng=s.rngState;
  const c=new BattleController(()=>structuredClone(s));c.selectedId='cavalier';c.mode='command';c.execute(action);
  if(['trade','take','give'].includes(kind)){expect(c.mode).toBe('command');c.cancel();}
  expect(c.state.rngState).toBe(rng);expect(c.mode).toBe('idle');expect(c.state.units.cavalier.hasActed).toBe(true);expect(c.state.activation).toBeUndefined();
  validateBattleSnapshot(c.state,template);const raw=JSON.stringify(committedBattleSnapshot(c.state));validateBattleSnapshot(JSON.parse(raw),template);
 });
 test.each(['mounted','foot','exhausted'])('%s keeps existing class and remaining-MOV requirements',kind=>{
  const s=fixture();if(kind==='foot')s.units.cavalier.classId='armor';if(kind==='exhausted')s.activation!.movementSpent=7;
  s.activation!.committed=true;performAction(s,{type:'finish-command',unitId:'cavalier'});
  expect(Boolean(s.activation?.canto)).toBe(kind==='mounted');expect(s.units.cavalier.hasActed).toBe(kind!=='mounted');
 });
 test('legacy enclosed Canto anchors remain loadable without migration or retroactive invalidation',()=>{
  const s=fixture();ring(s,'forest');const template=structuredClone(s);delete template.activation;
  s.activation!.committed=true;s.activation!.canto={origin:{x:2,y:2},movementSpent:6};
  const raw=JSON.stringify(s),restored=JSON.parse(raw);validateBattleSnapshot(restored,template);expect(JSON.stringify(restored)).toBe(raw);
  performAction(restored,{type:'wait',unitId:'cavalier'});expect(restored.activation).toBeUndefined();
 });
 test('unsupported weather tables and fog remain atomic action errors',()=>{
  for(const kind of ['rain','fog']){const s=fixture();s.activation!.committed=true;if(kind==='rain')s.weather='rain';else s.fogOfWar=true;
   const before=JSON.stringify(s);expect(()=>performAction(s,{type:'finish-command',unitId:'cavalier'})).toThrow();expect(JSON.stringify(s)).toBe(before);
  }
 });
});


test('Canto step inspection is detached/read-only and never consumes RNG',()=>{
 const s=fixture(),before=JSON.stringify(s);
 for(let i=0;i<5;i++)expect(hasAffordableCantoStep(s,'cavalier',6)).toBe(true);
 expect(JSON.stringify(s)).toBe(before);
});
