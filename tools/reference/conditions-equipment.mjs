import assert from 'node:assert/strict';
// Pinned CanUnitUseWeapon/GetUnitEquippedWeapon, restricted to observed status
// none/poison. The item-specific 08017178 gate is deliberately unsupported.
export function conditionWeaponUsable(item, unitAttributes, ranks, status) {
  assert([0, 1].includes(status)); assert(Array.isArray(ranks) && ranks.length === 8);
  if (item.id === 0 || !(item.attributes & 1)) return false;
  if (item.attributes & 0x003d3c00) {
    for (const [itemBit, unitBit] of [[0x800,0x10000],[0x40000,0x10000000],[0x80000,0x20000000],[0x100000,0x40000000],[0x200000,0x80000000],[0x1000,0x20000]])
      if ((item.attributes & itemBit) && !(unitAttributes & unitBit)) return false;
    if (item.attributes & 0x400) return !!(unitAttributes & 0x40000);
    assert(!(item.attributes & 0x10000), 'Item-specific usability gate is unsupported');
  }
  assert(Number.isInteger(item.type) && item.type >= 0 && item.type < 8);
  return ranks[item.type] >= item.requiredRank;
}
export function selectConditionEquipment(items, unitAttributes, ranks, status, baseMaxHp) {
  assert(Array.isArray(items) && items.length === 5);
  const slot = items.findIndex(item => conditionWeaponUsable(item,unitAttributes,ranks,status));
  const item = slot < 0 ? {id:0,hpBonus:0} : items[slot];
  assert(Number.isInteger(item.hpBonus) && item.hpBonus >= -128 && item.hpBonus <= 127);
  const effectiveMaxHp = baseMaxHp + item.hpBonus;
  assert(effectiveMaxHp > 0 && effectiveMaxHp <= 127);
  return {slot:slot < 0 ? null : slot,itemId:item.id,hpBonus:item.hpBonus,effectiveMaxHp};
}
