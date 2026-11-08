import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir, readdir, lstat} from 'node:fs/promises';
import {basename, dirname, parse, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ROM_SHA1, MGBA_COMMIT} from './take-report.mjs';
import {PROMOTION_SOURCE, PROMOTION_ITEMS, PROMOTION_UNITS, PROMOTION_CASES, PROMOTION_STAT_KEYS, promotionSetup, promotionCoreProjection, assertPromotionSelectionWorld, assertPromotionControlSelectionWorld} from './promotion-reference.mjs';
export const PROMOTION_REPORT_NAME = 'fe7-promotion-observations.json';
export const PROMOTION_MAX_REPORT_BYTES = 262144;
export const PROMOTION_CASE_STAGES = Object.freeze(['baseline', 'original', 'setup', 'before', 'command', 'pre-commit', 'cancel', 'cancel-replay', 'confirm', 'confirm-replay', 'proof']);
export const PROMOTION_ROOT_STAGES = Object.freeze(['baseline', 'reader', 'fixture', 'discovery', 'cases']);
export const PROMOTION_OUTCOMES = Object.freeze(['pending', 'no-promotion', 'other-effect', 'phase-change', 'promotion']);
const exact = (v, keys) => { assert(v && typeof v === 'object' && !Array.isArray(v) && !Buffer.isBuffer(v)); assert.deepEqual(Object.keys(v).sort(), [...keys].sort()); };
const int = (v, lo = 0, hi = 255) => assert(Number.isInteger(v) && v >= lo && v <= hi);
const bool = v => assert.equal(typeof v, 'boolean');
const hash = (v, n = 64) => assert(typeof v === 'string' && new RegExp(`^[a-f0-9]{${n}}$`).test(v));
const array = (a, max, fn, length = null) => { assert(Array.isArray(a) && a.length <= max && (length === null || a.length === length)); assert.deepEqual(Object.keys(a), Array.from({length: a.length}, (_, i) => String(i))); for (let i = 0; i < a.length; i++) fn(a[i], i); };
const vector = (v, n, hi = 255) => array(v, n, x => int(x, 0, hi), n);
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const get = (world, id) => world.units.find(u => u.unitId === id);
const STATS = ['maxHp', 'power', 'skill', 'speed', 'defense', 'resistance', 'luck'];
const UNIT_KEYS = ['unitId', 'characterId', 'classId', 'x', 'y', 'levelByte', 'experience', 'stats', 'weaponExperience', 'inventory', 'ended', 'hasMoved', 'dead', 'hidden', 'carrying', 'carried', 'rescue', 'status', 'statusTurns'];
const RESOURCE_KEYS = ['unitId', 'characterId', 'classId', 'x', 'y', 'levelByte', 'experience', 'stats', 'weaponExperience', 'inventory', 'ended', 'hasMoved', 'dead', 'carrying', 'carried', 'rescue', 'status', 'statusTurns'];
function inventory(value) { array(value, 5, i => { exact(i, ['itemId', 'uses']); int(i.itemId); int(i.uses); assert.equal(i.itemId === 0, i.uses === 0); }, 5); }
function stats(value) { exact(value, PROMOTION_STAT_KEYS); Object.values(value).forEach(v => int(v, 0, 127)); }
export function validatePromotionUnit(u) {
  exact(u, UNIT_KEYS); for (const key of ['unitId', 'characterId', 'classId']) int(u[key], 1);
  for (const key of ['x', 'y', 'levelByte', 'experience', 'rescue']) int(u[key]);
  for (const key of ['ended', 'hasMoved', 'dead', 'hidden', 'carrying', 'carried']) bool(u[key]);
  int(u.status, 0, 15); int(u.statusTurns, 0, 15); stats(u.stats); vector(u.weaponExperience, 8); inventory(u.inventory);
}
export function validatePromotionWorld(w) {
  exact(w, ['units', 'phase', 'turn', 'scenario', 'rng']);
  array(w.units, 4, (u, i) => { validatePromotionUnit(u); assert.equal(u.unitId, PROMOTION_UNITS[i]); }, 4);
  assert([0, 0x40, 0x80].includes(w.phase)); int(w.turn, 0, 65535); int(w.scenario); vector(w.rng, 3, 65535);
}
function context(c) { exact(c, ['activeUnitId', 'actorId', 'selectedSlot', 'actionCode', 'movementSpent', 'phase']); Object.values(c).forEach(v => int(v)); assert([0, 0x40, 0x80].includes(c.phase)); }
function battle(b) {
  array(b, 2, (u, i) => {
    assert(u && u.slot === ['actor', 'comparison'][i]);
    if (Object.hasOwn(u, 'unavailable')) { exact(u, ['slot', 'unavailable']); assert(['empty', 'class-null'].includes(u.unavailable)); return; }
    exact(u, ['slot', 'unitId', 'characterId', 'classId', 'levelByte', 'experience', 'stats', 'weaponExperience', 'inventory']);
    for (const k of ['unitId', 'characterId', 'classId']) int(u[k], 1);
    int(u.levelByte); int(u.experience); stats(u.stats); vector(u.weaponExperience, 8); inventory(u.inventory);
  }, 2);
}
export function validatePromotionFixture(f) {
  exact(f, ['unitId', 'characterId', 'classId', 'linkedClassId', 'scenario', 'itemId', 'listVariant', 'classListed', 'cantoCapable', 'movementAllowance', 'targetBonuses', 'targetCaps', 'oldClassBase', 'targetClassBase', 'item']);
  assert(PROMOTION_UNITS.includes(f.unitId)); for (const k of ['characterId', 'classId', 'linkedClassId']) int(f[k], 1);
  assert.notEqual(f.characterId, 0xcd); assert.notEqual(f.classId, f.linkedClassId); assert(PROMOTION_ITEMS.includes(f.itemId));
  assert.equal(f.scenario, 2); assert.equal(f.listVariant, 'default'); assert.equal(f.classListed, true); assert.equal(f.cantoCapable, true); int(f.movementAllowance, 1, 127);
  vector(f.targetBonuses, 6, 127); vector(f.targetCaps, 6, 127); vector(f.oldClassBase, 8); vector(f.targetClassBase, 8);
  exact(f.item, ['kind', 'effect', 'maxUses', 'weapon', 'unbreakable', 'retainedHpBonusesZero']); int(f.item.kind); assert(![4, 12].includes(f.item.kind)); int(f.item.effect, 1); int(f.item.maxUses, 1);
  assert.equal(f.item.weapon, false); assert.equal(f.item.unbreakable, false); assert.equal(f.item.retainedHpBonusesZero, true);
}
export function validatePromotionInput(i) {
  exact(i, ['key', 'holdFrames', 'settleFrames']); assert(['A', 'B', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'NONE'].includes(i.key));
  assert.equal(i.holdFrames, i.key === 'NONE' ? 0 : 3); int(i.settleFrames, 1, 4800);
}
function inputs(a, max = 64) { array(a, max, validatePromotionInput); assert(a.reduce((n, i) => n + i.holdFrames + i.settleFrames, 0) <= 6000); }
function validateDiscovery(d, complete) {
  exact(d, ['attempts', 'selectedMenuDowns', 'preCommitInputs']);
  array(d.attempts, 8, (a, i) => {
    exact(a, ['menuDowns', 'inputs', 'outcome']); assert.equal(a.menuDowns, i); inputs(a.inputs, 11); assert(PROMOTION_OUTCOMES.includes(a.outcome));
    for (let j = 0; j < a.inputs.length; j++) assert.equal(a.inputs[j].key, j < i ? 'DOWN' : 'A');
    assert(a.inputs.length <= i + 4);
    if (a.outcome === 'promotion') assert(a.inputs.length > i);
    if (a.outcome === 'pending') assert(!complete && i === d.attempts.length - 1);
  });
  inputs(d.preCommitInputs, 10);
  if (d.selectedMenuDowns === null) { assert(!complete); assert.equal(d.preCommitInputs.length, 0); assert(!d.attempts.some(a => a.outcome === 'promotion')); }
  else {
    int(d.selectedMenuDowns, 0, 7); assert.equal(d.attempts.length, d.selectedMenuDowns + 1);
    const selected = d.attempts.at(-1); assert.equal(selected.outcome, 'promotion');
    assert.deepEqual(d.preCommitInputs, selected.inputs.slice(0, -1));
    assert(d.attempts.slice(0, -1).every(a => a.outcome !== 'promotion' && a.outcome !== 'pending'));
  }
}
const BRANCH_KEYS = ['inputs', 'timeline', 'beforeBattle', 'firstApplicationBattle', 'firstApplicationFrame', 'after', 'stableAfter', 'settledFrame', 'stableFrame', 'mapControl'];
export function emptyPromotionBranch() { return {inputs: [], timeline: [], beforeBattle: null, firstApplicationBattle: null, firstApplicationFrame: null, after: null, stableAfter: null, settledFrame: null, stableFrame: null, mapControl: null}; }
export function validatePromotionBranch(b, c, f, mode, complete = true) {
  exact(b, BRANCH_KEYS); inputs(b.inputs);
  const total = b.inputs.reduce((n, i) => n + i.holdFrames + i.settleFrames, 0);
  let previous = -1;
  array(b.timeline, 32, e => { exact(e, ['frame', 'actor', 'context']); int(e.frame, 0, total); assert(e.frame > previous); previous = e.frame;
    validatePromotionUnit(e.actor); assert.equal(e.actor.unitId, f.unitId); context(e.context); });
  if (b.timeline.length) { assert.equal(b.timeline[0].frame, 0); assert.deepEqual(b.timeline[0].actor, get(c.preCommit, f.unitId)); }
  for (const k of ['beforeBattle', 'firstApplicationBattle']) if (b[k] !== null) battle(b[k]);
  for (const k of ['after', 'stableAfter']) if (b[k] !== null) validatePromotionWorld(b[k]);
  for (const k of ['firstApplicationFrame', 'settledFrame', 'stableFrame']) if (b[k] !== null) int(b[k], 0, total);
  assert.equal(b.firstApplicationBattle === null, b.firstApplicationFrame === null);
  assert.equal(b.after === null, b.settledFrame === null); assert.equal(b.stableAfter === null, b.stableFrame === null);
  if (b.stableAfter !== null) { assert(b.after); assert.equal(b.stableFrame - b.settledFrame, 240); assert.deepEqual(b.stableAfter, b.after); }
  if (mode === 'cancel') { assert.equal(b.firstApplicationBattle, null); assert.equal(b.firstApplicationFrame, null); assert(b.inputs.slice(0, b.mapControl?.selectionInputIndex ?? b.inputs.length).every(i => ['B', 'NONE', 'LEFT', 'RIGHT', 'UP', 'DOWN'].includes(i.key))); }
  if (b.mapControl !== null) {
    const m = b.mapControl; exact(m, ['unitId', 'selectionInputIndex', 'cancelInputIndex', 'selectionContext', 'beforeSelectionWorld', 'selectionWorld', 'after']);
    assert(PROMOTION_UNITS.includes(m.unitId) && m.unitId !== f.unitId); assert(b.stableAfter);
    int(m.selectionInputIndex, 0, b.inputs.length - 1); int(m.cancelInputIndex, m.selectionInputIndex + 1, b.inputs.length - 1);
    assert.equal(b.inputs[m.selectionInputIndex].key, 'A'); assert.equal(b.inputs[m.cancelInputIndex].key, 'B');
    assert(b.inputs.slice(m.selectionInputIndex + 1).every(i => i.key === 'B'));
    assert.equal(m.cancelInputIndex, b.inputs.length - 1);
    const startFrame = b.inputs.slice(0, m.selectionInputIndex).reduce((n, i) => n + i.holdFrames + i.settleFrames, 0); assert(startFrame >= b.stableFrame);
    context(m.selectionContext); assert.equal(m.selectionContext.activeUnitId, m.unitId); assert.equal(m.selectionContext.actorId, m.unitId); assert.equal(m.selectionContext.phase, 0); assert.equal(m.selectionContext.movementSpent, 0); assert.equal(m.selectionContext.actionCode, 0);
    validatePromotionWorld(m.beforeSelectionWorld); assert.deepEqual(m.beforeSelectionWorld, b.stableAfter);
    validatePromotionWorld(m.selectionWorld); assertPromotionControlSelectionWorld(m.selectionWorld, m.beforeSelectionWorld, m.unitId);
    validatePromotionWorld(m.after); assert.deepEqual(m.after, b.stableAfter); assert(!get(b.stableAfter, m.unitId).ended);
  }
  // Boundary snapshots are real samples, not labels that may contradict the
  // compressed change trace. Check any boundary already claimed in a partial
  // branch too; an absent pending boundary is never synthesized.
  const eventAt = frame => b.timeline.find(e => e.frame === frame);
  for (const [frameKey, worldKey] of [['settledFrame', 'after'], ['stableFrame', 'stableAfter']]) {
    if (b[worldKey] !== null) {
      const e = eventAt(b[frameKey]); assert(e, 'Missing sampled boundary');
      assert.deepEqual(e.actor, get(b[worldKey], f.unitId)); assert.equal(e.context.phase, b[worldKey].phase);
    }
  }
  if (b.firstApplicationFrame !== null) {
    const first = b.timeline.find(e => e.actor.classId !== f.classId);
    assert(first && first.actor.classId === f.linkedClassId); assert.equal(first.frame, b.firstApplicationFrame);
    if (b.settledFrame !== null) assert(first.frame <= b.settledFrame);
  }
  if (b.stableAfter !== null) for (const e of b.timeline.filter(e => e.frame >= b.settledFrame && e.frame <= b.stableFrame)) {
    assert.deepEqual(e.actor, get(b.after, f.unitId), 'Actor changed inside claimed stable interval');
  }
  if (b.mapControl !== null) {
    const m = b.mapControl, selectionFrame = b.inputs.slice(0, m.selectionInputIndex + 1).reduce((n, i) => n + i.holdFrames + i.settleFrames, 0);
    const startFrame = b.inputs.slice(0, m.selectionInputIndex).reduce((n, i) => n + i.holdFrames + i.settleFrames, 0);
    const before = eventAt(startFrame); assert(before, 'Missing pre-selection sample'); assert.deepEqual(before.actor, get(m.beforeSelectionWorld, f.unitId));
    const e = eventAt(selectionFrame); assert(e, 'Missing map-selection sample');
    assert.deepEqual(e.context, m.selectionContext); assert.deepEqual(e.actor, get(m.selectionWorld, f.unitId));
  }
  if (!complete) return;
  assert(b.timeline.length >= 2 && b.beforeBattle && b.after && b.stableAfter && b.mapControl);
  assert.deepEqual(b.timeline[0].context, {activeUnitId: f.unitId, actorId: f.unitId, selectedSlot: 0, actionCode: 0, movementSpent: 0, phase: 0});
  const boundaries = []; let elapsed = 0; for (const i of b.inputs) { elapsed += i.holdFrames + i.settleFrames; boundaries.push(elapsed); }
  const settledIndex = boundaries.indexOf(b.settledFrame); assert(settledIndex >= 0);
  assert.deepEqual(b.inputs[settledIndex + 1], {key: 'NONE', holdFrames: 0, settleFrames: 240});
  assert.equal(boundaries[settledIndex + 1], b.stableFrame);
  assert.equal(b.timeline.at(-1).frame, total); assert.deepEqual(b.timeline.at(-1).actor, get(b.mapControl.after, f.unitId));
  assert(b.timeline.every(e => e.context.phase === 0));
  for (const e of b.timeline.filter(e => e.frame >= b.settledFrame)) assert.deepEqual(e.actor, get(b.after, f.unitId));
  assert.deepEqual([b.after.phase, b.after.turn, b.after.scenario], [c.preCommit.phase, c.preCommit.turn, c.preCommit.scenario]);
  assert.deepEqual(b.after.units.filter(u => u.unitId !== f.unitId), c.preCommit.units.filter(u => u.unitId !== f.unitId));
  if (mode === 'cancel') {
    assert.equal(b.inputs[0].key, 'B'); assert.deepEqual(b.after, c.before);
    assert(b.timeline.every(e => RESOURCE_KEYS.every(k => equal(e.actor[k], get(c.preCommit, f.unitId)[k]))));
    assert(!b.timeline.some(e => e.context.actionCode === 0x17));
  } else {
    assert.equal(b.inputs[0].key, 'A'); assert.equal(b.inputs.filter(i => i.key === 'A').length, 2); // commit + other ally selection
    assert(b.firstApplicationBattle);
    const first = b.timeline.find(e => e.actor.classId !== f.classId); assert(first && first.actor.classId === f.linkedClassId);
    assert(b.timeline.some(e => e.frame <= first.frame && e.context.actionCode === 0x17 && e.context.actorId === f.unitId && e.context.activeUnitId === f.unitId && e.context.selectedSlot === 0));
    const u = get(b.after, f.unitId), expected = promotionCoreProjection(get(c.preCommit, f.unitId), f);
    assert.deepEqual([u.classId, u.levelByte, u.experience], [expected.classId, 1, 0]);
    for (const k of STATS) assert.equal(u.stats[k], expected.stats[k]);
    assert.deepEqual(u.weaponExperience, expected.weaponExperience);
    const retained = get(c.preCommit, f.unitId).inventory.slice(1).filter(i => i.itemId !== 0); while (retained.length < 5) retained.push({itemId: 0, uses: 0});
    assert.deepEqual(u.inventory, retained);
    for (const k of ['unitId', 'characterId', 'x', 'y', 'carrying', 'carried', 'rescue', 'status', 'statusTurns']) assert.deepEqual(u[k], get(c.preCommit, f.unitId)[k]);
    // Actual current HP, ended and HAS_MOVED remain observed values. Never heal,
    // clip, normalize or require a desired outcome to pass the artifact schema.
  }
}
function validateCase(c, f) {
  exact(c, ['id', 'status', 'failureStage', 'setupChanges', 'original', 'before', 'commandWorld', 'preCommit', 'commandInputs', 'cancel', 'cancelReplay', 'confirm', 'confirmReplay']);
  assert(PROMOTION_CASES.includes(c.id)); assert(['observed', 'probe-error'].includes(c.status));
  const done = c.status === 'observed', stage = done ? PROMOTION_CASE_STAGES.length : PROMOTION_CASE_STAGES.indexOf(c.failureStage);
  if (done) assert.equal(c.failureStage, null); else assert(stage >= 0);
  inputs(c.commandInputs, 40);
  for (const k of ['original', 'before', 'commandWorld', 'preCommit']) if (c[k] !== null) validatePromotionWorld(c[k]);
  array(c.setupChanges, 8, s => { exact(s, ['unitId', 'field', 'before', 'after']); assert.equal(s.unitId, f.unitId); assert(['levelByte', 'experience', 'hp', 'inventory0', 'inventory1', 'inventory2', 'inventory3', 'inventory4'].includes(s.field)); int(s.before, 0, s.field.startsWith('inventory') ? 65535 : 255); int(s.after, 0, s.field.startsWith('inventory') ? 65535 : 255); assert.notEqual(s.before, s.after); });
  if (c.original !== null) {
    assert.deepEqual([c.original.phase, c.original.turn, c.original.scenario], [0, 1, 2]);
    const u = get(c.original, f.unitId); assert.deepEqual([u.characterId, u.classId], [f.characterId, f.classId]);
    assert(u.stats.maxHp >= 6 && u.stats.hp > 0 && u.stats.hp <= u.stats.maxHp);
    assert(['ended', 'hasMoved', 'dead', 'hidden', 'carrying', 'carried'].every(k => !u[k])); assert.equal(u.rescue, 0); assert.equal(u.status, 0); assert.equal(u.statusTurns, 0);
    for (let i = 0; i < 6; i++) assert(u.stats[['maxHp', 'power', 'skill', 'speed', 'defense', 'resistance'][i]] + f.targetBonuses[i] <= 127);
    assert(promotionCoreProjection(u, f).stats.maxHp > u.stats.maxHp);
    const setup = promotionSetup(c.original, f, c.id); assert.deepEqual(c.setupChanges, setup.setupChanges.slice(0, c.setupChanges.length));
    if (c.before !== null) { assert.deepEqual(c.setupChanges, setup.setupChanges); assert.deepEqual(c.before, setup.before); }
  } else { assert.equal(c.setupChanges.length, 0); assert.equal(c.before, null); }
  if (c.commandWorld !== null) { assert(c.before); assertPromotionSelectionWorld(c.commandWorld, c.before, f.unitId); }
  if (c.preCommit !== null) { assert(c.before && c.commandWorld); assertPromotionSelectionWorld(c.preCommit, c.before, f.unitId); }
  for (const [k, order, mode] of [['cancel', 6, 'cancel'], ['cancelReplay', 7, 'cancel'], ['confirm', 8, 'confirm'], ['confirmReplay', 9, 'confirm']]) {
    if (stage < order) assert.equal(c[k], null);
    if (stage > order) assert(c[k]);
    if (c[k] !== null) { assert(c.preCommit); validatePromotionBranch(c[k], c, f, mode, stage > order); }
  }
  if (stage < 1) assert.equal(c.original, null);
  if (stage > 1) assert(c.original);
  if (stage < 2) assert.equal(c.setupChanges.length, 0);
  if (stage > 3) assert(c.before);
  if (stage < 3) assert.equal(c.before, null);
  if (stage > 5) assert(c.preCommit);
  if (stage < 5) assert.equal(c.preCommit, null);
  if (stage < 4) { assert.equal(c.commandInputs.length, 0); assert.equal(c.commandWorld, null); }
  if (stage > 4) assert(c.commandWorld);
  if (stage > 7) assert.deepEqual(c.cancelReplay, c.cancel);
  if (stage > 9) assert.deepEqual(c.confirmReplay, c.confirm);
}
export function validatePromotionReport(r) {
  assert(Buffer.byteLength(JSON.stringify(r) + '\n') <= PROMOTION_MAX_REPORT_BYTES, 'Promotion report exceeds exact compact byte cap');
  exact(r, ['schemaVersion', 'kind', 'status', 'failureStage', 'capturedAt', 'sourceCommit', 'reference', 'emulator', 'provenance', 'fixture', 'discovery', 'cases']);
  assert.equal(r.schemaVersion, 1); assert.equal(r.kind, 'fe7-ordinary-promotion-exploratory'); assert(['complete', 'partial'].includes(r.status));
  if (r.status === 'complete') assert.equal(r.failureStage, null); else assert(PROMOTION_ROOT_STAGES.includes(r.failureStage));
  assert.equal(new Date(r.capturedAt).toISOString(), r.capturedAt); if (r.sourceCommit !== null) hash(r.sourceCommit, 40);
  assert.deepEqual(r.reference, {game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal', romSha1: ROM_SHA1});
  exact(r.emulator, ['version', 'sourceCommit']); assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]{1,32})?$/.test(r.emulator.version)); assert.equal(r.emulator.sourceCommit, MGBA_COMMIT);
  exact(r.provenance, ['baselineSha256', 'historicalManifestSha256', 'source']); hash(r.provenance.baselineSha256); hash(r.provenance.historicalManifestSha256); assert.deepEqual(r.provenance.source, PROMOTION_SOURCE);
  if (r.fixture !== null) validatePromotionFixture(r.fixture);
  validateDiscovery(r.discovery, r.status === 'complete' || (Array.isArray(r.cases) && r.cases.some(c => c.preCommit !== null)));
  array(r.cases, 2, (c, i) => { assert(r.fixture); assert.equal(c.id, PROMOTION_CASES[i]); validateCase(c, r.fixture); });
  if (['baseline', 'reader', 'fixture'].includes(r.failureStage)) { assert.equal(r.fixture, null); assert.deepEqual(r.discovery, {attempts: [], selectedMenuDowns: null, preCommitInputs: []}); assert.equal(r.cases.length, 0); }
  if (r.failureStage === 'discovery') { assert(r.fixture); assert.equal(r.cases.length, 0); }
  if (r.cases.length === 2 && r.cases.every(c => c.original !== null)) assert.deepEqual(r.cases[0].original, r.cases[1].original);
  if (r.status === 'complete') { assert(r.fixture); assert.equal(r.cases.length, 2); assert(r.cases.every(c => c.status === 'observed')); }
  return r;
}
export function serializePromotionReport(r) { validatePromotionReport(r); return JSON.stringify(r) + '\n'; }
async function noSymlinks(path) {
  for (let p = resolve(path); p !== parse(p).root; p = dirname(p)) {
    try { assert(!(await lstat(p)).isSymbolicLink(), 'Symlink paths are not publication targets'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}
function canonicalPublicationPath(value) {
  assert(typeof value === 'string' && value.length > 0 && value.length <= 4096);
  // Reject traversal before normalization. A symlink/../ path has different
  // kernel traversal semantics than its lexical resolve() result.
  assert(!value.split(/[\\/]/).includes('..'), 'Traversal components are not publication paths');
  return resolve(value);
}
export async function publishPromotionReport(input, output) {
  const sourcePath = canonicalPublicationPath(input), destinationPath = canonicalPublicationPath(output);
  assert.equal(basename(destinationPath), PROMOTION_REPORT_NAME); await noSymlinks(sourcePath); await noSymlinks(destinationPath);
  const st = await lstat(sourcePath); assert(st.isFile() && !st.isSymbolicLink() && st.size <= PROMOTION_MAX_REPORT_BYTES);
  const content = serializePromotionReport(JSON.parse(await readFile(sourcePath, 'utf8')));
  await mkdir(dirname(destinationPath), {recursive: true}); await noSymlinks(destinationPath);
  assert.deepEqual(await readdir(dirname(destinationPath)), []);
  await writeFile(destinationPath, content, {flag: 'wx'});
  assert.deepEqual(await readdir(dirname(destinationPath)), [PROMOTION_REPORT_NAME]); assert.equal(await readFile(destinationPath, 'utf8'), content);
}
export async function runPromotionPublisherCli(args = process.argv.slice(2)) {
  try {
    assert(Array.isArray(args) && args.length === 2);
    await publishPromotionReport(args[0], args[1]);
    console.log('Validated one compact bounded promotion report.');
  } catch {
    // Rejected JSON/assertion values can contain raw material. Never expose the
    // exception object, message, stack or input path to the runner's log.
    console.error('Promotion report publication failed. No unvalidated report was published.');
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await runPromotionPublisherCli();
