import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { startSession, keys } from './session.mjs';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
import { CONDITION_DIAGNOSTIC_PINS, CONDITION_CASES, decodeConditionUnit, serializeConditionsReport } from './conditions-report.mjs';
import { selectConditionEquipment } from './conditions-equipment.mjs';
const directory = '.local-reference/fe7-us';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const historicalBytes = await readFile('docs/reference/fe7-us-observations.json'), historical = JSON.parse(historicalBytes);
assert.equal(historical.reference.romSha1, ROM_SHA1); assert(historical.checks.length === 23 && historical.checks.every(check => check.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `conditions-${Date.now()}.jsonl` });
const word = async address => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const ram = address => { assert(address >= 0x02000000 && address < 0x02040000); return address; };
const unitAddress = ram(await word(0x08b92eb0 + 4));
// GetTerrainHealAmount/DoesTerrainHealStatus table addresses verified in the
// pinned assembly. Only derived selected values, never table bytes, are exported.
const heal = Buffer.from(await ref.read(0x08be47c4, 65));
const cures = Buffer.from(await ref.read(0x08be4805, 65));
const terrainInfo = id => { assert(id >= 0 && id <= 64); const healPercent = heal.readInt8(id); assert(healPercent >= 0 && healPercent <= 100); return {id, healPercent, curesStatus: cures.readInt8(id) !== 0}; };
const cellAddress = async (x, y) => ram(await word(ram(await word(0x0202e3e0)) + y * 4)) + x;
const itemCache = new Map(), attributeCache = new Map();
const rom = address => { assert(address >= 0x08000000 && address < 0x0a000000); return address; };
const attributes = async pointer => {
  if(!attributeCache.has(pointer)) attributeCache.set(pointer,await word(rom(pointer)+0x28));
  return attributeCache.get(pointer);
};
const itemInfo = async id => {
  if(!itemCache.has(id)) {
    if(id === 0) itemCache.set(id,{id:0,attributes:0,type:0,requiredRank:0,hpBonus:0});
    else {
      const data = Buffer.from(await ref.read(0x08be222c + id * 0x24,0x24));
      const bonusPointer = data.readUInt32LE(12);
      const hpBonus = bonusPointer ? Buffer.from(await ref.read(rom(bonusPointer),1)).readInt8(0) : 0;
      itemCache.set(id,{id,attributes:data.readUInt32LE(8),type:data[7],requiredRank:data[0x1c],hpBonus});
    }
  }
  return itemCache.get(id);
};
const snapshot = async () => {
  const bytes = Buffer.from(await ref.read(unitAddress, 0x34));
  const unit = decodeConditionUnit(bytes); assert.equal(unit.id, 1);
  const unitAttributes = ((await attributes(bytes.readUInt32LE(0))) | (await attributes(bytes.readUInt32LE(4)))) >>> 0;
  const items = await Promise.all(Array.from({length:5},(_,slot)=>itemInfo(bytes.readUInt16LE(0x1e + slot*2) & 255)));
  const equipment = selectConditionEquipment(items,unitAttributes,Array.from(bytes.subarray(0x28,0x30)),unit.status,unit.maxHp);
  const rngBytes = Buffer.from(await ref.read(0x03000000,6));
  const rng = [0,2,4].map(offset=>rngBytes.readUInt16LE(offset));
  const play = Buffer.from(await ref.read(0x0202bbf8, 0x1c));
  const terrainId = (await ref.read(await cellAddress(unit.x, unit.y), 1))[0];
  return {chapter: play[14], phase: play[15], turn: play.readUInt16LE(16), locked: (await ref.read(0x0202bbb9, 1))[0], unit, terrain: terrainInfo(terrainId), equipment, rng};
};
let frame = 0, stage = 'setup', timeline = null;
const sample = async (force = false) => {
  const state = await snapshot();
  if (timeline && (force || !timeline.length || JSON.stringify(state) !== JSON.stringify(timeline.at(-1).state))) {
    assert(timeline.length < 160); timeline.push({frame, stage, state});
  }
  return state;
};
const frames = async count => { await ref.frames(count); frame += count; return sample(); };
const press = async (key, settle = 20) => { await ref.frames(3, keys[key]); frame += 3; await sample(); if (settle) await frames(settle); };
const cursor = async (x, y) => {
  const bytes = Buffer.from(await ref.read(0x0202bbcc, 4));
  for (const [distance, positive, negative] of [[x - bytes.readInt16LE(0), 'RIGHT', 'LEFT'], [y - bytes.readInt16LE(2), 'DOWN', 'UP']])
    for (let n = 0; n < Math.abs(distance); n++) await press(distance > 0 ? positive : negative);
  const after = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y]);
};
const prepare = async id => {
  await ref.load('observed-baseline'); frame = 0; stage = 'setup';
  const before = await snapshot(); assert.deepEqual([before.chapter, before.phase, before.turn], [12, 0, 1]);
  let terrain = 1;
  if (id === 'healing-terrain-poison') {
    terrain = Array.from({length: 65}, (_, index) => index).find(index => heal.readInt8(index) > 0 && heal.readInt8(index) <= 100 && cures.readInt8(index) !== 0);
    assert.notEqual(terrain, undefined, 'No verified table-selected healing/curing terrain candidate');
  }
  const status = id === 'plain-control' ? 0 : 1, duration = id === 'plain-control' ? 0 : id === 'plain-poison-one' ? 1 : 3;
  const hp = Math.max(1, before.unit.maxHp - 5);
  await ref.write8(unitAddress + 0x13, hp); await ref.write8(unitAddress + 0x30, status | (duration << 4));
  await ref.write8(await cellAddress(before.unit.x, before.unit.y), terrain);
  return {hpBefore: before.unit.hp, hpAfter: hp, statusBefore: before.unit.status, durationBefore: before.unit.duration, statusAfter: status, durationAfter: duration, terrainBefore: before.terrain.id, terrainAfter: terrain};
};
const openMenu = async downs => { stage = 'input'; await cursor(0, 0); await press('A', 40); for (let n = 0; n < downs; n++) await press('DOWN'); };
const leftPlayer = state => state.chapter === 12 && (state.phase !== 0 || state.turn > 1);
const report = {schemaVersion: 4, kind: 'fe7-conditions-exploratory', status: 'complete', capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : null,
  reference: historical.reference, emulator: {version: ref.ready.version, sourceCommit: MGBA_COMMIT},
  provenance: {baselineSha256: hash(baseline), historicalManifestSha256: hash(historicalBytes), layout: CONDITION_DIAGNOSTIC_PINS}, routeSearch: [], route: null, cases: []};
try {
  // Discover only the normal map-menu input that actually advances phase. Each
  // bounded candidate starts from the same isolated baseline, never injected
  // phase/victory or a function call that simulates the result.
  for (let menuDowns = 0; menuDowns < 8 && !report.route; menuDowns++) {
    await prepare('plain-control'); await openMenu(menuDowns);
    let left = false, confirmPresses = 0;
    for (confirmPresses = 1; confirmPresses <= 2 && !left; confirmPresses++) {
      await press('A', 0);
      for (let n = 0; n < 75 && !left; n++) left = leftPlayer(await frames(4));
    }
    confirmPresses--;
    report.routeSearch.push({menuDowns, confirmPresses, leftPlayerPhase: left});
    if (left) report.route = {menuDowns, confirmPresses};
  }
  assert(report.route, 'No phase-advancing map-menu candidate found');
  for (const id of CONDITION_CASES) {
    const entry = {id, status: 'observed', setup: null, timeline: [], replayTimeline: [], reachedNextPlayerPhase: false, replayReachedNextPlayerPhase: false, failureStage: null, continuationInputs: [], replayContinuationInputs: []}; report.cases.push(entry);
    let failureStage = 'setup';
    try {
      const run = async (values, continuationInputs) => {
        failureStage = 'setup'; timeline = null; const setup = await prepare(id); entry.setup ??= setup; timeline = values; await sample(true);
        failureStage = 'idle'; stage = 'idle'; for (let n = 0; n < 60; n++) await frames(4); await sample(true);
        failureStage = 'menu'; await openMenu(report.route.menuDowns);
        for (let n = 0; n < report.route.confirmPresses; n++) { await press('A', 0); if (n + 1 < report.route.confirmPresses) await frames(300); }
        failureStage = 'settle'; stage = 'settle'; let stable = 0, lockedPlayerFrames = 0, reached = false;
        for (let n = 0; n < 1500; n++) {
          const current = await frames(4);
          if (current.chapter === 12 && current.phase === 0 && current.turn === 2 && current.locked === 0) stable += 4; else stable = 0;
          // A, then one START, are bounded continuation candidates, not asserted dialogue handlers.
          // Never send it in an unlocked player phase or during an enemy phase.
          if (current.chapter === 12 && current.phase === 0 && current.turn === 2 && current.locked > 0) lockedPlayerFrames += 4; else lockedPlayerFrames = 0;
          if (lockedPlayerFrames >= 240 && continuationInputs.length < 13) {
            const key = continuationInputs.length === 12 ? 'START' : 'A';
            continuationInputs.push({frame, key}); await sample(true); await press(key, 0); lockedPlayerFrames = 0;
          }
          if (stable >= 120) { reached = true; break; }
        }
        await sample(true); timeline = null; return {setup, reached};
      };
      const first = await run(entry.timeline, entry.continuationInputs); entry.setup = first.setup; entry.reachedNextPlayerPhase = first.reached;
      const replay = await run(entry.replayTimeline, entry.replayContinuationInputs); entry.replayReachedNextPlayerPhase = replay.reached;
      failureStage = 'completion'; assert(first.reached && replay.reached); failureStage = 'replay'; assert.deepEqual(entry.continuationInputs, entry.replayContinuationInputs); assert.deepEqual(first.setup, replay.setup); assert.deepEqual(entry.timeline, entry.replayTimeline);
      console.log(`OBSERVED conditions ${id}: actual phase input and exact timeline replay`);
    } catch { timeline = null; entry.status = 'probe-error'; entry.failureStage = failureStage; report.status = 'partial'; console.error(`Conditions ${id} incomplete; no timing, damage or cure rule accepted.`); }
  }
} catch { report.status = 'partial'; console.error('Conditions phase route incomplete; no normal-input acceptance claimed.'); }
finally {
  try { await writeFile(`${directory}/conditions-observations.json`, serializeConditionsReport(report)); }
  finally { await ref.close(); }
}
if (report.status !== 'complete') process.exitCode = 1;
