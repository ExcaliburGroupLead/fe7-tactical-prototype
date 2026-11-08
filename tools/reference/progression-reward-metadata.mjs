import assert from 'node:assert/strict';
export const REWARD_CODE_BLOB = '3ea1de67022f380e37e78f1a588fd3cf1d47c8e3';
export const REWARD_READ_FAILURES = ['actor', 'target'].flatMap(slot => ['character', 'class'].flatMap(field => ['null', 'ram', 'other'].map(kind => `reward-${slot}-${field}-${kind}`)));
export const ITEM_TABLE = 0x08be222c;
export const ITEM_STRIDE = 36;
/** Pinned code.s GetBattleUnitUpdatedWeaponExp/GetItemKind/func_08017494.
 * Record direct metadata, never infer the counter from strikes or rank delta. */
export function decodeBattleRewardMetadata(battle, character, job, item) {
  for (const [bytes, size] of [[battle, 0x80], [character, 0x2c], [job, 0x34], [item, 0x24]]) assert(Buffer.isBuffer(bytes) && bytes.length === size);
  const attributes = character.readUInt32LE(0x28) | job.readUInt32LE(0x28);
  const weapon = battle.readUInt16LE(0x48), weaponAttributes = battle.readUInt32LE(0x4c);
  return { unitId: battle[0xb], hp: battle[0x13], finalBoss: !!(attributes & 0x01000000),
    positiveDamageRecorded: battle[0x7c] !== 0, countedAttempts: battle.readInt8(0x7b), categoryIndex: battle[0x50],
    weaponExperienceSlots: Array.from(battle.subarray(0x28, 0x30)), classBaseWeaponExperienceSlots: Array.from(job.subarray(0x2c, 0x34)),
    postUseItem: { itemId: weapon & 255, uses: weapon >>> 8, categoryIndex: weapon === 0 ? 255 : item[7], experiencePerCount: item[0x20] },
    usableWeaponLevel: battle.readInt8(0x52), weaponOrStaff: !!(weaponAttributes & 5), wexpExcludedWeapon: !!(weaponAttributes & 0x440) };
}
export async function readBattleRewardMetadata(address, read, allowVacant = false, allowClearedTargetClass = false) {
  assert([0x0203a3f0, 0x0203a470].includes(address));
  const battle = Buffer.from(await read(address, 0x80)), p = battle.readUInt32LE(0), j = battle.readUInt32LE(4);
  // Cancel may clear a transient forecast battle record. Report NULL explicitly,
  // never dereference it or borrow identity/rewards from a previous snapshot.
  if (allowVacant && p === 0) return { battleSlot: address === 0x0203a3f0 ? "actor" : "target", vacant: true };
  for (const [field, ptr, length] of [['character', p, 0x2c], ['class', j, 0x34]]) {
    if (ptr >= 0x08000000 && ptr + length <= 0x0a000000) continue;
    if (allowClearedTargetClass && address === 0x0203a470 && field === 'class' && ptr === 0) return { battleSlot: 'target', unavailable: 'class-null' };
    const kind = ptr === 0 ? 'null' : ((ptr >= 0x02000000 && ptr < 0x02040000) || (ptr >= 0x03000000 && ptr < 0x03008000)) ? 'ram' : 'other';
    const error = new Error('Battle reward metadata pointer is outside the verified source table');
    error.rewardReadFailure = `reward-${address === 0x0203a3f0 ? 'actor' : 'target'}-${field}-${kind}`;
    throw error;
  }
  const weapon = battle.readUInt16LE(0x48);
  return decodeBattleRewardMetadata(battle, Buffer.from(await read(p, 0x2c)), Buffer.from(await read(j, 0x34)), Buffer.from(await read(ITEM_TABLE + (weapon & 255) * ITEM_STRIDE, 0x24)));
}
const exact = (v, keys) => { assert(v && typeof v === 'object' && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), keys.slice().sort()); };
const byte = v => assert(Number.isInteger(v) && v >= 0 && v <= 255);
const signed = v => assert(Number.isInteger(v) && v >= -128 && v <= 127);
const bool = v => assert.equal(typeof v, 'boolean');
export function validateRewardSnapshot(value, allowVacant = false, allowClearedTargetClass = false) {
  if (value === null) return;
  exact(value, ['units', 'bmRewardsDisabled', 'playRewardsDisabled', 'specialBattleWexp', 'silencerHitRecorded']);
  bool(value.bmRewardsDisabled); bool(value.playRewardsDisabled); bool(value.specialBattleWexp); bool(value.silencerHitRecorded);
  assert(Array.isArray(value.units) && value.units.length === 2);
  for (const [index, unit] of value.units.entries()) {
    if (allowClearedTargetClass && index === 1 && unit.unavailable === 'class-null') {
      exact(unit, ['battleSlot', 'unavailable']); assert.equal(unit.battleSlot, 'target'); continue;
    }
    if (allowVacant && unit.vacant === true) {
      exact(unit, ['battleSlot', 'vacant']); assert.equal(unit.battleSlot, index === 0 ? 'actor' : 'target'); continue;
    }
    exact(unit, ['unitId', 'hp', 'finalBoss', 'positiveDamageRecorded', 'countedAttempts', 'categoryIndex', 'weaponExperienceSlots', 'classBaseWeaponExperienceSlots', 'postUseItem', 'usableWeaponLevel', 'weaponOrStaff', 'wexpExcludedWeapon']);
    byte(unit.unitId); byte(unit.hp); byte(unit.categoryIndex); signed(unit.countedAttempts); signed(unit.usableWeaponLevel);
    for (const key of ['finalBoss', 'positiveDamageRecorded', 'weaponOrStaff', 'wexpExcludedWeapon']) bool(unit[key]);
    for (const key of ['weaponExperienceSlots', 'classBaseWeaponExperienceSlots']) { assert(Array.isArray(unit[key]) && unit[key].length === 8); unit[key].forEach(byte); }
    exact(unit.postUseItem, ['itemId', 'uses', 'categoryIndex', 'experiencePerCount']); Object.values(unit.postUseItem).forEach(byte);
  }
  value.units.forEach((unit, index) => { if (!unit.vacant && unit.unavailable !== 'class-null') assert.equal(unit.unitId, [3, 135][index]); });
}
