import { describe, expect, it } from 'vitest';
import { calculateFe7EliwoodNormalCombatExperience } from '../../src/rules/progression/experience';
import { calculateFe7WeaponExperience } from '../../src/rules/progression/weaponExperience';
import { planFe7LevelTransition } from '../../src/rules/progression/levelTransition';

// Actual successful combat cases in a PARTIAL v4 report; cancellation failed its
// scratch reader and is deliberately NOT a fixture or a complete-run claim.
// Run42433023699/job128585856312/artifact13598561224.
// Target head28e8bf2f3f165374a959e8db8323515948e558a5;
// executed synthetic PR merge6d6a948b274e03d819cf5f0dbb7a6ae1177cb66c.
// Sanitized JSON SHA25618af48542ea0ff043ea28dc91185a1446ff8b317badaa56d1d21801358ec2bdf.
// Derived values only. Counter/item/ranks/flags are independently captured,
// never reverse-solved from after-values or substituted with rendered hit count.
const current = [31, 31, 0, 0, 0, 0, 0, 0];
const classBase = [1, 1, 0, 0, 0, 0, 0, 0];
const common = {
  actorId: 3, targetId: 135, actorLevel: 2, targetLevel: 1,
  actorPower: 3, targetPower: 3, promoted: false,
  assassin: false, thief: false, boss: false, finalBoss: false,
  positiveDamage: true, silencer: false,
  playDisabled: false, bmDisabled: false, specialBattle: false,
  usableWeaponLevel: 1, weaponOrStaff: true, excludedWeapon: false,
  category: 0, item: { id: 1, uses: 45, category: 0, wexp: 1 },
};
const cases = [
  { id: 'melee', actorHp: 18, targetHp: 10, counter: 1, beforeExp: 0, afterExp: 10, afterLevel: 2, afterWexp: 32 },
  { id: 'lethal-target', actorHp: 23, targetHp: 0, counter: 2, beforeExp: 0, afterExp: 30, afterLevel: 2, afterWexp: 33 },
  { id: 'experience-99', actorHp: 18, targetHp: 10, counter: 1, beforeExp: 99, afterExp: 9, afterLevel: 3, afterWexp: 32 },
];
describe('recorded explicit ordinary combat reward inputs', () => {
  it.each(cases)('$id predicts full EXP and level transition from recorded resolver facts', c => {
    const award = calculateFe7EliwoodNormalCombatExperience({ mode: 'fe7-us-eliwood-normal',
      actor: { level: common.actorLevel, classPower: common.actorPower, promoted: common.promoted, linkedClassPower: null,
        player: (common.actorId & 0xc0) === 0, experience: c.beforeExp, alive: c.actorHp > 0, assassin: common.assassin },
      target: { level: common.targetLevel, classPower: common.targetPower, promoted: common.promoted, linkedClassPower: null,
        player: (common.targetId & 0xc0) === 0, alive: c.targetHp > 0, thief: common.thief, boss: common.boss, finalBoss: common.finalBoss },
      positiveDamageRecorded: common.positiveDamage, silencerRecorded: common.silencer });
    const transition = planFe7LevelTransition({ level: common.actorLevel, experience: c.beforeExp, award: award.amount, eligible: true });
    expect(transition.level).toBe(c.afterLevel); expect(transition.experience).toBe(c.afterExp);
    expect(award.amount).toBe((c.afterLevel - common.actorLevel) * 100 + c.afterExp - c.beforeExp);
  });
  it.each(cases)('$id predicts WEXP from captured counter, post-use item and class bases', c => {
    const eligible = (common.actorId & 0xc0) === 0 && c.actorHp > 0 && !common.playDisabled && !common.bmDisabled &&
      (common.specialBattle || (common.usableWeaponLevel !== 0 && common.weaponOrStaff && !common.excludedWeapon));
    expect(eligible).toBe(true); expect(common.item.category).toBe(common.category);
    const award = calculateFe7WeaponExperience({ current, classBase, categoryIndex: common.category,
      experiencePerCount: common.item.wexp, countedAttempts: c.counter, promoted: common.promoted, eligible });
    expect(award.before).toBe(31); expect(award.after).toBe(c.afterWexp);
  });
});
