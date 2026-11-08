import assert from 'node:assert/strict';

// Research-only, pinned FE7 US definitions. Addresses and raw records never
// appear in returned world/fixture/battle projections or published artifacts.
export const PROMOTION_SOURCE = Object.freeze({
  commit: '5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b',
  codeBlob: '3ea1de67022f380e37e78f1a588fd3cf1d47c8e3',
  unitBlob: 'c5188e85f98e4b68c942ec41907662964a0d4e4d',
  bmBlob: 'd7653a6ddd513832b938a1c7651c11fc2500ca0b',
  dataBlob: 'bb3100bc4e9dfe0b2ecc22cff5de7887606aaa9d'
});
export const PROMOTION_ITEMS = Object.freeze([0x63, 0x64, 0x65, 0x66, 0x67, 0x87, 0x89, 0x8b, 0x96]);
export const PROMOTION_UNITS = Object.freeze([1, 2, 3, 4]);
export const PROMOTION_CASES = Object.freeze(['wounded', 'full']);
const LISTS = [0x08c97edd, 0x08c97ee3, 0x08c97ee8, 0x08c97eed, 0x08c97ef1, 0x08c97efd, 0x08c97f16, 0x08c97f29, 0x08c97f24];
const CLASS_TABLE = 0x08be015c, ITEM_TABLE = 0x08be222c;
export const PROMOTION_STAT_KEYS = Object.freeze(['maxHp', 'hp', 'power', 'skill', 'speed', 'defense', 'resistance', 'luck']);
const CORE_KEYS = ['maxHp', 'power', 'skill', 'speed', 'defense', 'resistance'];
const rom = (a, n) => Number.isInteger(a) && a >= 0x08000000 && a + n <= 0x09000000;
const ram = (a, n) => Number.isInteger(a) && ((a >= 0x02000000 && a + n <= 0x02040000) || (a >= 0x03000000 && a + n <= 0x03008000));
const integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

export function decodePromotionClassList(bytes) {
  assert(Buffer.isBuffer(bytes) && bytes.length === 256);
  const end = bytes.indexOf(0); assert(end >= 0, 'Unterminated promotion class list');
  const ids = Array.from(bytes.subarray(0, end));
  assert.equal(new Set(ids).size, ids.length, 'Duplicate promotion class metadata');
  return ids;
}
export function promotionListed(lists, itemId, scenario, classId, levelByte) {
  assert(PROMOTION_ITEMS.includes(itemId));
  assert(integer(scenario, 0, 255) && integer(classId, 1, 255) && integer(levelByte, 0, 255));
  assert(lists && Object.keys(lists).length === 10);
  for (const key of [...PROMOTION_ITEMS.map(String), 'scenario3']) {
    const values = lists[key]; assert(Array.isArray(values) && values.length <= 255);
    for (let i = 0; i < values.length; i++) assert(integer(values[i], 1, 255));
    assert.equal(new Set(values).size, values.length);
  }
  const selected = itemId === 0x89 && scenario === 3 ? lists.scenario3 : lists[itemId];
  return (levelByte < 128 ? levelByte : levelByte - 256) > 9 && selected.includes(classId);
}
export function decodePromotionUnit(b, p, j) {
  assert(Buffer.isBuffer(b) && b.length === 0x48 && Buffer.isBuffer(p) && p.length === 0x2c && Buffer.isBuffer(j) && j.length === 0x34);
  const flags = b.readUInt32LE(0x0c);
  return {unitId: b[0xb], characterId: p[4], classId: j[4], x: b[0x10], y: b[0x11], levelByte: b[8], experience: b[9],
    stats: Object.fromEntries(PROMOTION_STAT_KEYS.map((key, i) => [key, b[0x12 + i]])),
    weaponExperience: Array.from(b.subarray(0x28, 0x30)),
    inventory: Array.from({length: 5}, (_, i) => ({itemId: b[0x1e + i * 2], uses: b[0x1f + i * 2]})),
    ended: !!(flags & 2), hasMoved: !!(flags & 64), dead: !!(flags & 4), hidden: !!(flags & 1), carrying: !!(flags & 16), carried: !!(flags & 32),
    rescue: b[0x1b], status: b[0x30] & 15, statusTurns: b[0x30] >>> 4};
}
/** UnitBeginAction sets HIDDEN before movement. Keep the captured flag; only
 * that selected unit's visibility may differ at selection/menu boundaries. */
export function assertPromotionSelectionWorld(actual, before, unitId) {
  const expected = structuredClone(before), old = expected.units.find(u => u.unitId === unitId), selected = actual.units.find(u => u.unitId === unitId);
  assert(old && selected && old.hidden === false && typeof selected.hidden === 'boolean');
  old.hidden = selected.hidden;
  assert.deepEqual(actual, expected);
}
/** A map-control witness must observe a fresh selection, not merely a stale
 * active-unit pointer: UnitBeginAction changes this ally's HIDDEN false→true. */
export function assertPromotionControlSelectionWorld(actual, before, unitId) {
  assertPromotionSelectionWorld(actual, before, unitId);
  assert.equal(actual.units.find(u => u.unitId === unitId).hidden, true);
}
export function promotionCoreProjection(unit, fixture) {
  const result = structuredClone(unit); result.classId = fixture.linkedClassId; result.levelByte = 1; result.experience = 0;
  CORE_KEYS.forEach((key, i) => { result.stats[key] = Math.min(unit.stats[key] + fixture.targetBonuses[i], fixture.targetCaps[i]); });
  result.weaponExperience = unit.weaponExperience.map((v, i) => Math.min(251, ((v - fixture.oldClassBase[i]) & 255) + fixture.targetClassBase[i]));
  return result;
}
export function promotionSetup(original, fixture, id) {
  assert(PROMOTION_CASES.includes(id));
  const before = structuredClone(original), unit = before.units.find(u => u.unitId === fixture.unitId);
  assert(unit && unit.classId === fixture.classId && unit.characterId === fixture.characterId && unit.stats.maxHp >= 6);
  const retained = unit.inventory.filter(i => i.itemId !== 0); assert(retained.length > 0 && retained.length <= 4);
  const inventory = [{itemId: fixture.itemId, uses: 1}, ...retained];
  while (inventory.length < 5) inventory.push({itemId: 0, uses: 0});
  const changes = [];
  const set = (field, old, value) => { if (old !== value) changes.push({unitId: unit.unitId, field, before: old, after: value}); };
  set('levelByte', unit.levelByte, 10); unit.levelByte = 10;
  set('experience', unit.experience, 37); unit.experience = 37;
  const hp = unit.stats.maxHp - (id === 'wounded' ? 5 : 0); set('hp', unit.stats.hp, hp); unit.stats.hp = hp;
  inventory.forEach((item, i) => set(`inventory${i}`, unit.inventory[i].itemId | unit.inventory[i].uses << 8, item.itemId | item.uses << 8));
  unit.inventory = inventory;
  return {before, setupChanges: changes};
}

export async function makePromotionReader(read) {
  const bytes = async (a, n) => { assert(ram(a, n) || rom(a, n)); const b = Buffer.from(await read(a, n)); assert.equal(b.length, n); return b; };
  const word = async a => (await bytes(a, 4)).readUInt32LE();
  assert.equal(await word(0x08018d30), CLASS_TABLE); assert.equal(await word(0x08017450), ITEM_TABLE);
  const active = await word(0x08021938), bm = await word(0x0802193c);
  assert.equal(active, await word(0x080218d0)); assert.equal(bm, await word(0x080218d4));
  assert(ram(active, 4) && ram(bm, 0x40)); assert.equal(bm + 0x14, 0x0202bbcc);
  const addresses = new Map();
  for (const id of PROMOTION_UNITS) { const a = await word(0x08b92eb0 + id * 4); assert.equal(a, 0x0202bd50 + (id - 1) * 0x48); addresses.set(id, a); }
  const addressOf = id => { assert(addresses.has(id)); return addresses.get(id); };
  const definitionCache = new Map();
  const definitions = async b => {
    const p = b.readUInt32LE(), j = b.readUInt32LE(4); assert(rom(p, 0x2c) && rom(j, 0x34));
    const key = `${p}:${j}`; if (definitionCache.has(key)) return definitionCache.get(key);
    const pb = await bytes(p, 0x2c), jb = await bytes(j, 0x34); assert(pb[4] > 0 && jb[4] > 0); assert.equal(j, CLASS_TABLE + jb[4] * 0x54);
    const value = {p: pb, j: jb}; definitionCache.set(key, value); return value;
  };
  const unit = async id => { const b = await bytes(addressOf(id), 0x48), {p, j} = await definitions(b); assert.equal(b[0xb], id); return decodePromotionUnit(b, p, j); };
  const world = async () => {
    const play = await bytes(0x0202bbf8, 0x20), rng = await bytes(0x03000000, 6);
    const units = []; for (const id of PROMOTION_UNITS) units.push(await unit(id));
    return {units, phase: play[0x0f], turn: play.readUInt16LE(0x10), scenario: play[0x1b], rng: [0, 2, 4].map(i => rng.readUInt16LE(i))};
  };
  const context = async () => {
    const a = await bytes(0x0203a85c, 0x13), ptr = await word(active); assert(ptr === 0 || ram(ptr, 0x48));
    return {activeUnitId: ptr ? (await bytes(ptr + 0xb, 1))[0] : 0, actorId: a[0xc], selectedSlot: a[0x12], actionCode: a[0x11], movementSpent: a[0x10], phase: (await bytes(0x0202bc07, 1))[0]};
  };
  const battle = async () => {
    const records = [];
    for (const [slot, address] of [['actor', 0x0203a3f0], ['comparison', 0x0203a470]]) {
      const b = await bytes(address, 0x48);
      if (b.readUInt32LE() === 0) { records.push({slot, unavailable: 'empty'}); continue; }
      if (b.readUInt32LE(4) === 0) { assert(rom(b.readUInt32LE(), 0x2c)); records.push({slot, unavailable: 'class-null'}); continue; }
      const {p, j} = await definitions(b), u = decodePromotionUnit(b, p, j);
      records.push({slot, unitId: u.unitId, characterId: u.characterId, classId: u.classId, levelByte: u.levelByte, experience: u.experience, stats: u.stats, weaponExperience: u.weaponExperience, inventory: u.inventory});
    }
    return records;
  };
  const item = async id => {
    assert(integer(id, 1, 255)); const b = await bytes(ITEM_TABLE + id * 36, 36), bonus = b.readUInt32LE(0xc);
    assert(bonus === 0 || rom(bonus, 1));
    return {kind: b[7], effect: b[0x1e], maxUses: b[0x14], weapon: !!(b.readUInt32LE(8) & 1), unbreakable: !!(b.readUInt32LE(8) & 8), hpBonus: bonus ? (await bytes(bonus, 1)).readInt8() : 0};
  };
  const selectFixture = async () => {
    const original = await world(); assert.equal(original.scenario, 2); assert.equal(original.phase, 0); assert.equal(original.turn, 1);
    const lists = {};
    for (const [i, id] of PROMOTION_ITEMS.entries()) lists[id] = decodePromotionClassList(await bytes(LISTS[i], 256));
    lists.scenario3 = decodePromotionClassList(await bytes(0x08c97f21, 256));
    for (const id of [3, 1, 2, 4]) {
      const u = original.units.find(v => v.unitId === id), b = await bytes(addressOf(id), 0x48), {p, j} = await definitions(b);
      const attributes = p.readUInt32LE(0x28) | j.readUInt32LE(0x28), movementAllowance = j.readInt8(0x12) + b.readInt8(0x1d);
      if (u.characterId === 0xcd || u.stats.hp <= 0 || u.stats.maxHp < 6 || u.stats.hp > u.stats.maxHp || !(attributes & 2) ||
          !integer(movementAllowance, 1, 127) || ['ended', 'hasMoved', 'dead', 'hidden', 'carrying', 'carried'].some(k => u[k]) ||
          u.rescue !== 0 || u.status !== 0 || u.statusTurns !== 0 || !j[5] || j[5] === u.classId) continue;
      const target = await bytes(CLASS_TABLE + j[5] * 0x54, 0x34); assert.equal(target[4], j[5]);
      const basics = {unitId: id, characterId: u.characterId, classId: u.classId, linkedClassId: target[4], scenario: 2,
        listVariant: 'default', classListed: true, cantoCapable: true, movementAllowance,
        targetBonuses: Array.from(target.subarray(0x22, 0x28)), targetCaps: Array.from(target.subarray(0x13, 0x19)),
        oldClassBase: Array.from(j.subarray(0x2c, 0x34)), targetClassBase: Array.from(target.subarray(0x2c, 0x34))};
      if (Object.values(u.stats).some(v => !integer(v, 0, 127)) || basics.targetCaps.some(v => !integer(v, 0, 127)) ||
          CORE_KEYS.some((key, i) => u.stats[key] + basics.targetBonuses[i] > 127)) continue;
      const promoted = promotionCoreProjection(u, basics); if (promoted.stats.maxHp <= u.stats.maxHp) continue;
      const occupied = u.inventory.filter(i => i.itemId !== 0);
      if (!occupied.length || occupied.length > 4 || u.inventory.some(i => (i.itemId === 0) !== (i.uses === 0))) continue;
      let bonusesZero = true;
      for (const i of occupied) if ((await item(i.itemId)).hpBonus !== 0) bonusesZero = false;
      if (!bonusesZero) continue;
      for (const itemId of PROMOTION_ITEMS) {
        if (!promotionListed(lists, itemId, 2, u.classId, 10)) continue;
        const metadata = await item(itemId);
        if (metadata.weapon || metadata.unbreakable || [4, 12].includes(metadata.kind) || metadata.effect === 0 || metadata.maxUses < 1 || metadata.hpBonus !== 0) continue;
        const {hpBonus, ...safe} = metadata;
        return {...basics, itemId, item: {...safe, retainedHpBonusesZero: true}};
      }
    }
    throw new Error('No bounded eligible mounted promotion fixture');
  };
  return {addressOf, unit, world, context, battle, selectFixture};
}
