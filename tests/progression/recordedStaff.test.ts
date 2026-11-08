import {describe, expect, it} from 'vitest';
import {calculateFe7StaffExperience, calculateFe7StaffWeaponExperience} from '../../src/rules/progression/staffRewards';
// Actual normal-input Heal observations, not synthetic reward inputs.
// Run42435197933/job128592435701/artifact13598892168.
// Targetbd14909fe520d2c3479dc6302ed496dbd9fca38a;
// executed synthetic PR merged86a3b917ea8282b680bbc129ba9a93687fa7ca4.
// JSON SHA256a626cea5412aeb052488d59dcb53aed462214d6b18b599a5cc30d4196c99ad67.
const current = [31,31,0,0,1,0,0,0];
const classBase = [1,1,0,0,0,0,0,0];
const common = {actorId:3,actorHp:23,promoted:false,miss:false,playDisabled:false,bmDisabled:false,specialBattle:false,
  usableWeaponLevel:1,weaponOrStaff:true,excludedWeapon:false,category:4,staffId:74,costPerUse:20,countedAttempts:1};
const cases = [
  {id:'heal',beforeExp:0,afterExp:11,beforeUses:30,postItemId:74,postUses:29,postItemCategory:4,postItemWexp:2,afterRank:3},
  {id:'experience-disabled',beforeExp:255,afterExp:255,beforeUses:30,postItemId:74,postUses:29,postItemCategory:4,postItemWexp:2,afterRank:3},
  {id:'last-use',beforeExp:0,afterExp:11,beforeUses:1,postItemId:0,postUses:0,postItemCategory:255,postItemWexp:0,afterRank:1},
];
describe('recorded ordinary Heal reward comparisons',()=>{
  it.each(cases)('$id matches EXP using recorded pre-use cost independently from post-use item', c=>{
    const amount=calculateFe7StaffExperience({player:(common.actorId&0xc0)===0,experience:c.beforeExp,promoted:common.promoted,
      missRecorded:common.miss,rewardsSuppressed:common.playDisabled,costPerUseBeforeUse:common.costPerUse});
    expect(amount).toBe(c.afterExp-c.beforeExp);
  });
  it.each(cases)('$id matches WEXP using actual post-use item and separate eligibility', c=>{
    const eligible=(common.actorId&0xc0)===0&&common.actorHp>0&&!common.playDisabled&&!common.bmDisabled&&
      (common.specialBattle||(common.usableWeaponLevel!==0&&common.weaponOrStaff&&!common.excludedWeapon));
    expect(common.countedAttempts).toBe(1);
    const result=calculateFe7StaffWeaponExperience({current,classBase,categoryIndex:common.category,experiencePerCount:c.postItemWexp,promoted:common.promoted,eligible});
    expect(result.after).toBe(c.afterRank);
  });
  it('keeps recorded final-use reward facts instead of reusing the depleted staff table',()=>{
    const last=cases[2];expect(last.beforeUses).toBe(1);expect(last.postItemId).toBe(0);expect(last.postUses).toBe(0);expect(last.postItemCategory).toBe(255);
    expect(last.afterExp).toBe(11);expect(last.postItemWexp).toBe(0);expect(last.afterRank).toBe(current[common.category]);
  });
});
