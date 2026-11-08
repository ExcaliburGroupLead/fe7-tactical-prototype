import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startSession} from './session.mjs';
import {ROM_SHA1, MGBA_COMMIT} from './take-report.mjs';
import {makePromotionReader, promotionSetup, PROMOTION_SOURCE, PROMOTION_CASES, assertPromotionSelectionWorld, assertPromotionControlSelectionWorld} from './promotion-reference.mjs';
import {emptyPromotionBranch, validatePromotionInput, validatePromotionBranch, validatePromotionReport, serializePromotionReport} from './promotion-report.mjs';
const MASKS = {NONE: 0, A: 1, B: 2, RIGHT: 16, LEFT: 32, UP: 64, DOWN: 128};
const input = (key, settleFrames = 40) => ({key, holdFrames: key === 'NONE' ? 0 : 3, settleFrames});
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const actorOf = (w, id) => w.units.find(u => u.unitId === id);
const directory = '.local-reference/fe7-us';
export function createPromotionReport({baselineSha256, historicalManifestSha256, emulatorVersion, sourceCommit = null}) {
  return {schemaVersion: 1, kind: 'fe7-ordinary-promotion-exploratory', status: 'partial', failureStage: 'baseline',
    capturedAt: new Date().toISOString(), sourceCommit,
    reference: {game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal', romSha1: ROM_SHA1},
    emulator: {version: emulatorVersion, sourceCommit: MGBA_COMMIT}, provenance: {baselineSha256, historicalManifestSha256, source: PROMOTION_SOURCE},
    fixture: null, discovery: {attempts: [], selectedMenuDowns: null, preCommitInputs: []}, cases: []};
}
async function cursorTo(ref, x, y, press) {
  await press(input('NONE', 30));
  const current = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.equal(current.length, 4);
  for (const [d, plus, minus] of [[x - current.readInt16LE(0), 'RIGHT', 'LEFT'], [y - current.readInt16LE(2), 'DOWN', 'UP']]) {
    assert(Math.abs(d) <= 32);
    for (let n = 0; n < Math.abs(d); n++) await press(input(d > 0 ? plus : minus, 20));
  }
  const after = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y]);
}
async function ordinaryInput(ref, i, recording) {
  validatePromotionInput(i); assert(recording.length < 40); recording.push({...i});
  if (i.key === 'NONE') await ref.frames(i.settleFrames);
  else await ref.press(i.key, i.settleFrames, i.holdFrames);
}
function frameSampler(ref, reader, fixture, branch, confirm) {
  let frame = 0, last = null;
  const sample = async (force = false) => {
    const actor = await reader.unit(fixture.unitId), context = await reader.context(), value = {actor, context};
    if (!last || !same(value, last) || force) {
      if (branch.timeline.at(-1)?.frame === frame) branch.timeline.pop();
      assert(branch.timeline.length < 32, 'Derived timeline exceeded bounded changes');
      branch.timeline.push({frame, ...value}); last = value;
    }
    if (confirm && actor.classId !== fixture.classId && branch.firstApplicationBattle === null) {
      branch.firstApplicationBattle = await reader.battle(); branch.firstApplicationFrame = frame;
    }
    return value;
  };
  const press = async i => {
    validatePromotionInput(i); assert(branch.inputs.length < 64);
    const total = i.holdFrames + i.settleFrames;
    assert(frame + total <= 6000); branch.inputs.push({...i});
    for (let n = 0; n < total; n++) { await ref.frames(1, n < i.holdFrames ? MASKS[i.key] : 0); frame++; await sample(); }
  };
  return {sample, press, frame: () => frame};
}
export async function capturePromotionBranch(ref, reader, c, fixture, mode, branch) {
  assert.deepEqual(await reader.world(), c.preCommit);
  const trace = frameSampler(ref, reader, fixture, branch, mode === 'confirm');
  branch.beforeBattle = await reader.battle(); await trace.sample();
  if (mode === 'confirm') await trace.press(input('A', 4800));
  else for (let n = 0; n < 4; n++) await trace.press(input('B', 100));
  const after = await reader.world(); await trace.sample(true); branch.after = after; branch.settledFrame = trace.frame();
  await trace.press(input('NONE', 240));
  const stable = await reader.world(); assert.deepEqual(stable, after, 'Promotion has not settled');
  for (const e of branch.timeline.filter(e => e.frame >= branch.settledFrame)) assert.deepEqual(e.actor, actorOf(after, fixture.unitId), 'Actor changed during settling interval');
  await trace.sample(true); branch.stableAfter = stable; branch.stableFrame = trace.frame();
  const control = stable.units.find(u => u.unitId !== fixture.unitId && !u.ended && !u.dead && !u.hidden && !u.carried && u.stats.hp > 0);
  assert(control, 'No unended allied map-control witness');
  await cursorTo(ref, control.x, control.y, trace.press);
  const beforeSelectionWorld = await reader.world(); assert.deepEqual(beforeSelectionWorld, stable); await trace.sample(true);
  const selectionInputIndex = branch.inputs.length;
  await trace.press(input('A', 25));
  const selectionContext = await reader.context(), selectionWorld = await reader.world();
  assertPromotionControlSelectionWorld(selectionWorld, beforeSelectionWorld, control.unitId); await trace.sample(true);
  assert.deepEqual([selectionContext.activeUnitId, selectionContext.actorId, selectionContext.movementSpent, selectionContext.actionCode, selectionContext.phase], [control.unitId, control.unitId, 0, 0, 0]);
  const cancelInputIndex = branch.inputs.length;
  await trace.press(input('B', 100));
  const world = await reader.world(); assert.deepEqual(world, stable, 'Map-control witness changed persistent fields');
  branch.mapControl = {unitId: control.unitId, selectionInputIndex, cancelInputIndex, selectionContext, beforeSelectionWorld, selectionWorld, after: world};
  await trace.sample(true);
  validatePromotionBranch(branch, c, fixture, mode);
}
async function applySetup(ref, reader, c, fixture) {
  const expected = promotionSetup(c.original, fixture, c.id);
  for (const change of expected.setupChanges) {
    const size = change.field.startsWith('inventory') ? 2 : 1;
    const offset = change.field.startsWith('inventory') ? 0x1e + 2 * Number(change.field.at(-1)) : {levelByte: 8, experience: 9, hp: 0x13}[change.field];
    const address = reader.addressOf(change.unitId) + offset, before = Buffer.from(await ref.read(address, size));
    assert.equal(size === 2 ? before.readUInt16LE() : before[0], change.before);
    for (let n = 0; n < size; n++) await ref.write8(address + n, (change.after >>> (n * 8)) & 255);
    const actual = Buffer.from(await ref.read(address, size)); assert.equal(size === 2 ? actual.readUInt16LE() : actual[0], change.after);
    c.setupChanges.push(change);
  }
  return expected.before;
}
async function discover(ref, reader, c, fixture, discovery) {
  for (let downs = 0; downs < 8; downs++) {
    await ref.load('promotion-command'); assert.deepEqual(await reader.world(), c.commandWorld);
    const attempt = {menuDowns: downs, inputs: [], outcome: 'pending'}; discovery.attempts.push(attempt);
    for (let n = 0; n < downs; n++) await ordinaryInput(ref, input('DOWN'), attempt.inputs);
    for (let n = 0; n < 4; n++) {
      await ref.save('promotion-prepress');
      const i = input('A'); attempt.inputs.push(i);
      let identified = false, changedClass = false;
      for (let frame = 0; frame < 43; frame++) {
        await ref.frames(1, frame < 3 ? MASKS.A : 0);
        const context = await reader.context(), unit = await reader.unit(fixture.unitId);
        if (context.actionCode === 0x17 && context.activeUnitId === fixture.unitId && context.actorId === fixture.unitId && context.selectedSlot === 0 && context.phase === 0) identified = true;
        if (unit.classId === fixture.linkedClassId) changedClass = true;
      }
      const after = await reader.world();
      if (identified && changedClass) {
        attempt.outcome = 'promotion'; discovery.selectedMenuDowns = downs; discovery.preCommitInputs = attempt.inputs.slice(0, -1).map(i => ({...i}));
        await ref.load('promotion-prepress'); assertPromotionSelectionWorld(await reader.world(), c.before, fixture.unitId);
        const anchor = {world: await reader.world(), context: await reader.context(), battle: await reader.battle()};
        await ref.load('promotion-command'); const replay = [];
        for (const key of discovery.preCommitInputs) await ordinaryInput(ref, key, replay);
        assert.deepEqual({world: await reader.world(), context: await reader.context(), battle: await reader.battle()}, anchor, 'Pre-confirmation reconstruction differs');
        return;
      }
      if (after.phase !== 0) { attempt.outcome = 'phase-change'; break; }
      try { assertPromotionSelectionWorld(after, c.before, fixture.unitId); } catch { attempt.outcome = 'other-effect'; break; }
    }
    if (attempt.outcome === 'pending') attempt.outcome = 'no-promotion';
  }
  throw new Error('No bounded normal promotion input route');
}

/** Injectable orchestration for synthetic tests. No session is launched here. */
export async function runPromotionObservation(ref, report, suppliedReader = null) {
  let reader, fixture;
  try {
    await ref.load('observed-baseline');
    const play = await ref.read(0x0202bbf8, 32);
    assert.deepEqual([play[14], play[15], play[16], play[17], play[20] & 64, play[27]], [12, 0, 1, 0, 0, 2]);
    report.failureStage = 'reader'; reader = suppliedReader ?? await makePromotionReader(ref.read);
    report.failureStage = 'fixture'; fixture = await reader.selectFixture(); report.fixture = fixture;
  } catch { return report; }
  report.failureStage = 'cases';
  for (const id of PROMOTION_CASES) {
    const c = {id, status: 'probe-error', failureStage: 'baseline', setupChanges: [], original: null, before: null, commandWorld: null, preCommit: null, commandInputs: [],
      cancel: null, cancelReplay: null, confirm: null, confirmReplay: null}; report.cases.push(c);
    try {
      await ref.load('observed-baseline'); assert.deepEqual(await reader.selectFixture(), fixture);
      c.failureStage = 'original'; const original = await reader.world();
      if (report.cases[0] !== c && report.cases[0].original !== null) assert.deepEqual(original, report.cases[0].original);
      c.original = original;
      c.failureStage = 'setup'; const expected = await applySetup(ref, reader, c, fixture);
      c.failureStage = 'before'; const before = await reader.world(); assert.deepEqual(before, expected); c.before = before;
      c.failureStage = 'command';
      const actor = actorOf(before, fixture.unitId), press = i => ordinaryInput(ref, i, c.commandInputs);
      await cursorTo(ref, actor.x, actor.y, press); await press(input('A', 25)); await press(input('A', 60));
      const commandWorld = await reader.world(); assertPromotionSelectionWorld(commandWorld, before, fixture.unitId);
      assert.equal((await reader.context()).movementSpent, 0); c.commandWorld = commandWorld; await ref.save('promotion-command');
      c.failureStage = 'pre-commit';
      if (report.discovery.selectedMenuDowns === null) await discover(ref, reader, c, fixture, report.discovery);
      else { const replay = []; for (const i of report.discovery.preCommitInputs) await ordinaryInput(ref, i, replay); }
      const preCommit = await reader.world(); assertPromotionSelectionWorld(preCommit, before, fixture.unitId);
      assert.deepEqual(await reader.context(), {activeUnitId: fixture.unitId, actorId: fixture.unitId, selectedSlot: 0, actionCode: 0, movementSpent: 0, phase: 0});
      c.preCommit = preCommit; await ref.save('promotion-confirm');
      for (const [key, stage, mode, original] of [['cancel', 'cancel', 'cancel', null], ['cancelReplay', 'cancel-replay', 'cancel', 'cancel'], ['confirm', 'confirm', 'confirm', null], ['confirmReplay', 'confirm-replay', 'confirm', 'confirm']]) {
        c.failureStage = stage; await ref.load('promotion-confirm'); c[key] = emptyPromotionBranch();
        await capturePromotionBranch(ref, reader, c, fixture, mode, c[key]);
        if (original) assert.deepEqual(c[key], c[original], 'Branch exact replay differs');
      }
      c.failureStage = 'proof'; validatePromotionReport(report); c.status = 'observed'; c.failureStage = null;
    } catch {
      // Retain only the finite current stage and bounded projections already
      // captured. No exception, source, pointer or emulator log is exported.
    }
    if (report.discovery.selectedMenuDowns === null) break;
  }
  if (report.cases.length === 2 && report.cases.every(c => c.status === 'observed')) { report.status = 'complete'; report.failureStage = null; }
  return report;
}
async function main() {
  const baseline = await readFile(`${directory}/states/observed-baseline.state`), previousBytes = await readFile('docs/reference/fe7-us-observations.json');
  const previous = JSON.parse(previousBytes);
  assert.deepEqual(previous.reference, {game: 'FE7', region: 'US', route: 'Eliwood', difficulty: 'Normal', romSha1: ROM_SHA1});
  assert(previous.checks.length === 23 && previous.checks.every(c => c.passed));
  const ref = await startSession({rom: process.argv[2], directory, log: `promotion-${Date.now()}.jsonl`});
  const hash = b => createHash('sha256').update(b).digest('hex');
  const report = createPromotionReport({baselineSha256: hash(baseline), historicalManifestSha256: hash(previousBytes), emulatorVersion: ref.ready.version,
    sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : null});
  try { await runPromotionObservation(ref, report); }
  finally { try { await writeFile(`${directory}/promotion-observations.json`, serializePromotionReport(report)); } finally { await ref.close(); } }
  console.log(`Promotion capture ${report.status}; only bounded derived facts were retained.`);
  if (report.status !== 'complete') process.exitCode = 1;
}
export async function runPromotionCli(execute = main) {
  try { await execute(); }
  catch {
    // Preflight, serialization and close failures must not echo rejected raw
    // values through Node's default assertion/JSON stack formatting.
    console.error('Promotion capture failed. No unvalidated report was published.');
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await runPromotionCli();
