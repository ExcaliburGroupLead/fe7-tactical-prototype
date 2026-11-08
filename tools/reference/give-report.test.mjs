import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { GIVE_SOURCE, GIVE_SPECS, readCantoGeometry, makeGiveReader, giveIdentityObserved, giveTransferObserved, giveInput, recordGiveStep } from "./give-reference.mjs";
import { GIVE_REPORT_NAME, GIVE_MAX_REPORT_BYTES, validateGiveReport, serializeGiveReport, publishGiveReport } from "./give-report.mjs";

// Entirely synthetic boundary fixtures. These are not FE7 observations.
const copy = structuredClone;
const context = donorId => ({ activeUnitId: donorId, actorId: donorId, targetId: 0, movementSpent: 2, actionCode: 0, partialActions: 0, phase: 0 });
const unit = id => ({ id, characterId: id, classId: id, faction: 0, x: id === 2 ? 14 : id === 4 ? 16 : 15, y: id <= 2 ? 11 : 9,
  hp: 20, maxHp: 20, power: 7, skill: 6, speed: 5, defense: 4, resistance: 3, luck: 2,
  con: id === 1 ? 7 : id === 2 ? 11 : id === 3 ? 10 : 5, mov: id === 3 ? 7 : 5, aid: id === 2 ? 14 : id === 3 ? 15 : id === 1 ? 6 : 4,
  ended: false, carrying: false, carried: false, hidden: false, canto: false, cantoCapable: id === 2 || id === 3, supply: false, rescue: 0, status: 0, statusTurns: 0,
  inventory: [{ itemId: id, uses: 30 }, ...Array.from({ length: 4 }, () => ({ itemId: 0, uses: 0 }))] });
const get = (s, id) => s.units.find(u => u.id === id);
function step(trace, key, after = trace.steps.at(-1)?.after ?? trace.anchor, middle = []) {
  const input = giveInput(key), before = trace.steps.at(-1)?.after ?? trace.anchor;
  trace.steps.push({ ...input, after: copy(after), events: [{ frame: 0, ...copy(before.context) }, ...copy(middle),
    { frame: input.holdFrames + input.settleFrames, ...copy(after.context) }] });
}
function caseFixture(spec, menuDowns = 0) {
  const before = { units: [1, 2, 3, 4].map(unit), context: context(spec.donorId) };
  const donor = get(before, spec.donorId), passenger = get(before, spec.passengerId);
  donor.carrying = true; donor.rescue = passenger.id;
  passenger.carried = passenger.hidden = true; passenger.rescue = donor.id;
  get(before, spec.receiverId).ended = spec.id === "mounted-ended-receiver";
  if (spec.id === "mounted-exhausted") donor.mov = 2;
  before.context.movementSpent = 0;
  const command = copy(before); get(command, donor.id).x = 14; get(command, donor.id).y = 10;
  get(command, passenger.id).x = 14; get(command, passenger.id).y = 10; command.context.movementSpent = 2;
  const transferred = copy(command), receiver = get(transferred, spec.receiverId);
  Object.assign(get(transferred, donor.id), { carrying: false, rescue: 0 });
  Object.assign(receiver, { carrying: true, rescue: passenger.id });
  Object.assign(get(transferred, passenger.id), { rescue: receiver.id, x: receiver.x, y: receiver.y, ended: true });
  Object.assign(transferred.context, { targetId: receiver.id, partialActions: 1 });
  const trace = { anchor: copy(command), steps: [] };
  for (let i = 0; i < menuDowns; i++) step(trace, "DOWN");
  step(trace, "A");
  step(trace, "A", transferred, [{ frame: 1, ...copy(command.context), targetId: receiver.id, actionCode: 10 }]);
  const confirmTrace = copy(trace), afterBack = copy(transferred);
  get(afterBack, donor.id).canto = spec.id !== "foot-donor" && spec.id !== "mounted-exhausted";
  get(afterBack, donor.id).ended = !get(afterBack, donor.id).canto;
  afterBack.context.partialActions = 0;
  step(confirmTrace, "B", afterBack);
  const cancelTrace = { anchor: copy(command), steps: copy(trace.steps.slice(0, menuDowns + 1)) };
  step(cancelTrace, "B");
  const cancelledBack = copy(command);
  Object.assign(get(cancelledBack, donor.id), { x: donor.x, y: donor.y });
  Object.assign(get(cancelledBack, passenger.id), { x: donor.x, y: donor.y });
  cancelledBack.context.movementSpent = 0;
  step(cancelTrace, "B", cancelledBack);
  const attempts = Array.from({ length: menuDowns }, (_, index) => {
    const t = { anchor: copy(command), steps: [] };
    for (const key of [...Array(index).fill("DOWN"), "A", "A"]) step(t, key);
    return { menuDowns: index, trace: t, identityObserved: false, transferObserved: false };
  });
  attempts.push({ menuDowns, trace, identityObserved: true, transferObserved: true });
  const setupChanges = [
    { unitId: passenger.id, field: "flags-low", before: 0, after: 33 },
    { unitId: passenger.id, field: "rescue", before: 0, after: donor.id },
    { unitId: donor.id, field: "flags-low", before: 0, after: 16 },
    { unitId: donor.id, field: "rescue", before: 0, after: passenger.id }
  ];
  if (spec.id === "mounted-exhausted") setupChanges.push({ unitId: donor.id, field: "mov-bonus", before: 0, after: 251 });
  if (spec.id === "mounted-ended-receiver") setupChanges.push({ unitId: receiver.id, field: "flags-low", before: 0, after: 2 });
  return { ...spec, status: "observed", failureStage: null, setupChanges, before, afterActorSelection: copy(before),
    commandInputs: [{ key: "A", holdFrames: 3, settleFrames: 25 }, { key: "A", holdFrames: 3, settleFrames: 60 }],
    beforeCommand: command, attempts, selectedMenuDowns: menuDowns, confirmTrace, confirmReplay: copy(confirmTrace), cancelTrace, cancelReplay: copy(cancelTrace) };
}
function fixture(menuDowns = 0) {
  return { schemaVersion: 1, kind: "fe7-give-exploratory", status: "complete", capturedAt: "2026-11-08T00:00:00.000Z", sourceCommit: null,
    reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 }, emulator: { version: "0.10.5", sourceCommit: MGBA_COMMIT },
    provenance: { baselineSha256: "a".repeat(64), historicalManifestSha256: "b".repeat(64), source: GIVE_SOURCE },
    cases: GIVE_SPECS.map(spec => caseFixture(spec, menuDowns)) };
}

test("synthetic four-case Give report validates exact traces without consuming its input", () => {
  const r = fixture(1), before = JSON.stringify(r); assert.equal(validateGiveReport(r), r); assert.equal(JSON.stringify(r), before);
  assert.equal(r.cases[3].beforeCommand.units[1].ended, true);
});
test("Give identity demands observed action 0x0A, actor, active donor and receiver", () => {
  const c = fixture().cases[0]; assert(giveIdentityObserved(c.confirmTrace, c));
  for (const [key, value] of [["actionCode", 9], ["actorId", 2], ["activeUnitId", 2], ["targetId", 4], ["phase", 128]]) {
    const t = copy(c.confirmTrace); t.steps[1].events[1][key] = value; assert(!giveIdentityObserved(t, c));
  }
  const r = fixture(); r.cases[0].attempts[0].identityObserved = false; assert.throws(() => validateGiveReport(r));
});
test("transfer detection needs all three reciprocal identities, not a disappeared donor link", () => {
  const c = fixture().cases[0], after = c.attempts[0].trace.steps.at(-1).after;
  assert(giveTransferObserved(after, c));
  for (const mutate of [s => get(s, c.donorId).rescue = 4, s => get(s, c.receiverId).carrying = false, s => get(s, c.passengerId).rescue = c.donorId,
    s => get(s, c.passengerId).carrying = true, s => get(s, c.receiverId).carried = true]) {
    const s = copy(after); mutate(s); assert(!giveTransferObserved(s, c));
  }
});
test("reject replay drift, missing selection/cancel boundaries and unobserved identity", () => {
  for (const change of [r => r.cases[0].confirmReplay.steps[1].after.units[0].hp--,
    r => r.cases[0].cancelReplay.steps[1].after.units[0].ended = true,
    r => r.cases[0].confirmTrace.steps[0].after.units[0].ended = true,
    r => r.cases[0].cancelTrace = null,
    r => r.cases[0].attempts[0].trace.steps[1].events.splice(1, 1),
    r => r.cases[0].attempts[0].trace.steps[1].events[1].frame = 0]) {
    const r = fixture(); change(r); assert.throws(() => validateGiveReport(r));
  }
});
test("source-derived transfer checks do not prescribe donor Canto/end results after Back", () => {
  const r = fixture();
  for (const c of r.cases) for (const t of [c.confirmTrace, c.confirmReplay]) {
    const u = get(t.steps.at(-1).after, c.donorId); u.canto = !u.canto; u.ended = !u.ended;
  }
  validateGiveReport(r);
});
test("reject unexpected keys at every artifact layer, wrong pins and uncontrolled input", () => {
  for (const change of [r => r.rom = "raw", r => r.provenance.source = { ...GIVE_SOURCE, codeBlob: "a".repeat(40) },
    r => r.reference.romSha1 = "a".repeat(40), r => r.emulator.sourceCommit = "b".repeat(40),
    r => r.cases[0].setupChanges[0].address = 123,
    r => r.cases[0].before.units[0].bytes = [0], r => r.cases[0].before.units[0].inventory[0].source = [],
    r => r.cases[0].before.context.raw = [], r => r.cases[0].attempts[0].trace.steps[0].events[0].memory = [],
    r => r.cases[0].commandInputs[0].key = "WRITE", r => r.cases[0].attempts[0].trace.steps[0].key = "B",
    r => r.cases[0].attempts[0].trace.steps[0].settleFrames = 184, r => r.cases[0].before.units[0].id = 2,
    r => r.cases[0].before.units[0].inventory.pop(), r => r.cases.reverse(),
    r => r.cases[0].setupChanges.pop(), r => r.cases[0].setupChanges[0].after = 35]) {
    const r = fixture(); change(r); assert.throws(() => validateGiveReport(r));
  }
});
test("interrupted candidates remain partial, with computed evidence flags and bounded prefixes", () => {
  const r = fixture(); r.status = "partial"; const c = r.cases[0]; c.status = "probe-error"; c.failureStage = "candidates";
  c.attempts[0].trace.steps.pop(); c.attempts[0].identityObserved = c.attempts[0].transferObserved = false;
  c.selectedMenuDowns = null; c.confirmTrace = c.confirmReplay = c.cancelTrace = c.cancelReplay = null;
  validateGiveReport(r); r.status = "complete"; assert.throws(() => validateGiveReport(r));
});
test("no-transfer candidate scan cannot become completed Give evidence", () => {
  const r = fixture(7), c = r.cases[0]; r.status = "partial"; c.status = "probe-error"; c.failureStage = "candidates";
  c.attempts[7].trace = copy(c.attempts[6].trace); c.attempts[7].trace.steps.splice(0, 0, copy(c.attempts[6].trace.steps[0]));
  c.attempts[7].identityObserved = c.attempts[7].transferObserved = false;
  c.selectedMenuDowns = null; c.confirmTrace = c.confirmReplay = c.cancelTrace = c.cancelReplay = null;
  validateGiveReport(r); c.status = "observed"; c.failureStage = null; assert.throws(() => validateGiveReport(r));
});
test("frame tracing catches transient Give identity before the settled action resets", async () => {
  let frame = 0; const keys = [];
  const reader = { context: async () => ({ ...context(3), targetId: frame >= 2 ? 2 : 0, actionCode: frame === 2 ? 10 : 0 }),
    snapshot: async () => ({ units: [], context: await reader.context() }) };
  const ref = { frames: async (count, key) => { assert.equal(count, 1); keys.push(key); frame++; } };
  const s = await recordGiveStep(ref, reader, giveInput("A"));
  assert.deepEqual(s.events.map(e => [e.frame, e.actionCode]), [[0, 0], [2, 10], [3, 0], [183, 0]]);
  assert.deepEqual(keys.slice(0, 4), [1, 1, 1, 0]); assert.equal(keys.length, 183);
  assert(giveIdentityObserved({ steps: [s] }, GIVE_SPECS[0]));
});
test("trace bounds reject unknown keys, unbounded waits and excessive event churn", async () => {
  let frame = 0; const ref = { frames: async () => frame++ }, reader = { context: async () => ({ ...context(3), targetId: frame % 2 }), snapshot: async () => ({}) };
  await assert.rejects(recordGiveStep(ref, reader, { ...giveInput("A"), settleFrames: 999 }));
  await assert.rejects(recordGiveStep(ref, reader, { ...giveInput("A"), key: "WRITE" }));
  await assert.rejects(recordGiveStep(ref, reader, giveInput("A")), /bounded trace/);
});
test("source-labeled synthetic memory reader exposes only bounded derived unit/context data", async () => {
  const memory = new Map();
  const put = (address, b) => { b.forEach((v, i) => memory.set(address + i, v)); };
  const word = (address, value) => { const b = Buffer.alloc(4); b.writeUInt32LE(value); put(address, b); };
  const bm = 0x0202bbb8, active = 0x03004690;
  for (const literal of [0x08021938, 0x080218d0]) word(literal, active);
  for (const literal of [0x0802193c, 0x080218d4]) word(literal, bm);
  word(active, 0x0202bde0);
  for (let id = 1; id <= 4; id++) {
    const address = 0x0202bd50 + (id - 1) * 0x48, p = 0x08010000 + id * 0x100, j = 0x08020000 + id * 0x100;
    word(0x08b92eb0 + id * 4, address);
    const b = Buffer.alloc(0x48); b.writeUInt32LE(p, 0); b.writeUInt32LE(j, 4); b[0x0b] = id; b[0x12] = b[0x13] = 20; b[0x30] = 0x23;
    b[0x1a] = 1; b[0x1d] = 2; b[0x1e] = 7; b[0x1f] = 30; put(address, b);
    const pb = Buffer.alloc(0x2c), jb = Buffer.alloc(0x2c); pb[4] = id; jb[4] = id + 10; pb[0x13] = 2; jb[0x11] = 5; jb[0x12] = 5;
    pb.writeUInt32LE(id === 1 ? 0 : 1, 0x28); jb.writeUInt32LE(id === 4 ? 0x4202 : 2, 0x28); put(p, pb); put(j, jb);
  }
  put(0x0203a868, Buffer.from([3, 2, 14, 10, 2, 10])); put(bm + 0x3d, [1]); put(0x0202bc07, [0]);
  const read = async (address, count) => Array.from({ length: count }, (_, i) => memory.get(address + i) ?? 0);
  const reader = await makeGiveReader(read), s = await reader.snapshot();
  assert.deepEqual(s.units.map(u => u.aid), [7, 17, 17, 12]); assert.equal(s.units[3].supply, true); assert.equal(s.units[0].mov, 7);
  assert.equal(s.units[0].status, 3); assert.equal(s.units[0].statusTurns, 2); assert.equal(s.context.actionCode, 10); assert.equal(s.context.activeUnitId, 3);
  word(0x080218d4, 0x02030000); await assert.rejects(makeGiveReader(read));
});
test("compact publisher writes one exact file and rejects unsafe paths and excess physical bytes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "give-report-"));
  try {
    const source = join(dir, "input.json"), target = join(dir, "out", GIVE_REPORT_NAME), compact = serializeGiveReport(fixture(7));
    assert(Buffer.byteLength(compact) < GIVE_MAX_REPORT_BYTES); await writeFile(source, compact);
    await publishGiveReport(source, target); assert.equal(await readFile(target, "utf8"), compact);
    assert.deepEqual(await readdir(join(dir, "out")), [GIVE_REPORT_NAME]);
    await assert.rejects(publishGiveReport(source, target)); await assert.rejects(publishGiveReport(source, join(dir, "wrong.json")));
    await symlink(source, join(dir, "input-link")); await assert.rejects(publishGiveReport(join(dir, "input-link"), join(dir, "other", GIVE_REPORT_NAME)));
    await mkdir(join(dir, "unsafe")); await writeFile(join(dir, "unsafe", "raw.state"), "synthetic");
    await assert.rejects(publishGiveReport(source, join(dir, "unsafe", GIVE_REPORT_NAME)));
    await mkdir(join(dir, "real")); await symlink(join(dir, "real"), join(dir, "linked-parent"));
    await assert.rejects(publishGiveReport(source, join(dir, "linked-parent", "nested", GIVE_REPORT_NAME)));
    await writeFile(source, compact + " ".repeat(GIVE_MAX_REPORT_BYTES));
    await assert.rejects(publishGiveReport(source, join(dir, "large", GIVE_REPORT_NAME)));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test("synthetic near-limit compact report round trips while true oversized reports fail closed", () => {
  const r = fixture(7); r.status = "partial";
  for (const c of r.cases) { c.status = "probe-error"; c.failureStage = "proof"; }
  let lastValid = copy(r), crossed = false;
  outer: for (const c of r.cases) for (const t of [...c.attempts.map(a => a.trace), c.confirmTrace, c.confirmReplay, c.cancelTrace, c.cancelReplay]) {
    for (const s of t.steps) {
      const first = s.events[0], end = s.events.at(-1), middle = s.events.find(e => e.frame === 1);
      s.events = [first, ...Array.from({ length: 22 }, (_, index) => index === 0 && middle ? middle :
        { ...copy(first), frame: index + 1, targetId: index + 1 }), end];
      if (Buffer.byteLength(JSON.stringify(r)) > GIVE_MAX_REPORT_BYTES) { crossed = true; break outer; }
      lastValid = copy(r);
    }
  }
  assert(crossed, "fixture reaches the existing physical boundary without expanding the schema");
  const compact = serializeGiveReport(lastValid); assert(Buffer.byteLength(compact) > GIVE_MAX_REPORT_BYTES * .95);
  assert(Buffer.byteLength(JSON.stringify(lastValid, null, 2)) > GIVE_MAX_REPORT_BYTES);
  assert.deepEqual(JSON.parse(compact), lastValid);
  assert.throws(() => serializeGiveReport(r), /bounded derived-fact limit/);
});
test("observer never calls a transfer routine, captures raw artifacts or changes live gameplay", async () => {
  const s = await readFile("tools/reference/observe-fe7-give.mjs", "utf8");
  assert.doesNotMatch(s, /ref\.call\(|ref\.capture\(|src\/rules|writeFile\([^\n]*(?:sav|state|png|gba)/);
  assert.match(s, /downs < 8/); assert.match(s, /recordGiveStep/); assert.match(s, /ref\.load\("give-command"\)/);
  assert.match(s, /serializeGiveReport\(report\)/); assert.match(s, /assert\.deepEqual\(c\.confirmReplay, c\.confirmTrace\)/);
  assert.match(s, /assert\.deepEqual\(c\.cancelReplay, c\.cancelTrace\)/);
});


test("Canto geometry projection returns only set equality, never table content", async () => {
  const literal = Buffer.alloc(4); literal.writeUInt32LE(0x081c3b6c);
  for (const [values, expected] of [
    [[1,0,255,0,0,1,0,255], true], [[0,255,0,1,255,0,1,0], true],
    [[1,1,255,255,1,255,255,1], false], [[1,0,1,0,0,1,0,255], false],
    [[0,0,255,0,0,1,0,255], false], [[2,0,254,0,0,2,0,254], false]
  ]) {
    const calls = [];
    const result = await readCantoGeometry(async (address, size) => {
      calls.push([address, size]); return address === 0x080186ec ? literal : Buffer.from(values);
    });
    assert.deepEqual(calls, [[0x080186ec,4],[0x081c3b6c,8]]);
    assert.deepEqual(result, {orthogonalNeighborSet: expected});
    assert.equal(JSON.stringify(result), `{"orthogonalNeighborSet":${expected}}`);
  }
  await assert.rejects(readCantoGeometry(async () => Buffer.alloc(4)), /layout/);
  await assert.rejects(readCantoGeometry(async address => address === 0x080186ec ? literal : Buffer.alloc(7)), /Incomplete/);
});
test("Give schema2 geometry is exact and schema1 stays unchanged", () => {
  const legacy = fixture(), bytes = serializeGiveReport(legacy);
  assert.equal(serializeGiveReport(JSON.parse(bytes)), bytes);
  for (const observed of [true, false]) {
    const r = {...fixture(), schemaVersion: 2, cantoGeometry: {orthogonalNeighborSet: observed}};
    assert.deepEqual(JSON.parse(serializeGiveReport(r)), r);
    for (const geometry of [null, {}, true, {orthogonalNeighborSet: 1},
      {orthogonalNeighborSet: true, offsets: [[1,0]]}, {orthogonalNeighborSet: true, bytes: '0000'}]) {
      assert.throws(() => validateGiveReport({...r, cantoGeometry: geometry}));
    }
    assert.throws(() => validateGiveReport({...r, schemaVersion: 1}));
    assert.throws(() => validateGiveReport({...r, schemaVersion: 3}));
  }
  const partial = {...fixture(), schemaVersion: 2, status: 'partial', cases: [], cantoGeometry: null};
  assert.equal(validateGiveReport(partial), partial);
  assert.throws(() => validateGiveReport({...partial, status: 'complete'}));
});
test("Give schema2 publication preserves the existing single-file boundary", async () => {
  const dir = await mkdtemp(join(tmpdir(), 'give-geometry-'));
  try {
    const r = {...fixture(), schemaVersion: 2, cantoGeometry: {orthogonalNeighborSet: true}};
    const source = join(dir, 'input.json'), target = join(dir, 'out', GIVE_REPORT_NAME);
    await writeFile(source, serializeGiveReport(r)); await publishGiveReport(source, target);
    assert.equal(await readFile(target, 'utf8'), serializeGiveReport(r));
    assert.deepEqual(await readdir(join(dir, 'out')), [GIVE_REPORT_NAME]);
    assert(Buffer.byteLength(await readFile(target)) <= GIVE_MAX_REPORT_BYTES);
  } finally { await rm(dir, {recursive: true, force: true}); }
});
