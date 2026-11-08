import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makePromotionReader, decodePromotionClassList, promotionListed, promotionSetup, promotionCoreProjection, assertPromotionSelectionWorld, PROMOTION_ITEMS, PROMOTION_SOURCE} from './promotion-reference.mjs';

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
  w8(0x0202bbf8 + 0xe, 12); bytes(0x0202bbf8 + 0xf, 3).set([0, 1, 0]); w8(0x0202bbf8 + 0x1b, 2);
  bytes(0x03000000, 6).set([1, 0, 2, 0, 3, 0]);
  return {read: async (a, n) => Array.from(bytes(a, n)), bytes, w8, w32, klass, address, snapshot: () => ({ram: Buffer.from(ram), iwram: Buffer.from(iwram)}), restore: s => { s.ram.copy(ram); s.iwram.copy(iwram); }};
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

import {mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {ROM_SHA1, MGBA_COMMIT} from './take-report.mjs';
import {PROMOTION_REPORT_NAME, PROMOTION_MAX_REPORT_BYTES, validatePromotionReport, serializePromotionReport, publishPromotionReport, emptyPromotionBranch} from './promotion-report.mjs';
const copy = structuredClone;
const input = (key, settleFrames = 40) => ({key, holdFrames: key === 'NONE' ? 0 : 3, settleFrames});
const ctx = id => ({activeUnitId: id, actorId: id, selectedSlot: 0, actionCode: 0, movementSpent: 0, phase: 0});
const battleEmpty = () => [{slot: 'actor', unavailable: 'empty'}, {slot: 'comparison', unavailable: 'empty'}];
function branchFixture(c, f, confirm) {
  const after = copy(c.before), u = after.units.find(u => u.unitId === f.unitId);
  if (confirm) {
    Object.assign(u, promotionCoreProjection(u, f)); u.ended = true; u.hasMoved = true;
    u.inventory.shift(); u.inventory.push({itemId: 0, uses: 0});
  }
  const inputs = [input(confirm ? 'A' : 'B'), input('NONE', 30), input('NONE', 240), input('A', 25), input('B')];
  const actor = w => copy(w.units.find(u => u.unitId === f.unitId));
  const commitContext = {...ctx(f.unitId), actionCode: confirm ? 0x17 : 0};
  const selectionWorld = copy(after); selectionWorld.units[0].hidden = true;
  return {inputs, timeline: [{frame: 0, actor: actor(c.preCommit), context: ctx(f.unitId)},
    {frame: 1, actor: actor(after), context: commitContext},
    {frame: 73, actor: actor(after), context: ctx(f.unitId)}, {frame: 313, actor: actor(after), context: ctx(f.unitId)},
    {frame: 341, actor: actor(after), context: ctx(1)}, {frame: 384, actor: actor(after), context: ctx(1)}],
    beforeBattle: battleEmpty(), firstApplicationBattle: confirm ? battleEmpty() : null, firstApplicationFrame: confirm ? 1 : null,
    after, stableAfter: copy(after), settledFrame: 73, stableFrame: 313,
    mapControl: {unitId: 1, selectionInputIndex: 3, cancelInputIndex: 4, selectionContext: ctx(1), beforeSelectionWorld: copy(after), selectionWorld, after: copy(after)}};
}
async function reportFixture() {
  const reader = await makePromotionReader(memoryFixture().read), fixture = await reader.selectFixture(), original = await reader.world();
  const r = {schemaVersion: 1, kind: 'fe7-ordinary-promotion-exploratory', status: 'complete', failureStage: null,
    capturedAt: '2026-11-08T00:00:00.000Z', sourceCommit: null,
    reference: {game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal', romSha1: ROM_SHA1},
    emulator: {version: '0.10.5', sourceCommit: MGBA_COMMIT}, provenance: {baselineSha256: 'a'.repeat(64), historicalManifestSha256: 'b'.repeat(64), source: PROMOTION_SOURCE},
    fixture, discovery: {attempts: [{menuDowns: 0, inputs: [input('A'), input('A'), input('A')], outcome: 'promotion'}], selectedMenuDowns: 0, preCommitInputs: [input('A'), input('A')]}, cases: []};
  for (const id of ['wounded', 'full']) {
    const setup = promotionSetup(original, fixture, id), c = {id, status: 'observed', failureStage: null, original: copy(original), ...setup,
      commandWorld: copy(setup.before), preCommit: copy(setup.before), commandInputs: [input('A', 25), input('A', 60)], cancel: null, cancelReplay: null, confirm: null, confirmReplay: null};
    c.commandWorld.units[2].hidden = true; c.preCommit.units[2].hidden = true;
    c.cancel = branchFixture(c, fixture, false); c.cancelReplay = copy(c.cancel); c.confirm = branchFixture(c, fixture, true); c.confirmReplay = copy(c.confirm); r.cases.push(c);
  }
  return r;
}

test('exact two-case synthetic report validates without mutation', async () => {
  const r = await reportFixture(), before = copy(r); assert.equal(validatePromotionReport(r), r); assert.deepEqual(r, before);
  assert(serializePromotionReport(r).endsWith('\n')); assert(Buffer.byteLength(serializePromotionReport(r)) < PROMOTION_MAX_REPORT_BYTES);
});
test('unknown fields and raw-data channels fail at every nested projection', async () => {
  const base = await reportFixture();
  for (const mutate of [r => r.rom = [], r => r.fixture.classLists = [], r => r.fixture.item.address = 1,
    r => r.provenance.source.text = 'source', r => r.cases[0].original.units[0].flags = 2,
    r => r.cases[0].before.units[0].stats.bytes = [], r => r.cases[0].confirm.timeline[0].context.pointer = 2,
    r => r.cases[0].confirm.beforeBattle[0].bytes = [], r => r.cases[0].confirm.mapControl.path = '/tmp',
    r => r.cases[0].setupChanges[0].offset = 8, r => r.discovery.attempts[0].log = 'text',
    r => r.cases[0].confirm.inputs[0].mask = 1, r => r.cases[0].before.rng.extra = 1,
    r => r.reference.route = 'Hector', r => r.fixture.listVariant = 'scenario3']) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});
test('setup reconstruction rejects extra writes, changed controls, ranks, and ignored metadata', async () => {
  const base = await reportFixture();
  for (const mutate of [r => r.cases[0].setupChanges.pop(), r => r.cases[0].setupChanges.reverse(),
    r => r.cases[0].setupChanges[0].unitId = 1, r => r.cases[0].setupChanges[0].after = 20,
    r => r.cases[0].before.units[0].stats.hp--, r => r.cases[0].before.units[2].weaponExperience[0]++,
    r => r.cases[0].preCommit.rng[0]++, r => r.fixture.cantoCapable = false,
    r => r.fixture.targetBonuses[0] = 0, r => r.fixture.item.unbreakable = true]) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});
test('action, cancellation, replay, timing and map-control proof cannot be omitted or fabricated by stable HP alone', async () => {
  const base = await reportFixture();
  for (const mutate of [r => r.cases[0].confirm.timeline[1].context.actionCode = 3,
    r => r.cases[0].confirm.timeline[1].context.selectedSlot = 1, r => r.cases[0].confirm.timeline[1].context.actorId = 1,
    r => r.cases[0].confirm.timeline[1].frame = 0, r => r.cases[0].confirm.timeline.pop(),
    r => r.cases[0].cancel.after.units[2].stats.hp--, r => r.cases[0].cancel.timeline[1].actor.experience++,
    r => r.cases[0].confirmReplay.after.units[2].stats.hp++, r => r.cases[0].cancelReplay.beforeBattle[0].unavailable = 'class-null',
    r => r.cases[0].confirm.stableFrame--, r => r.cases[0].confirm.mapControl = null,
    r => r.cases[0].confirm.mapControl.selectionContext.activeUnitId = 3,
    r => r.cases[0].confirm.mapControl.selectionInputIndex = 0,
    r => r.cases[0].confirm.mapControl.after.units[0].ended = true,
    r => r.cases[0].confirm.timeline[1].actor.classId = 42,
    r => r.cases[0].confirm.after.units[2].stats.maxHp += 2,
    r => r.cases[0].confirm.after.units[2].inventory[0] = {itemId: 0x63, uses: 1}]) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});
test('settled HP and ended/HAS_MOVED are retained observations, not prescribed source outcomes', async () => {
  const r = await reportFixture();
  for (const c of r.cases) for (const key of ['confirm', 'confirmReplay']) {
    const b = c[key]; for (const w of [b.after, b.stableAfter, b.mapControl.beforeSelectionWorld, b.mapControl.selectionWorld, b.mapControl.after]) { const u = w.units[2]; u.stats.hp = u.stats.maxHp; u.ended = false; u.hasMoved = false; }
    for (const e of b.timeline.slice(1)) { e.actor.stats.hp = e.actor.stats.maxHp; e.actor.ended = false; e.actor.hasMoved = false; }
  }
  validatePromotionReport(r);
});
test('partial reports enforce completed stage prerequisites and never claim successful replay', async () => {
  const r = await reportFixture(); r.status = 'partial'; r.failureStage = 'cases'; r.cases = [r.cases[0]];
  const c = r.cases[0]; c.status = 'probe-error'; c.failureStage = 'confirm-replay'; c.confirmReplay = emptyPromotionBranch(); validatePromotionReport(r);
  c.failureStage = 'cancel'; assert.throws(() => validatePromotionReport(r));
  c.failureStage = 'confirm-replay'; r.status = 'complete'; r.failureStage = null; assert.throws(() => validatePromotionReport(r));
  const early = await reportFixture(); Object.assign(early, {status: 'partial', failureStage: 'fixture', fixture: null, cases: [], discovery: {attempts: [], selectedMenuDowns: null, preCommitInputs: []}}); validatePromotionReport(early);
  early.discovery.preCommitInputs.push(input('A')); assert.throws(() => validatePromotionReport(early));
});
test('finite enums, tuples, sparse arrays and frame budgets are enforced', async () => {
  const base = await reportFixture();
  for (const mutate of [r => r.cases[0].confirm.inputs[0].key = 'RESET', r => r.cases[0].confirm.inputs[0].holdFrames = 1,
    r => r.cases[0].confirm.inputs[0].settleFrames = Infinity, r => r.cases[0].before.rng = [1, 2],
    r => r.cases[0].before.units[0].weaponExperience[0] = 256, r => delete r.cases[0].before.units[0].weaponExperience[1],
    r => r.cases[0].before.units[0].inventory[0].uses = 0, r => r.discovery.attempts[0].outcome = 'fine',
    r => r.cases[0].confirm.timeline.push(...Array(33)), r => r.cases[0].confirm.inputs.push(input('NONE', 4800), input('NONE', 4800)),
    r => r.emulator.version = '0.10.5+' + 'a'.repeat(33)]) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});
test('publisher writes one exact compact file and rejects occupied paths and symlink ancestors', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-report-')); t.after(() => rm(root, {recursive: true, force: true}));
  const r = await reportFixture(), source = join(root, 'input.json'), content = serializePromotionReport(r);
  await writeFile(source, content); const output = join(root, 'out', PROMOTION_REPORT_NAME);
  await publishPromotionReport(source, output); assert.equal(await readFile(output, 'utf8'), content); assert.deepEqual(await readdir(join(root, 'out')), [PROMOTION_REPORT_NAME]);
  await assert.rejects(publishPromotionReport(source, output)); await assert.rejects(publishPromotionReport(source, join(root, 'bad', 'raw.json')));
  await symlink(source, join(root, 'alias.json')); await assert.rejects(publishPromotionReport(join(root, 'alias.json'), join(root, 'symlink-input', PROMOTION_REPORT_NAME)));
  await mkdir(join(root, 'real')); await symlink(join(root, 'real'), join(root, 'alias')); await assert.rejects(publishPromotionReport(source, join(root, 'alias', 'new', PROMOTION_REPORT_NAME)));
  await mkdir(join(root, 'occupied')); await writeFile(join(root, 'occupied', 'extra'), 'x'); await assert.rejects(publishPromotionReport(source, join(root, 'occupied', PROMOTION_REPORT_NAME)));
});
test('exact input byte cap succeeds, one byte over fails, and compact output includes newline', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-size-')); t.after(() => rm(root, {recursive: true, force: true}));
  const r = await reportFixture(), content = serializePromotionReport(r), source = join(root, 'input.json');
  assert.equal(PROMOTION_MAX_REPORT_BYTES, 262144);
  const atCap = content + ' '.repeat(PROMOTION_MAX_REPORT_BYTES - Buffer.byteLength(content));
  await writeFile(source, atCap); await publishPromotionReport(source, join(root, 'exact', PROMOTION_REPORT_NAME));
  assert.equal(await readFile(join(root, 'exact', PROMOTION_REPORT_NAME), 'utf8'), content);
  await writeFile(source, atCap + ' '); await assert.rejects(publishPromotionReport(source, join(root, 'over', PROMOTION_REPORT_NAME)));
  const huge = copy(r); huge.cases[0].confirm.timeline = Array(1000).fill(huge.cases[0].confirm.timeline[0]); assert.throws(() => serializePromotionReport(huge), /byte cap/);
});

import {createPromotionReport, runPromotionObservation} from './observe-fe7-promotion.mjs';
async function syntheticSession(options = {}) {
  const m = memoryFixture(); if (options.noMounted) m.w32(m.klass(40) + 0x28, 0);
  const reader = await makePromotionReader(m.read);
  let mode = 'map', held = 0, actor = 0, animation = 0, promoted = false, loads = 0, frameCount = 0, writes = 0, promotionAt = 0;
  const saves = new Map(), masks = {A: 1, B: 2, RIGHT: 16, LEFT: 32, UP: 64, DOWN: 128};
  const cursor = () => [m.bytes(0x0202bbcc, 2).readInt16LE(), m.bytes(0x0202bbce, 2).readInt16LE()];
  const save = name => saves.set(name, {memory: m.snapshot(), mode, held, actor, animation, promoted, frameCount, promotionAt});
  save('observed-baseline');
  const ref = {
    read: m.read,
    write8: async (a, v) => { writes++; m.w8(a, v); },
    save: async name => { save(name); },
    load: async name => { const s = saves.get(name); assert(s); m.restore(s.memory); ({mode, held, actor, animation, promoted, frameCount, promotionAt} = s); if (name === 'promotion-confirm') loads++; },
    frames: async (count, mask = 0) => {
      for (let n = 0; n < count; n++) {
        frameCount++;
        if (options.unstablePulse && promoted) {
          const delta = frameCount - promotionAt;
          if (delta === 4900 || delta === 5000) m.w8(m.address(actor) + 0x13, m.bytes(m.address(actor) + 0x13, 1)[0] + (delta === 4900 ? -1 : 1));
        }
        if (animation > 0) { animation++; if (animation > 60) { animation = 0; mode = 'map'; m.w8(0x0203a85c + 0x11, 0); if (options.noOpWitness) { m.w32(0x0202be80, m.address(1)); m.w8(0x0203a85c + 0xc, 1); } } }
        if (mask && !held) {
          const [x, y] = cursor();
          if ([16, 32, 64, 128].includes(mask)) {
            if (mode === 'map') { m.bytes(0x0202bbcc, 2).writeInt16LE(x + (mask === 16 ? 1 : mask === 32 ? -1 : 0)); m.bytes(0x0202bbce, 2).writeInt16LE(y + (mask === 128 ? 1 : mask === 64 ? -1 : 0)); }
          } else if (mask === 2) { if (options.cancelMutates && mode === 'use') m.w8(m.address(actor) + 0x13, m.bytes(m.address(actor) + 0x13, 1)[0] - 1); if (actor) m.w8(m.address(actor) + 0xc, m.bytes(m.address(actor) + 0xc, 1)[0] & ~1); mode = 'map'; m.w8(0x0203a85c + 0x11, 0); }
          else if (mask === 1 && mode === 'map') {
            const id = [1, 2, 3, 4].find(id => m.bytes(m.address(id) + 0x10, 1)[0] === x && m.bytes(m.address(id) + 0x11, 1)[0] === y && !(m.bytes(m.address(id) + 0xc, 1)[0] & 2));
            if (id && !((options.noMapControl || options.noOpWitness) && promoted && id !== 3)) {
              actor = id; mode = 'selected'; m.w8(m.address(id) + 0xc, m.bytes(m.address(id) + 0xc, 1)[0] | 1); m.w32(0x0202be80, m.address(id)); m.w8(0x0203a85c + 0xc, id); m.w8(0x0203a85c + 0x11, 0);
            }
          } else if (mask === 1 && mode === 'selected') mode = 'command';
          else if (mask === 1 && mode === 'command') mode = 'items';
          else if (mask === 1 && mode === 'items') mode = 'use';
          else if (mask === 1 && mode === 'use') {
            const a = m.address(actor); m.w32(a + 4, m.klass(41)); m.w8(a + 8, 1); m.w8(a + 9, 0);
            for (const [offset, gain] of [[0x12, 2], [0x14, 1], [0x15, 1], [0x16, 1], [0x17, 1], [0x18, 1]]) m.w8(a + offset, m.bytes(a + offset, 1)[0] + gain);
            m.bytes(a + 0x28, 8).set([71, 31, 0, 0, 0, 0, 0, 0]); const items = Buffer.from(m.bytes(a + 0x20, 8)); m.bytes(a + 0x1e, 8).set(items); m.bytes(a + 0x26, 2).fill(0);
            m.w8(a + 0xc, 0x42); m.w8(0x0203a85c + 0x11, options.wrongIdentity ? 3 : 0x17);
            if (options.replayDrift && loads % 4 === 0) m.w8(a + 0x13, m.bytes(a + 0x13, 1)[0] - 1);
            mode = 'animation'; animation = 1; promoted = true; promotionAt = frameCount;
          }
        }
        held = mask;
      }
    },
    press: async (key, settle, duration) => { await ref.frames(duration, masks[key]); await ref.frames(settle); }
  };
  return {ref, reader, writes: () => writes, frames: () => frameCount};
}
const newReport = () => createPromotionReport({baselineSha256: 'a'.repeat(64), historicalManifestSha256: 'b'.repeat(64), emulatorVersion: '0.10.5'});

test('synthetic normal-input orchestration completes two cases, both replay branches, and map-control proof', async () => {
  const session = await syntheticSession(), {ref, reader} = session, r = newReport(); await runPromotionObservation(ref, r, reader);
  assert.equal(r.status, 'complete', JSON.stringify(r.cases.map(c => [c.id, c.failureStage]))); validatePromotionReport(r);
  assert.equal(session.writes(), r.cases.flatMap(c => c.setupChanges).reduce((n, c) => n + (c.field.startsWith('inventory') ? 2 : 1), 0));
  assert.equal(r.discovery.attempts.length, 1); assert.equal(r.discovery.preCommitInputs.length, 2);
  for (const c of r.cases) {
    assert.deepEqual(c.cancel, c.cancelReplay); assert.deepEqual(c.confirm, c.confirmReplay);
    assert.deepEqual(c.cancel.after, c.before); assert.equal(c.commandWorld.units[2].hidden, true); assert.equal(c.preCommit.units[2].hidden, true); assert.equal(c.cancel.after.units[2].hidden, false); assert.equal(c.confirm.after.units[2].stats.hp, c.before.units[2].stats.hp);
    assert.equal(c.confirm.stableFrame - c.confirm.settledFrame, 240);
    assert(c.confirm.timeline.some(e => e.context.actionCode === 0x17));
    assert.equal(c.confirm.mapControl.unitId, 1);
  }
  assert(Buffer.byteLength(serializePromotionReport(r)) <= PROMOTION_MAX_REPORT_BYTES);
});
test('no eligible mounted fixture produces a valid bounded partial without writes or input execution', async () => {
  const s = await syntheticSession({noMounted: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.failureStage, 'fixture'); assert.equal(r.fixture, null); assert.equal(s.writes(), 0); assert.equal(s.frames(), 0); validatePromotionReport(r);
});
test('synthetic failed map-control witness stays partial with the exact finite capture stage', async () => {
  const s = await syntheticSession({noMapControl: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial'); assert(r.cases.every(c => c.failureStage === 'confirm'));
  assert(r.cases.every(c => c.confirm.after && c.confirm.stableAfter && c.confirm.mapControl === null)); validatePromotionReport(r);
});
test('synthetic replay drift is preserved as incomplete rather than overwritten or accepted', async () => {
  const s = await syntheticSession({replayDrift: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial'); assert(r.cases.every(c => c.failureStage === 'confirm-replay'));
  assert(r.cases.every(c => c.confirm.after.units[2].stats.hp !== c.confirmReplay.after.units[2].stats.hp)); validatePromotionReport(r);
});

test('active globals may be source-backed IWRAM without exposing their address', async () => {
  const m = memoryFixture(); for (const a of [0x08021938, 0x080218d0]) m.w32(a, 0x03004690);
  m.w32(0x03004690, m.address(3)); m.w8(0x0203a868, 3);
  const r = await makePromotionReader(m.read); assert.equal((await r.context()).activeUnitId, 3); assert.equal((await r.selectFixture()).unitId, 3);
});
test('stability needs an actual240-frame no-input interval and both cases share the original baseline', async () => {
  const base = await reportFixture();
  for (const mutate of [r => r.cases[0].confirm.inputs[2] = input('B', 237),
    r => r.cases[0].confirm.settledFrame--,
    r => { const c = r.cases[0]; c.status = 'probe-error'; c.failureStage = 'baseline'; r.status = 'partial'; r.failureStage = 'cases'; },
    r => r.cases[1].original.rng[0]++]) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});

test('normal input discovery rejects a class change lacking the source item-action identity', async () => {
  const s = await syntheticSession({wrongIdentity: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial'); assert.equal(r.discovery.selectedMenuDowns, null); assert.equal(r.discovery.attempts.length, 8);
  assert(r.discovery.attempts.every(a => a.outcome === 'other-effect')); assert.equal(r.cases[0].failureStage, 'pre-commit'); validatePromotionReport(r);
});
test('a mutating cancellation remains an explicit failed branch and prevents confirmation', async () => {
  const s = await syntheticSession({cancelMutates: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial'); assert(r.cases.every(c => c.failureStage === 'cancel' && c.confirm === null));
  assert(r.cases.every(c => c.cancel.after.units[2].stats.hp !== c.preCommit.units[2].stats.hp)); validatePromotionReport(r);
});
test('observer code has no isolated calls, raw capture/export or save-game route', async () => {
  const source = await readFile(new URL('./observe-fe7-promotion.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\bref\.(?:call|capture|send)\s*\(/);
  assert.doesNotMatch(source, /export-save|import-save/);
  assert.equal((source.match(/\bref\.write8\s*\(/g) ?? []).length, 1);
});

test('review regression: a first promotion after the claimed stable interval is rejected', async () => {
  const r = await reportFixture();
  for (const key of ['confirm', 'confirmReplay']) r.cases[0][key].timeline[1].frame = 320;
  assert.throws(() => validatePromotionReport(r));
});

test('review chronology reconciles every claimed boundary and rejects hidden interval reversions', async () => {
  const base = await reportFixture();
  for (const mutate of [
    b => { const pulse = copy(b.timeline[2]); pulse.frame = 100; pulse.actor.stats.hp--; const restore = copy(b.timeline[2]); restore.frame = 200; b.timeline.splice(3, 0, pulse, restore); },
    b => { b.timeline = b.timeline.filter(e => e.frame !== b.settledFrame); },
    b => { b.timeline.find(e => e.frame === b.stableFrame).actor.stats.hp--; },
    b => { b.mapControl.selectionContext.selectedSlot = 1; },
    b => { b.firstApplicationFrame = 2; },
    b => { const late = copy(b.timeline[4]); late.frame = 350; late.actor.experience = 1; b.timeline.splice(5, 0, late); }
  ]) {
    const r = copy(base); for (const k of ['confirm', 'confirmReplay']) mutate(r.cases[0][k]);
    assert.throws(() => validatePromotionReport(r));
  }
});
test('selection permits only the selected unit visibility difference and cancellation must restore it', async () => {
  const base = await reportFixture(), c = base.cases[0];
  assertPromotionSelectionWorld(c.commandWorld, c.before, 3); assertPromotionSelectionWorld(c.preCommit, c.before, 3);
  assert.equal(c.preCommit.units[2].hidden, true); assert.equal(c.cancel.after.units[2].hidden, false);
  for (const mutate of [r => r.cases[0].commandWorld.units[0].hidden = true,
    r => r.cases[0].preCommit.units[2].hasMoved = true,
    r => r.cases[0].confirm.mapControl.selectionWorld.units[2].hidden = true,
    r => { for (const key of ['cancel', 'cancelReplay']) { const b = r.cases[0][key]; for (const w of [b.after, b.stableAfter, b.mapControl.beforeSelectionWorld, b.mapControl.selectionWorld, b.mapControl.after]) w.units[2].hidden = true; for (const e of b.timeline) e.actor.hidden = true; } }]) {
    const r = copy(base); mutate(r); assert.throws(() => validatePromotionReport(r));
  }
});
test('an actual synthetic change-and-revert during stability remains a valid partial, not a stable claim', async () => {
  const s = await syntheticSession({unstablePulse: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial');
  for (const c of r.cases) {
    assert.equal(c.failureStage, 'confirm'); assert(c.confirm.after); assert.equal(c.confirm.stableAfter, null); assert.equal(c.confirm.stableFrame, null);
    assert(c.confirm.timeline.some(e => e.frame > c.confirm.settledFrame && e.actor.stats.hp !== c.confirm.after.units[2].stats.hp));
  }
  validatePromotionReport(r);
});

import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const publisherPath = fileURLToPath(new URL('./promotion-report.mjs', import.meta.url));
const observerPath = fileURLToPath(new URL('./observe-fe7-promotion.mjs', import.meta.url));
const SENTINEL = 'RAW_SENTINEL_PROMOTION_REJECTED_CONTENT';
test('review security: publisher rejects input alias/../ traversal', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-input-traversal-')); t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(join(root, 'trusted')); await mkdir(join(root, 'outside', 'nested'), {recursive: true});
  await symlink(join(root, 'outside', 'nested'), join(root, 'trusted', 'alias'));
  const content = serializePromotionReport(await reportFixture());
  await writeFile(join(root, 'trusted', 'input.json'), content); await writeFile(join(root, 'outside', 'input.json'), content);
  await assert.rejects(publishPromotionReport(`${root}/trusted/alias/../input.json`, join(root, 'result', PROMOTION_REPORT_NAME)));
});
test('review security: publisher rejects output alias/../ traversal', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-output-traversal-')); t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(join(root, 'trusted')); await mkdir(join(root, 'outside', 'nested'), {recursive: true});
  await symlink(join(root, 'outside', 'nested'), join(root, 'trusted', 'alias'));
  const source = join(root, 'input.json'); await writeFile(source, serializePromotionReport(await reportFixture()));
  await assert.rejects(publishPromotionReport(source, `${root}/trusted/alias/../result/${PROMOTION_REPORT_NAME}`));
});
test('review security: publisher CLI never echoes rejected fields or malformed JSON', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-cli-')); t.after(() => rm(root, {recursive: true, force: true}));
  const r = await reportFixture(); r.reference.rawSource = SENTINEL;
  for (const [index, content] of [JSON.stringify(r), `{"rawSource":"${SENTINEL}",}`].entries()) {
    const source = join(root, `input-${index}.json`); await writeFile(source, content);
    const child = spawnSync(process.execPath, [publisherPath, source, join(root, `out-${index}`, PROMOTION_REPORT_NAME)], {encoding: 'utf8'});
    assert.notEqual(child.status, 0); assert.doesNotMatch(child.stdout + child.stderr, new RegExp(SENTINEL));
    assert.equal(child.stderr, 'Promotion report publication failed. No unvalidated report was published.\n');
  }
});
test('review security: observer CLI preflight never echoes rejected reference content', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-observer-cli-')); t.after(() => rm(root, {recursive: true, force: true}));
  await mkdir(join(root, '.local-reference/fe7-us/states'), {recursive: true}); await mkdir(join(root, 'docs/reference'), {recursive: true});
  await writeFile(join(root, '.local-reference/fe7-us/states/observed-baseline.state'), 'synthetic placeholder, never loaded');
  const r = await reportFixture(); r.reference.rawSource = SENTINEL;
  for (const content of [JSON.stringify({reference: r.reference}), `{"rawSource":"${SENTINEL}",}`]) {
    await writeFile(join(root, 'docs/reference/fe7-us-observations.json'), content);
    const child = spawnSync(process.execPath, [observerPath], {cwd: root, encoding: 'utf8'});
    assert.notEqual(child.status, 0); assert.doesNotMatch(child.stdout + child.stderr, new RegExp(SENTINEL));
    assert.equal(child.stderr, 'Promotion capture failed. No unvalidated report was published.\n');
  }
});

test('observer CLI serialization failure uses the same finite nonzero boundary without rejected payloads', async () => {
  const r = await reportFixture(); r.reference.rawSource = SENTINEL;
  const script = `import {readFileSync} from 'node:fs';\nimport {runPromotionCli} from ${JSON.stringify(new URL('./observe-fe7-promotion.mjs', import.meta.url).href)};\nimport {serializePromotionReport} from ${JSON.stringify(new URL('./promotion-report.mjs', import.meta.url).href)};\nawait runPromotionCli(async () => { serializePromotionReport(JSON.parse(readFileSync(0, 'utf8'))); });`;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], {encoding: 'utf8', input: JSON.stringify(r)});
  assert.equal(child.status, 1); assert.equal(child.stdout, ''); assert.doesNotMatch(child.stderr, new RegExp(SENTINEL));
  assert.equal(child.stderr, 'Promotion capture failed. No unvalidated report was published.\n');
});
test('finite CLI boundaries preserve valid bounded partial report publication', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-partial-cli-')); t.after(() => rm(root, {recursive: true, force: true}));
  const source = join(root, 'partial.json'), output = join(root, 'out', PROMOTION_REPORT_NAME), partial = newReport();
  const script = `import {writeFile} from 'node:fs/promises';\nimport {runPromotionCli} from ${JSON.stringify(new URL('./observe-fe7-promotion.mjs', import.meta.url).href)};\nimport {serializePromotionReport} from ${JSON.stringify(new URL('./promotion-report.mjs', import.meta.url).href)};\nawait runPromotionCli(async () => { await writeFile(process.argv[2], serializePromotionReport(JSON.parse(process.argv[1]))); process.exitCode = 1; });`;
  const capture = spawnSync(process.execPath, ['--input-type=module', '-e', script, JSON.stringify(partial), source], {encoding: 'utf8'});
  assert.equal(capture.status, 1); assert.equal(capture.stderr, ''); assert.equal(await readFile(source, 'utf8'), serializePromotionReport(partial));
  const publish = spawnSync(process.execPath, [publisherPath, source, output], {encoding: 'utf8'});
  assert.equal(publish.status, 0); assert.equal(publish.stderr, ''); assert.equal(await readFile(output, 'utf8'), serializePromotionReport(partial));
});
test('publisher uses one canonical path for checks and I/O and accepts harmless dot components', async t => {
  const root = await mkdtemp(join(tmpdir(), 'promotion-canonical-')); t.after(() => rm(root, {recursive: true, force: true}));
  const content = serializePromotionReport(await reportFixture()); await writeFile(join(root, 'input.json'), content);
  await publishPromotionReport(`${root}/./input.json`, `${root}/./out/${PROMOTION_REPORT_NAME}`);
  assert.equal(await readFile(join(root, 'out', PROMOTION_REPORT_NAME), 'utf8'), content);
});

test('review witness regression: stale ally context and no-op A/B do not prove returned map control', async () => {
  const r = await reportFixture();
  for (const key of ['confirm', 'confirmReplay']) {
    const b = r.cases[0][key]; b.mapControl.selectionWorld.units[0].hidden = false;
    for (const frame of [73, 313]) b.timeline.find(e => e.frame === frame).context = ctx(1);
  }
  assert.throws(() => validatePromotionReport(r));
});

test('control witness requires immediate false-to-true visibility and exact B restoration', async () => {
  const base = await reportFixture();
  for (const mutate of [
    b => { b.mapControl.beforeSelectionWorld.units[0].hidden = true; },
    b => { b.mapControl.selectionWorld.units[0].hidden = false; },
    b => { b.mapControl.after.units[0].hidden = true; },
    b => { b.mapControl.beforeSelectionWorld.units[0].stats.hp--; },
    b => { b.timeline = b.timeline.filter(e => e.frame !== 313); }
  ]) {
    const r = copy(base); for (const key of ['confirm', 'confirmReplay']) mutate(r.cases[0][key]);
    assert.throws(() => validatePromotionReport(r));
  }
});
test('a stale active pointer is not proof, but a fresh HIDDEN transition still proves selection', async () => {
  const r = await reportFixture();
  for (const key of ['confirm', 'confirmReplay']) {
    const b = r.cases[0][key];
    for (const frame of [73, 313]) b.timeline.find(e => e.frame === frame).context = ctx(1);
    assert.equal(b.mapControl.beforeSelectionWorld.units[0].hidden, false);
    assert.equal(b.mapControl.selectionWorld.units[0].hidden, true);
    assert.equal(b.mapControl.after.units[0].hidden, false);
  }
  validatePromotionReport(r);
});
test('synthetic stale-pointer no-op selection cannot complete the map-control witness', async () => {
  const s = await syntheticSession({noOpWitness: true}), r = newReport(); await runPromotionObservation(s.ref, r, s.reader);
  assert.equal(r.status, 'partial');
  for (const c of r.cases) {
    assert.equal(c.failureStage, 'confirm'); assert(c.confirm.stableAfter); assert.equal(c.confirm.mapControl, null);
    assert(c.confirm.timeline.some(e => e.frame >= c.confirm.stableFrame && e.context.activeUnitId === 1));
    assert.equal(c.confirm.stableAfter.units[0].hidden, false);
  }
  validatePromotionReport(r);
});

// Accepted private CI data, not another synthetic memory/session fixture.
async function actualPromotionReport() {
  const bytes = await readFile(new URL('../../docs/reference/fe7-promotion-accepted-observations.json', import.meta.url));
  const {createHash} = await import('node:crypto');
  assert.equal(bytes.length, 154046);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '37e3ccfbf7ca5bf822c935fb307e75755e99ea4f83bf77c75acbcdbe5aa40d93');
  const r = JSON.parse(bytes); validatePromotionReport(r);
  assert.equal(serializePromotionReport(r), bytes.toString('utf8'));
  assert.equal(r.sourceCommit, 'c2afbe058e961e27c365dbe566ffc345ec87c062');
  assert.equal(r.status, 'complete'); assert.equal(r.failureStage, null);
  return r;
}
test('actual private promotion artifact preserves both HP cases, one application, consumption and exact replay', async () => {
  const r = await actualPromotionReport(), get = w => w.units.find(u => u.unitId === 3);
  assert.deepEqual([r.fixture.unitId, r.fixture.classId, r.fixture.linkedClassId, r.fixture.itemId, r.fixture.scenario], [3, 40, 42, 100, 2]);
  for (const [index, c] of r.cases.entries()) {
    const before = get(c.before), after = get(c.confirm.after);
    assert.equal(c.status, 'observed'); assert.deepEqual(c.cancel.after, c.before);
    assert.deepEqual(c.cancel, c.cancelReplay); assert.deepEqual(c.confirm, c.confirmReplay);
    assert.deepEqual([before.stats.hp, after.stats.hp, before.stats.maxHp, after.stats.maxHp], [index ? 23 : 18, index ? 23 : 18, 23, 25]);
    assert.deepEqual([after.classId, after.levelByte, after.experience], [42, 1, 0]);
    assert.deepEqual(after.stats, {maxHp: 25, hp: index ? 23 : 18, power: 8, skill: 6, speed: 8, defense: 9, resistance: 1, luck: 3});
    assert.deepEqual(before.weaponExperience, [31, 31, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(after.weaponExperience, [61, 61, 1, 0, 0, 0, 0, 0]);
    assert.deepEqual(after.inventory, [{itemId: 1, uses: 46}, {itemId: 28, uses: 20}, ...Array.from({length: 3}, () => ({itemId: 0, uses: 0}))]);
    assert.deepEqual([after.ended, after.hasMoved, after.hidden], [true, true, false]);
    assert.deepEqual(c.confirm.after.rng, c.before.rng);
  }
});
test('actual promotion separates sampled real-unit mutation, battle copies and later action completion', async () => {
  const r = await actualPromotionReport();
  for (const c of r.cases) {
    const b = c.confirm, at = n => b.timeline.find(e => e.frame === n);
    assert.equal(at(1).context.actionCode, 0x17); assert.equal(b.firstApplicationFrame, 5);
    assert.deepEqual([at(5).actor.classId, at(5).actor.ended, at(5).actor.hasMoved, at(5).actor.hidden], [42, false, true, true]);
    assert.equal(at(5).actor.inventory[0].itemId, 1);
    assert.deepEqual(b.firstApplicationBattle.map(u => [u.classId, u.inventory[0].itemId]), [[42, 100], [40, 100]]);
    assert.deepEqual([at(1255).actor.ended, at(1255).actor.hasMoved, at(1255).actor.hidden], [true, true, false]);
    assert.deepEqual([b.settledFrame, b.stableFrame], [4803, 5043]);
    const m = b.mapControl, control = w => w.units.find(u => u.unitId === m.unitId);
    assert.equal(m.unitId, 1);
    assert.deepEqual([control(m.beforeSelectionWorld).hidden, control(m.selectionWorld).hidden, control(m.after).hidden], [false, true, false]);
    assert.deepEqual(m.after, b.stableAfter);
  }
});
