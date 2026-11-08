import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, readdir, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { LAYOUT_COMMIT, LAYOUT_BLOB, REPORT_NAME, PROGRESSION_REPORT_MAX_BYTES, serializeProgressionReport, readProgressionSlot, decodeProgressionUnit, validateProgressionReport, publishProgressionReport } from "./progression-report.mjs";
const unit = id => {
  const bytes = Buffer.alloc(0x48), pinfo = Buffer.alloc(0x23), jinfo = Buffer.alloc(5);
  bytes[0x0b] = id; bytes[8] = 2; bytes[9] = 17; bytes[0x12] = 23; bytes[0x13] = 18;
  for (let index = 0; index < 6; index++) bytes[0x14 + index] = 5 + index;
  bytes[0x1e] = 20; bytes[0x1f] = 46;
  for (let index = 0; index < 8; index++) bytes[0x28 + index] = index + 1;
  pinfo[4] = 11; jinfo[4] = 7;
  for (let index = 0; index < 7; index++) pinfo[0x1c + index] = 10 + index;
  return decodeProgressionUnit(bytes, pinfo, jinfo);
};
const fixture = () => ({ schemaVersion: 1, kind: "fe7-progression-exploratory", status: "complete", capturedAt: "2026-11-08T00:00:00.000Z", sourceCommit: null,
  reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 },
  emulator: { version: "0.10.5", sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: "a".repeat(64), historicalManifestSha256: "b".repeat(64), layoutCommit: LAYOUT_COMMIT, layoutBlob: LAYOUT_BLOB },
  cases: ["melee", "cancel-melee", "lethal-target", "experience-99"].map(id => {
    const before = [unit(3), unit(135)], after = structuredClone(before);
    if (id !== "cancel-melee") { after[0].ended = true; after[0].experience = 18; after[0].weaponExperienceSlots[0]++; }
    return { id, status: "observed", setupChanges: [], inputs: [{ key: id === "cancel-melee" ? "B" : "A", settle: 1800 }],
      before, forecast: structuredClone(before), after, replayAfter: structuredClone(after),
      strikes: id === "cancel-melee" ? [] : [{ defender: false, miss: false, damage: 10 }] };
  }) });
test("decoder uses verified numeric level EXP WEXP and single-POW growth fields only", () => {
  const value = unit(3);
  assert.equal(value.id, 3); assert.equal(value.characterId, 11); assert.equal(value.classId, 7);
  assert.equal(value.level, 2); assert.equal(value.experience, 17);
  assert.deepEqual(value.weaponExperienceSlots, [1,2,3,4,5,6,7,8]);
  assert.deepEqual(value.stats, { hp:18, maxHp:23, pow:5, skl:6, spd:7, def:8, res:9, lck:10 });
  assert.deepEqual(value.personalGrowth, { hp:10, pow:11, skl:12, spd:13, def:14, res:15, lck:16 });
  assert.equal(value.inventory.length, 5); assert.deepEqual(value.inventory[0], { itemId:20, uses:46 });
  assert.throws(() => decodeProgressionUnit(Buffer.alloc(0x49), Buffer.alloc(0x23), Buffer.alloc(5)));
});
test("strict sanitizer accepts synthetic derived facts without mutating them", () => {
  const report = fixture(), before = JSON.stringify(report);
  assert.equal(validateProgressionReport(report), report); assert.equal(JSON.stringify(report), before);
});
test("rejects raw fields at every permitted nested observation boundary", () => {
  for (const key of ["rom", "bytes", "state", "screenshot", "log", "source"]) for (const location of [
    report => report, report => report.provenance, report => report.cases[0], report => report.cases[0].before[0],
    report => report.cases[0].forecast[0].stats, report => report.cases[0].after[0].personalGrowth,
    report => report.cases[0].after[0].inventory[0], report => report.cases[0].strikes[0], report => report.cases[0].inputs[0]
  ]) { const report = fixture(); location(report)[key] = [1,2,3]; assert.throws(() => validateProgressionReport(report)); }
});
test("rejects altered source pins, unsupported cases, missing slots and false replay or forecast claims", () => {
  const changes = [
    r => { r.provenance.layoutBlob = "c".repeat(40); }, r => { r.reference.romSha1 = "d".repeat(40); },
    r => { r.emulator.sourceCommit = "e".repeat(40); }, r => { r.cases[0].id = "promotion"; },
    r => { r.cases[0].before[0].weaponExperienceSlots.pop(); }, r => { r.cases[0].before[0].inventory.pop(); },
    r => { r.cases[0].forecast[0].experience++; }, r => { r.cases[0].replayAfter[0].experience++; },
    r => { r.cases[1].strikes = [{defender:false, miss:false, damage:0}]; },
    r => { r.cases[0].inputs[0].key = "write8"; }, r => { r.cases[0].inputs[0].settle = 999999; },
    r => { r.cases.push(r.cases[0]); }, r => { r.cases[0].before[1].id = 3; },
  ];
  for (const change of changes) { const report = fixture(); change(report); assert.throws(() => validateProgressionReport(report)); }
});
test("partial failures retain bounded earlier data but cannot become a complete run", () => {
  const report = fixture(); report.status = "partial"; report.cases[3].status = "probe-error";
  report.cases[3].after = []; report.cases[3].replayAfter = []; validateProgressionReport(report);
  report.status = "complete"; assert.throws(() => validateProgressionReport(report));
});
test("publisher writes one safe file and refuses raw siblings, symlinks and re-publication", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "fe7-progression-report-"));
  try {
    const source = join(temporary, "input.json"), target = join(temporary, "safe", REPORT_NAME);
    await writeFile(source, JSON.stringify(fixture())); await publishProgressionReport(source, target);
    assert.deepEqual(await readdir(join(temporary, "safe")), [REPORT_NAME]);
    const output = await readFile(target, "utf8");
    assert.equal(output, serializeProgressionReport(fixture()));
    assert(Buffer.byteLength(output) <= PROGRESSION_REPORT_MAX_BYTES);
    assert.equal(output.split("\n").length, 2);
    assert.deepEqual(JSON.parse(output), fixture());
    await assert.rejects(() => publishProgressionReport(source, target));
    await mkdir(join(temporary, "unsafe")); await writeFile(join(temporary, "unsafe", "raw.state"), "fixture");
    await assert.rejects(() => publishProgressionReport(source, join(temporary, "unsafe", REPORT_NAME)));
    await symlink(source, join(temporary, "link.json"));
    await assert.rejects(() => publishProgressionReport(join(temporary, "link.json"), join(temporary, "other", REPORT_NAME)));
    await assert.rejects(() => publishProgressionReport(source, join(temporary, "wrong.json")));
  } finally { await rm(temporary, { recursive: true, force: true }); }
});
test("observer keeps its bounded controlled setup separate from ordinary A/B inputs", async () => {
  const source = await readFile("tools/reference/observe-fe7-progression.mjs", "utf8");
  assert.match(source, /"experience-99"/); assert.match(source, /entry\.setupChanges\.push/);
  assert.match(source, /entry\.inputs\.push/); assert.match(source, /const replay = await resolve/);
  assert.doesNotMatch(source, /ref\.call\(|ref\.capture\(/);
});


test("exact compact byte cap includes the newline and rejects expansion beyond it", async () => {
  // Synthetic permitted version suffix fills the limit without adding raw or
  // unknown fields. It is not an emulator identity observed in a real run.
  const report = fixture(); report.emulator.version = "0.10.5+";
  const room = PROGRESSION_REPORT_MAX_BYTES - Buffer.byteLength(`${JSON.stringify(report)}\n`);
  report.emulator.version += "x".repeat(room);
  const output = serializeProgressionReport(report);
  assert.equal(Buffer.byteLength(output), PROGRESSION_REPORT_MAX_BYTES);
  assert(Buffer.byteLength(`${JSON.stringify(report, null, 2)}\n`) > PROGRESSION_REPORT_MAX_BYTES);
  const temporary = await mkdtemp(join(tmpdir(), "fe7-progression-limit-"));
  try {
    const source = join(temporary, "input.json"), target = join(temporary, "safe", REPORT_NAME);
    await writeFile(source, output); await publishProgressionReport(source, target);
    assert.equal((await readFile(target)).byteLength, PROGRESSION_REPORT_MAX_BYTES);
    assert.equal(await readFile(target, "utf8"), output);
  } finally { await rm(temporary, { recursive: true, force: true }); }
  report.emulator.version += "x";
  assert.throws(() => serializeProgressionReport(report), /serialized byte limit/);
});

test("observer uses the same validated compact writer as the publisher", async () => {
  const source = await readFile("tools/reference/observe-fe7-progression.mjs", "utf8");
  assert.match(source, /writeFile\([^;]*serializeProgressionReport\(report\)/);
  assert.doesNotMatch(source, /JSON\.stringify\(report/);
});


test("cleared enemy slots are explicit and never dereference an absent character pointer", async () => {
  let reads = 0;
  assert.deepEqual(await readProgressionSlot(135, Buffer.alloc(0x48), async () => { reads++; throw Error("must not read"); }), {id:135, vacant:true});
  assert.equal(reads, 0);
  const bytes = Buffer.alloc(0x48); bytes.writeUInt32LE(0x08001000, 0); bytes.writeUInt32LE(0x08002000, 4); bytes[0x0b] = 135;
  const read = async (address, length) => { reads++; assert([0x08001000, 0x08002000].includes(address)); return Buffer.alloc(length); };
  assert.equal((await readProgressionSlot(135, bytes, read)).id, 135); assert.equal(reads, 2);
  await assert.rejects(() => readProgressionSlot(3, bytes, read));
  bytes.writeUInt32LE(0, 4); await assert.rejects(() => readProgressionSlot(135, bytes, read));
  bytes.writeUInt32LE(0x01000000, 0); await assert.rejects(() => readProgressionSlot(135, bytes, read));
});
const fixtureV2 = () => {
  const report = fixture(); report.schemaVersion = 2;
  for (const entry of report.cases) entry.failureStage = null;
  return report;
};
test("v2 accepts a replayed vacant lethal target only with actual lethal strike facts", () => {
  const report = fixtureV2(), entry = report.cases[2];
  entry.before[1].stats.hp = 1; entry.forecast[1].stats.hp = 1;
  entry.after[1] = {id:135, vacant:true}; entry.replayAfter[1] = {id:135, vacant:true};
  validateProgressionReport(report);
  for (const change of [
    r => { r.cases[2].strikes[0].miss = true; },
    r => { r.cases[2].strikes[0].damage = 0; },
    r => { r.cases[2].strikes[0].defender = true; },
    r => { r.cases[2].after[1].stats = {hp:0}; },
    r => { r.cases[2].forecast[1] = {id:135, vacant:true}; },
    r => { r.cases[2].replayAfter[1] = structuredClone(r.cases[2].before[1]); },
  ]) { const invalid = structuredClone(report); change(invalid); assert.throws(() => validateProgressionReport(invalid)); }
});
test("v2 reports bounded failure stages, never arbitrary exception messages", () => {
  const report = fixtureV2(); report.status = "partial";
  const entry = report.cases[2]; entry.status = "probe-error"; entry.failureStage = "first-result";
  entry.after = []; entry.replayAfter = []; validateProgressionReport(report);
  entry.failureStage = "raw exception dump"; assert.throws(() => validateProgressionReport(report));
  entry.failureStage = null; assert.throws(() => validateProgressionReport(report));
});

test("v3 decodes signed class power and combined verified character/class attributes", async () => {
  const bytes = Buffer.alloc(0x48), pinfo = Buffer.alloc(0x2c), jinfo = Buffer.alloc(0x2c);
  bytes[0x0b] = 3; bytes.writeUInt32LE(0x08001000, 0); bytes.writeUInt32LE(0x08002000, 4);
  pinfo.writeUInt32LE((1 << 15) | (1 << 3), 0x28);
  jinfo.writeUInt32LE((1 << 8) | (1 << 25), 0x28); jinfo.writeInt8(-2, 0x1a);
  const result = await readProgressionSlot(3, bytes, async (address, size) => {
    assert.equal(size, 0x2c); return address === 0x08001000 ? pinfo : jinfo;
  });
  assert.equal(result.classPower, -2);
  assert.deepEqual(result.attributes, {promoted:true, boss:true, thief:true, assassin:true});
  assert(!Object.hasOwn(result, "rawAttributes"));
});
const fixtureV3 = () => {
  const report = fixtureV2(); report.schemaVersion = 3;
  for (const entry of report.cases) for (const key of ["before", "forecast", "after", "replayAfter"])
    for (const unit of entry[key]) { unit.classPower = 3; unit.attributes = {promoted:false, boss:false, thief:false, assassin:false}; }
  return report;
};
test("v3 requires exact derived reward metadata without inferring values or weakening old schemas", () => {
  validateProgressionReport(fixtureV3());
  for (const change of [
    r => { delete r.cases[0].before[0].classPower; },
    r => { r.cases[0].before[0].classPower = 128; },
    r => { r.cases[0].before[0].classPower = 1.5; },
    r => { r.cases[0].before[0].attributes.boss = 1; },
    r => { r.cases[0].before[0].attributes.bytes = [1,2]; },
    r => { r.schemaVersion = 2; },
  ]) { const report = fixtureV3(); change(report); assert.throws(() => validateProgressionReport(report)); }
  // Zero/negative class power is permitted as a fact, never silently corrected
  // to a convenient formula divisor. Policy eligibility owns its interpretation.
  const zero = fixtureV3(); for (const entry of zero.cases) for (const key of ["before", "forecast", "after", "replayAfter"])
    for (const unit of entry[key]) unit.classPower = 0;
  validateProgressionReport(zero);
});


import { REWARD_CODE_BLOB, ITEM_TABLE, decodeBattleRewardMetadata, readBattleRewardMetadata, validateRewardSnapshot } from "./progression-reward-metadata.mjs";
function rewardUnit(id) {
  const battle = Buffer.alloc(0x80), character = Buffer.alloc(0x2c), job = Buffer.alloc(0x34), item = Buffer.alloc(0x24);
  battle[0xb] = id; battle[0x13] = 10; battle.writeUInt16LE(0x2d01, 0x48); battle[0x7b] = 2; battle[0x7c] = 1;
  battle[0x50] = 0; battle[0x52] = 1; battle.writeUInt32LE(1, 0x4c); item[0x20] = 7;
  character.writeUInt32LE(0x01000000, 0x28); job[0x2c] = 31;
  return { battle, character, job, item, decoded: decodeBattleRewardMetadata(battle, character, job, item) };
}
const rewardSnapshotFixture = () => ({ units: [3, 135].map(id => rewardUnit(id).decoded), playRewardsDisabled: false, bmRewardsDisabled: false, specialBattleWexp: false, silencerHitRecorded: false });
const fixtureV4 = () => {
  const report = fixtureV3(); report.schemaVersion = 4; report.provenance.rewardCodeBlob = REWARD_CODE_BLOB;
  for (const entry of report.cases) entry.rewardSnapshots = { forecast: rewardSnapshotFixture(), after: rewardSnapshotFixture(), replayAfter: rewardSnapshotFixture() };
  return report;
};
test("v4 rewards preserve direct signed counter, final-boss/damage flags, post-use item and class bases", () => {
  const { battle, character, job, item, decoded } = rewardUnit(3);
  assert.equal(decoded.countedAttempts, 2); assert.equal(decoded.postUseItem.experiencePerCount, 7);
  assert.equal(decoded.classBaseWeaponExperienceSlots[0], 31); assert(decoded.finalBoss && decoded.positiveDamageRecorded);
  battle[0x7b] = 255; battle.writeUInt16LE(0, 0x48); item[7] = 4;
  const empty = decodeBattleRewardMetadata(battle, character, job, item);
  assert.equal(empty.countedAttempts, -1); assert.equal(empty.postUseItem.categoryIndex, 255);
  assert.equal(empty.postUseItem.experiencePerCount, 7); // No invented zero-item WEXP rule.
});
test("v4 item lookup uses actual post-use low byte and verified36-byte stride", async () => {
  const f = rewardUnit(3); f.battle.writeUInt32LE(0x08001000, 0); f.battle.writeUInt32LE(0x08002000, 4);
  const requests = [];
  const result = await readBattleRewardMetadata(0x0203a3f0, async (address, count) => {
    requests.push([address, count]);
    if (address === 0x0203a3f0) return f.battle;
    if (address === 0x08001000) return f.character;
    if (address === 0x08002000) return f.job;
    assert.equal(address, ITEM_TABLE + 36); assert.equal(count, 36); return f.item;
  });
  assert.equal(result.postUseItem.itemId, 1); assert.equal(requests.length, 4);
});
test("v4 requires exact bounded reward metadata, source provenance and full reward replay", () => {
  validateProgressionReport(fixtureV4());
  for (const change of [
    r => { r.cases[0].rewardSnapshots.after.units[0].postUseItem.bytes = [1]; },
    r => { r.cases[0].rewardSnapshots.after.units[0].countedAttempts = 128; },
    r => { r.cases[0].rewardSnapshots.after.units[0].classBaseWeaponExperienceSlots.pop(); },
    r => { r.cases[0].rewardSnapshots.after.units[0].positiveDamageRecorded = 1; },
    r => { r.cases[0].rewardSnapshots.replayAfter.units[0].postUseItem.itemId++; },
    r => { r.cases[0].rewardSnapshots.after = null; },
    r => { r.provenance.rewardCodeBlob = "a".repeat(40); },
    r => { r.schemaVersion = 3; },
  ]) { const report = fixtureV4(); change(report); assert.throws(() => validateProgressionReport(report)); }
  assert.throws(() => validateRewardSnapshot({ ...rewardSnapshotFixture(), rawFlags: 0 }));
});


test("v5 explicitly cleared cancel scratch slots do not weaken live-unit cancellation or replay", async () => {
  const cleared = await readBattleRewardMetadata(0x0203a470, async (address, count) => { assert.equal(address, 0x0203a470); assert.equal(count, 0x80); return Buffer.alloc(0x80); }, true);
  assert.deepEqual(cleared, {battleSlot:"target", vacant:true});
  await assert.rejects(readBattleRewardMetadata(0x0203a470, async () => Buffer.alloc(0x80)));
  const report = fixtureV4(); report.schemaVersion = 5;
  const cancel = report.cases.find(c => c.id === "cancel-melee");
  cancel.rewardSnapshots.after.units[1] = cleared; cancel.rewardSnapshots.replayAfter.units[1] = structuredClone(cleared);
  validateProgressionReport(report);
  for (const change of [
    r => { r.schemaVersion = 4; },
    r => { r.cases[0].rewardSnapshots.after.units[1] = cleared; },
    r => { r.cases.find(c => c.id === "cancel-melee").rewardSnapshots.forecast.units[1] = cleared; },
    r => { r.cases.find(c => c.id === "cancel-melee").rewardSnapshots.replayAfter.units[1] = rewardUnit(135).decoded; },
    r => { r.cases.find(c => c.id === "cancel-melee").after[0].experience++; },
  ]) { const copy = structuredClone(report); change(copy); assert.throws(() => validateProgressionReport(copy)); }
});


test("reward reader emits only bounded pointer-class failure codes, never raw addresses", async () => {
  for (const [pointer, kind] of [[0, "null"], [0x02001000, "ram"], [0xffffffff, "other"]]) {
    const f = rewardUnit(3); f.battle.writeUInt32LE(0x08001000, 0); f.battle.writeUInt32LE(pointer, 4);
    await assert.rejects(readBattleRewardMetadata(0x0203a3f0, async () => f.battle, true), error => {
      assert.equal(error.rewardReadFailure, `reward-actor-class-${kind}`);
      assert(!error.message.includes(pointer.toString(16))); return true;
    });
  }
  const report = fixtureV4(); report.status = "partial"; report.cases[0].status = "probe-error"; report.cases[0].failureStage = "reward-target-class-null";
  validateProgressionReport(report); report.cases[0].failureStage = "reward-target-0xdeadbeef"; assert.throws(() => validateProgressionReport(report));
});


test("v6 only accepts evidenced target class-null after cancel and requires exact replay", async () => {
  const f = rewardUnit(135); f.battle.writeUInt32LE(0x08001000, 0); f.battle.writeUInt32LE(0, 4);
  const cleared = await readBattleRewardMetadata(0x0203a470, async () => f.battle, true, true);
  assert.deepEqual(cleared, {battleSlot:"target", unavailable:"class-null"});
  await assert.rejects(readBattleRewardMetadata(0x0203a470, async () => f.battle, true));
  await assert.rejects(readBattleRewardMetadata(0x0203a3f0, async () => f.battle, true, true));
  f.battle.writeUInt32LE(0xffffffff, 0); await assert.rejects(readBattleRewardMetadata(0x0203a470, async () => f.battle, true, true));
  const report = fixtureV4(); report.schemaVersion = 6;
  const cancel = report.cases.find(c => c.id === "cancel-melee");
  cancel.rewardSnapshots.after.units[1] = cleared; cancel.rewardSnapshots.replayAfter.units[1] = structuredClone(cleared);
  validateProgressionReport(report);
  for (const change of [
    r => { r.schemaVersion = 5; },
    r => { r.cases[0].rewardSnapshots.after.units[1] = cleared; },
    r => { r.cases.find(c => c.id === "cancel-melee").rewardSnapshots.forecast.units[1] = cleared; },
    r => { r.cases.find(c => c.id === "cancel-melee").rewardSnapshots.replayAfter.units[1] = rewardUnit(135).decoded; },
    r => { r.cases.find(c => c.id === "cancel-melee").after[0].experience++; },
  ]) { const copy = structuredClone(report); change(copy); assert.throws(() => validateProgressionReport(copy)); }
});
