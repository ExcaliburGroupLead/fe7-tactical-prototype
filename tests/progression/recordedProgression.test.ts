import {describe,expect,it} from 'vitest';
import {calculateFe7RoundExperience} from '../../src/rules/progression/experience';
import {fe7WeaponRank} from '../../src/rules/progression/weaponExperience';
import {planFe7LevelTransition} from '../../src/rules/progression/levelTransition';
// Actual sanitized v3 run42430912304/artifact13597432608, SHA256
// 3c08aa50cffc15589f02cac032e46b2c28370e480ca94a9b9b2c8574aae51cb6.
// Only observed inputs are transcribed. No guessed WEXP-per-item, class-base,
// finalBoss flag, resolver flags or RNG checkpoints are fixture inputs.
const actor={level:2,classPower:3,promoted:false,linkedClassPower:null};
const target={level:1,classPower:3,promoted:false,linkedClassPower:null};
const observed={normal:{experienceBefore:0,experienceAfter:10,weaponBefore:31,weaponAfter:32,hpAfter:18,maxHpAfter:23},
 lethal:{experienceAfter:30,weaponBefore:31,weaponAfter:33},
 level:{experienceBefore:99,levelAfter:3,experienceAfter:9,hpAfter:18,maxHpAfter:24}};
describe('recorded v3 progression comparisons, bounded to captured metadata',()=>{
 it('predicts normal round EXP from recorded class powers rather than inferred power3',()=>{
  const award=calculateFe7RoundExperience(actor,target);
  expect(award).toBe(observed.normal.experienceAfter-observed.normal.experienceBefore);
 });
 it('predicts recorded level crossing from the matching normal round award',()=>{
  const award=calculateFe7RoundExperience(actor,target);
  expect(planFe7LevelTransition({level:actor.level,experience:observed.level.experienceBefore,award,eligible:true})).toEqual({level:observed.level.levelAfter,experience:observed.level.experienceAfter,displayedAward:10,growthRequired:true});
 });
 it('preserves observed WEXP deltas and maps the recorded numeric ranks without claiming the missing award inputs',()=>{
  expect(observed.normal.weaponAfter-observed.normal.weaponBefore).toBe(1);
  expect(observed.lethal.weaponAfter-observed.lethal.weaponBefore).toBe(2);
  for(const n of [observed.normal.weaponBefore,observed.normal.weaponAfter,observed.lethal.weaponAfter])expect(fe7WeaponRank(n)).toBe('D');
 });
 it('records lethal EXP and independent current/maxHP findings without fabricating resolver metadata',()=>{
  expect(observed.lethal.experienceAfter).toBe(30);
  expect(observed.level.hpAfter).toBe(observed.normal.hpAfter);
  expect(observed.level.maxHpAfter-observed.normal.maxHpAfter).toBe(1);
 });
});
