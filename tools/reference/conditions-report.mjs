import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
export const CONDITION_PINS = Object.freeze({ commit: '5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b', unit: 'c5188e85f98e4b68c942ec41907662964a0d4e4d', assembly: '3ea1de67022f380e37e78f1a588fd3cf1d47c8e3', bm: 'd7653a6ddd513832b938a1c7651c11fc2500ca0b' });
export const CONDITION_DIAGNOSTIC_PINS = Object.freeze({...CONDITION_PINS, rngAssembly:'5967caa0d4a332d30ff0f5daa096c95fc452fb00'});
export const CONDITION_CASES = ['plain-control', 'plain-poison-three', 'plain-poison-one', 'healing-terrain-poison'];
export const CONDITIONS_REPORT_NAME = 'fe7-conditions-observations.json';
export const CONDITIONS_REPORT_LIMIT = 192 * 1024;
const exact = (v, keys) => { assert(v && typeof v === 'object' && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), [...keys].sort()); };
const integer = (v, max = 255) => assert(Number.isSafeInteger(v) && v >= 0 && v <= max);
const boolean = v => assert.equal(typeof v, 'boolean');
const hash = (v, length = 64) => assert(typeof v === 'string' && new RegExp(`^[a-f0-9]{${length}}$`).test(v));
function list(value, max, validate) { assert(Array.isArray(value) && value.length <= max); value.forEach(validate); }
export function decodeConditionUnit(bytes) {
  assert(Buffer.isBuffer(bytes) && bytes.length === 0x34);
  const flags = bytes.readUInt32LE(12);
  return { id: bytes[11], x: bytes[16], y: bytes[17], hp: bytes[19], maxHp: bytes[18], status: bytes[0x30] & 15, duration: bytes[0x30] >>> 4, ended: !!(flags & 2), dead: !!(flags & 4) };
}
export function validateConditionSnapshot(value, version = 1) {
  exact(value, ['chapter', 'phase', 'turn', 'locked', 'unit', 'terrain', ...(version >= 4 ? ['equipment', 'rng'] : [])]);
  integer(value.chapter); assert([0, 64, 128].includes(value.phase)); integer(value.turn, 65535); integer(value.locked, 127);
  exact(value.unit, ['id', 'x', 'y', 'hp', 'maxHp', 'status', 'duration', 'ended', 'dead']);
  assert.equal(value.unit.id, 1);
  for (const key of ['x', 'y', 'hp', 'maxHp']) integer(value.unit[key]);
  if (version >= 4) {
    exact(value.equipment, ['slot', 'itemId', 'hpBonus', 'effectiveMaxHp']);
    if(value.equipment.slot !== null) integer(value.equipment.slot, 4);
    integer(value.equipment.itemId);
    assert((value.equipment.slot === null) === (value.equipment.itemId === 0));
    assert(Number.isInteger(value.equipment.hpBonus) && value.equipment.hpBonus >= -128 && value.equipment.hpBonus <= 127);
    if(value.equipment.slot === null) assert.equal(value.equipment.hpBonus, 0);
    integer(value.unit.maxHp,127); integer(value.equipment.effectiveMaxHp,127); assert(value.equipment.effectiveMaxHp > 0);
    assert.equal(value.equipment.effectiveMaxHp, value.unit.maxHp + value.equipment.hpBonus);
    assert(value.unit.hp <= value.equipment.effectiveMaxHp);
    assert(Array.isArray(value.rng) && value.rng.length === 3); value.rng.forEach(word => integer(word,65535));
  } else assert(value.unit.hp <= value.unit.maxHp); integer(value.unit.status, 15); integer(value.unit.duration, 15);
  boolean(value.unit.ended); boolean(value.unit.dead);
  exact(value.terrain, ['id', 'healPercent', 'curesStatus']); integer(value.terrain.id, 64); integer(value.terrain.healPercent, 100); boolean(value.terrain.curesStatus);
}
function timeline(value, version) {
  let last = -1;
  list(value, 160, item => { exact(item, ['frame', 'stage', 'state']); integer(item.frame, 10000); assert(item.frame >= last); last = item.frame; assert(['setup', 'idle', 'input', 'settle'].includes(item.stage)); validateConditionSnapshot(item.state, version); });
}
export function validateConditionsReport(value) {
  exact(value, ['schemaVersion', 'kind', 'status', 'capturedAt', 'sourceCommit', 'reference', 'emulator', 'provenance', 'routeSearch', 'route', 'cases']);
  assert([1, 2, 3, 4].includes(value.schemaVersion)); assert.equal(value.kind, 'fe7-conditions-exploratory'); assert(['complete', 'partial'].includes(value.status));
  assert.equal(new Date(value.capturedAt).toISOString(), value.capturedAt); if (value.sourceCommit !== null) hash(value.sourceCommit, 40);
  assert.deepEqual(value.reference, { game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal', romSha1: ROM_SHA1 });
  exact(value.emulator, ['version', 'sourceCommit']); assert.equal(value.emulator.sourceCommit, MGBA_COMMIT); assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(value.emulator.version));
  exact(value.provenance, ['baselineSha256', 'historicalManifestSha256', 'layout']); hash(value.provenance.baselineSha256); hash(value.provenance.historicalManifestSha256); assert.deepEqual(value.provenance.layout, value.schemaVersion >= 4 ? CONDITION_DIAGNOSTIC_PINS : CONDITION_PINS);
  list(value.routeSearch, 8, candidate => { exact(candidate, ['menuDowns', 'confirmPresses', 'leftPlayerPhase']); integer(candidate.menuDowns, 7); assert([1, 2].includes(candidate.confirmPresses)); boolean(candidate.leftPlayerPhase); });
  if (value.route !== null) {
    exact(value.route, ['menuDowns', 'confirmPresses']); integer(value.route.menuDowns, 7); assert([1, 2].includes(value.route.confirmPresses));
    assert(value.routeSearch.some(candidate => candidate.leftPlayerPhase && candidate.menuDowns === value.route.menuDowns && candidate.confirmPresses === value.route.confirmPresses));
  }
  list(value.cases, 4, entry => {
    exact(entry, ['id', 'status', 'setup', 'timeline', 'replayTimeline', 'reachedNextPlayerPhase', 'replayReachedNextPlayerPhase', ...(value.schemaVersion >= 2 ? ['failureStage', 'continuationInputs', 'replayContinuationInputs'] : [])]);
    if (value.schemaVersion >= 2) {
      assert([null, 'setup', 'idle', 'menu', 'settle', 'completion', 'replay'].includes(entry.failureStage));
      for (const inputs of [entry.continuationInputs, entry.replayContinuationInputs]) list(inputs, value.schemaVersion >= 3 ? 13 : 12, (input, index) => { exact(input, ['frame', 'key']); integer(input.frame, 10000); assert.equal(input.key, value.schemaVersion >= 3 && index === 12 ? 'START' : 'A'); });
      if (entry.status === 'observed') { assert.equal(entry.failureStage, null); assert.deepEqual(entry.continuationInputs, entry.replayContinuationInputs); }
      else assert.notEqual(entry.failureStage, null);
    }
    assert(CONDITION_CASES.includes(entry.id)); assert(['observed', 'probe-error'].includes(entry.status));
    if (entry.setup !== null) {
      exact(entry.setup, ['hpBefore', 'hpAfter', 'statusBefore', 'durationBefore', 'statusAfter', 'durationAfter', 'terrainBefore', 'terrainAfter']);
      for (const key of ['hpBefore', 'hpAfter']) integer(entry.setup[key]);
      for (const key of ['statusBefore', 'durationBefore', 'statusAfter', 'durationAfter']) integer(entry.setup[key], 15);
      for (const key of ['terrainBefore', 'terrainAfter']) integer(entry.setup[key], 64);
      assert.equal(entry.setup.statusAfter, entry.id === 'plain-control' ? 0 : 1);
      assert.equal(entry.setup.durationAfter, entry.id === 'plain-control' ? 0 : entry.id === 'plain-poison-one' ? 1 : 3);
      if (entry.id !== 'healing-terrain-poison') assert.equal(entry.setup.terrainAfter, 1);
    }
    timeline(entry.timeline, value.schemaVersion); timeline(entry.replayTimeline, value.schemaVersion); boolean(entry.reachedNextPlayerPhase); boolean(entry.replayReachedNextPlayerPhase);
    if (value.schemaVersion >= 2) for (const [inputs, events] of [[entry.continuationInputs, entry.timeline], [entry.replayContinuationInputs, entry.replayTimeline]]) {
      let last = -240;
      for (const input of inputs) {
        assert(input.frame >= last + 240); last = input.frame;
        assert(events.some(event => event.frame === input.frame && event.state.phase === 0 && event.state.turn === 2 && event.state.chapter === 12 && event.state.locked > 0));
      }
    }
    if (entry.status === 'observed') {
      assert(value.route && entry.setup && entry.timeline.length >= 2 && entry.replayTimeline.length >= 2);
      assert(entry.reachedNextPlayerPhase && entry.replayReachedNextPlayerPhase);
      assert.deepEqual(entry.timeline, entry.replayTimeline);
      const initial = entry.timeline[0].state, final = entry.timeline.at(-1).state;
      assert.equal(initial.phase, 0); assert.equal(final.phase, 0); assert.equal(final.turn, initial.turn + 1); assert.equal(final.chapter, initial.chapter); assert.equal(final.locked, 0);
      assert.equal(initial.unit.status, entry.setup.statusAfter); assert.equal(initial.unit.duration, entry.setup.durationAfter); assert.equal(initial.unit.hp, entry.setup.hpAfter); assert.equal(initial.terrain.id, entry.setup.terrainAfter);
      if (entry.id === 'healing-terrain-poison') assert(initial.terrain.healPercent > 0 && initial.terrain.curesStatus);
    }
  });
  assert.equal(new Set(value.cases.map(entry => entry.id)).size, value.cases.length);
  if (value.status === 'complete') assert(value.route && value.cases.length === 4 && value.cases.every(entry => entry.status === 'observed'));
  assert(Buffer.byteLength(JSON.stringify(value)) < CONDITIONS_REPORT_LIMIT);
  return value;
}
export function serializeConditionsReport(report) {
  validateConditionsReport(report); const output = `${JSON.stringify(report)}\n`; assert(Buffer.byteLength(output) <= CONDITIONS_REPORT_LIMIT); return output;
}
export async function publishConditionsReport(input, output) {
  assert.equal(basename(output), CONDITIONS_REPORT_NAME);
  const source = await lstat(input); assert(source.isFile() && !source.isSymbolicLink() && source.size <= CONDITIONS_REPORT_LIMIT);
  const result = serializeConditionsReport(JSON.parse(await readFile(input, 'utf8')));
  await mkdir(dirname(output), { recursive: true }); assert(!(await lstat(dirname(output))).isSymbolicLink()); assert.deepEqual(await readdir(dirname(output)), []);
  await writeFile(output, result, { flag: 'wx' }); assert.deepEqual(await readdir(dirname(output)), [CONDITIONS_REPORT_NAME]);
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  assert.equal(process.argv.length, 4); await publishConditionsReport(process.argv[2], process.argv[3]);
}
