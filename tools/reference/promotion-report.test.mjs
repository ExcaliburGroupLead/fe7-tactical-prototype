import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makePromotionReader, decodePromotionClassList, promotionListed, promotionSetup, promotionCoreProjection, PROMOTION_ITEMS, PROMOTION_SOURCE} from './promotion-reference.mjs';

// Synthetic memory only. No ROM, emulator, browser or captured state is used.
function memoryFixture() {
  const rom = Buffer.alloc(0x1000000), ram = Buffer.alloc(0x40000), iwram = Buffer.alloc(0x8000);
  const bytes = (a, n) => (a >= 0x08000000 ? rom : a >= 0x03000000 ? iwram : ram).subarray(a & (a >= 0x08000000 ? 0xffffff : a >= 0x03000000 ? 0x7fff : 0x3ffff), (a & (a >= 0x08000000 ? 0xffffff : a >= 0x03000000 ? 0x7fff : 0x3ffff)) + n);
  const w32 = (a, v) => bytes(a, 4).writeUInt32LE(v), w8 = (a, v) => { bytes(a, 1)[0] = v; };
  const klass = id => 0x08be015c + id * 0x54, address = id => 0x0202bd50 + (id - 1) * 0x48;
  w32(0x08018d30, 0x08be015c); w32(0x08017450, 0x08be222c);
  for (const a of [0x08021938, 0x080218d0]) w32(a, 0x0202be80);
  for (const a of [0x0802193c, 0x080218d4]) w32(a, 0x0202bbb8);
  for (let id = 1; id <= 4; id++) {
    const a = address(id), p = 0x08001000 + id * 0x34, j = klass(40);
    w32(0x08b92eb0 + id * 4, a); w32(a, p); w32(a + 4, j);
    w8(p + 4, id + 20); w8(a + 0xb, id); w8(a + 8, 2); w8(a + 0x10, 10 + id); w8(a + 0x11, 10);
    bytes(a + 0x12, 8).set([23, 23, 7, 5, 7, 7, 0, 3]); bytes(a + 0x28, 8).set([31, 0, 0, 0, 0, 0, 0, 0]);
    bytes(a + 0x1e, 4).set([1, 30, 2, 20]);
  }
  for (const id of [40, 41]) { w8(klass(id) + 4, id); w8(klass(id) + 0x12, 7); bytes(klass(id) + 0x13, 6).set([60, 30, 30, 30, 30, 30]); }
  w8(klass(40) + 5, 41); w32(klass(40) + 0x28, 2); w8(klass(40) + 0x2c, 31);
  bytes(klass(41) + 0x22, 6).set([2, 1, 1, 1, 1, 1]); bytes(klass(41) + 0x2c, 8).set([71, 31, 0, 0, 0, 0, 0, 0]);
  for (const a of [0x08c97edd, 0x08c97ee3, 0x08c97ee8, 0x08c97eed, 0x08c97ef1, 0x08c97efd, 0x08c97f16, 0x08c97f29, 0x08c97f24]) bytes(a, 2).set([40, 0]);
  bytes(0x08c97f21, 2).set([42, 0]);
  for (const id of [1, 2, ...PROMOTION_ITEMS]) { const a = 0x08be222c + id * 36; w8(a + 7, 9); w8(a + 0x14, 30); w8(a + 0x1e, 1); }
  bytes(0x0202bbf8 + 0xf, 3).set([0, 1, 0]); w8(0x0202bbf8 + 0x1b, 2);
  bytes(0x03000000, 6).set([1, 0, 2, 0, 3, 0]);
  return {read: async (a, n) => Array.from(bytes(a, n)), bytes, w8, w32, klass, address};
}

test('bounded class list decoding rejects duplicate and unterminated metadata', () => {
  assert.deepEqual(decodePromotionClassList(Buffer.alloc(256)), []);
  const b = Buffer.alloc(256); b.set([40, 41]); assert.deepEqual(decodePromotionClassList(b), [40, 41]);
  b.set([40, 40]); assert.throws(() => decodePromotionClassList(b));
  assert.throws(() => decodePromotionClassList(Buffer.alloc(256, 1)));
  assert.throws(() => decodePromotionClassList(Buffer.alloc(255)));
});
test('eligibility preserves all signed level boundaries and exact scenario3 list selection', () => {
  const lists = {...Object.fromEntries(PROMOTION_ITEMS.map(id => [id, [40]])), scenario3: [42]};
  for (let level = 0; level < 256; level++) assert.equal(promotionListed(lists, 0x63, 2, 40, level), level >= 10 && level < 128);
  for (let scenario = 0; scenario < 256; scenario++) assert.equal(promotionListed(lists, 0x89, scenario, 40, 10), scenario !== 3);
  assert(promotionListed(lists, 0x89, 3, 42, 10));
  for (const values of [[0], [40, 40], Array(1), [256]]) { const malformed = structuredClone(lists); malformed[0x63] = values; assert.throws(() => promotionListed(malformed, 0x89, 3, 42, 1)); }
  assert.throws(() => promotionListed(lists, 1, 2, 40, 10));
});
test('reader deterministically chooses a decoded mounted pair and returns only derived facts', async () => {
  const memory = memoryFixture(), reader = await makePromotionReader(memory.read), f = await reader.selectFixture(), w = await reader.world();
  assert.deepEqual([f.unitId, f.itemId, f.classId, f.linkedClassId], [3, 0x63, 40, 41]);
  assert.deepEqual([w.phase, w.turn, w.scenario, w.rng], [0, 1, 2, [1, 2, 3]]);
  assert.equal(f.item.retainedHpBonusesZero, true); assert.equal(w.units[2].hasMoved, false);
  for (const value of [f, w, await reader.battle()]) assert(!/address|pointer|flags|classLists|bytes/.test(JSON.stringify(value)));
  assert.deepEqual(await reader.battle(), [{slot: 'actor', unavailable: 'empty'}, {slot: 'comparison', unavailable: 'empty'}]);
});
test('fixture fails closed for absent eligible mounted units and never fabricates a class', async () => {
  for (const mutate of [m => m.w32(m.klass(40) + 0x28, 0), m => m.w8(m.klass(40) + 5, 0),
    m => m.w8(m.klass(41) + 0x22, 0), m => m.w8(0x0202bbf8 + 0x1b, 3),
    m => { for (let id = 1; id <= 4; id++) m.w8(m.address(id) + 0x30, 1); },
    m => { for (const id of PROMOTION_ITEMS) m.w32(0x08be222c + id * 36 + 8, 8); },
    m => { m.w32(0x08be222c + 36 + 0xc, 0x08002000); m.w8(0x08002000, 1); }]) {
    const m = memoryFixture(); mutate(m); const reader = await makePromotionReader(m.read); await assert.rejects(reader.selectFixture());
  }
});
test('fixture selection skips wrong membership but requires every table to be valid', async () => {
  const m = memoryFixture(); m.w8(0x08c97edd, 42); const reader = await makePromotionReader(m.read); assert.equal((await reader.selectFixture()).itemId, 0x64);
  m.bytes(0x08c97f21, 3).set([42, 42, 0]); await assert.rejects(reader.selectFixture());
});
test('reader rejects wrong literals, unit IDs and definition pointers without falling back', async () => {
  const a = memoryFixture(); a.w32(0x08018d30, 0); await assert.rejects(makePromotionReader(a.read));
  for (const change of [m => m.w8(m.address(3) + 0xb, 4), m => m.w32(m.address(3), 0x02000000), m => m.w32(m.address(3) + 4, m.klass(41) + 1)]) {
    const m = memoryFixture(); change(m); const r = await makePromotionReader(m.read); await assert.rejects(r.world());
  }
});
test('setup exactly preserves unrelated units, ranks, flags and metadata while logging each actual change', async () => {
  const reader = await makePromotionReader(memoryFixture().read), f = await reader.selectFixture(), original = await reader.world(), untouched = structuredClone(original);
  for (const id of ['wounded', 'full']) {
    const {before, setupChanges} = promotionSetup(original, f, id), u = before.units[2];
    assert.deepEqual(original, untouched); assert.deepEqual(before.units.filter(x => x.unitId !== 3), original.units.filter(x => x.unitId !== 3));
    assert.deepEqual([u.levelByte, u.experience, u.stats.hp], [10, 37, id === 'wounded' ? 18 : 23]);
    assert.deepEqual(u.inventory, [{itemId: 0x63, uses: 1}, {itemId: 1, uses: 30}, {itemId: 2, uses: 20}, {itemId: 0, uses: 0}, {itemId: 0, uses: 0}]);
    assert(setupChanges.every(c => c.unitId === 3 && c.before !== c.after));
    const promoted = promotionCoreProjection(u, f); assert.equal(promoted.stats.hp, u.stats.hp); assert.equal(promoted.stats.maxHp, 25);
    assert.deepEqual(promoted.weaponExperience, [71, 31, 0, 0, 0, 0, 0, 0]);
  }
});
