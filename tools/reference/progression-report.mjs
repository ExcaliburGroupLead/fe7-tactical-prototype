import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, readdir, lstat } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { REWARD_CODE_BLOB, REWARD_READ_FAILURES, validateRewardSnapshot } from "./progression-reward-metadata.mjs";
export const LAYOUT_COMMIT = "5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b";
export const LAYOUT_BLOB = "c5188e85f98e4b68c942ec41907662964a0d4e4d";
export const REPORT_NAME = "fe7-progression-observations.json";
export const PROGRESSION_REPORT_MAX_BYTES = 128 * 1024;
const exact = (v, keys) => { assert(v && typeof v === "object" && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), [...keys].sort()); };
const int = (v, max = 255) => assert(Number.isInteger(v) && v >= 0 && v <= max);
const bool = v => assert.equal(typeof v, "boolean");
const hash = (v, n = 64) => assert(typeof v === "string" && new RegExp(`^[a-f0-9]{${n}}$`).test(v));
const list = (v, n, check) => { assert(Array.isArray(v) && v.length <= n); v.forEach(check); };
const stats = ["hp", "maxHp", "pow", "skl", "spd", "def", "res", "lck"];
const growth = ["hp", "pow", "skl", "spd", "def", "res", "lck"];
/** Numeric fields only, from pinned include/unit.h; no source/ROM bytes escape. */
export function decodeProgressionUnit(bytes, pinfo, jinfo) {
  assert(Buffer.isBuffer(bytes) && bytes.length === 0x48);
  assert(Buffer.isBuffer(pinfo) && Buffer.isBuffer(jinfo));
  const rewardMetadata = pinfo.length === 0x2c && jinfo.length === 0x2c;
  assert(rewardMetadata || (pinfo.length === 0x23 && jinfo.length === 5));
  const flags = bytes.readUInt32LE(0x0c);
  const result = { id: bytes[0x0b], characterId: pinfo[4], classId: jinfo[4], level: bytes.readInt8(8), experience: bytes[9],
    ended: !!(flags & 2), dead: !!(flags & 4),
    stats: { hp: bytes[0x13], maxHp: bytes[0x12], pow: bytes[0x14], skl: bytes[0x15], spd: bytes[0x16], def: bytes[0x17], res: bytes[0x18], lck: bytes[0x19] },
    weaponExperienceSlots: Array.from(bytes.subarray(0x28, 0x30)),
    personalGrowth: Object.fromEntries(growth.map((key, index) => [key, pinfo[0x1c + index]])),
    inventory: Array.from({ length: 5 }, (_, index) => ({ itemId: bytes[0x1e + index * 2], uses: bytes[0x1f + index * 2] })) };
  if (rewardMetadata) {
    const attributes = pinfo.readUInt32LE(0x28) | jinfo.readUInt32LE(0x28);
    result.classPower = jinfo.readInt8(0x1a);
    result.attributes = { promoted: !!(attributes & (1 << 8)), boss: !!(attributes & (1 << 15)),
      thief: !!(attributes & (1 << 3)), assassin: !!(attributes & (1 << 25)) };
  }
  return result;
}
/** A defeated enemy slot may be cleared by the game's unit lifecycle. Never
 * invent post-death EXP/stats from its earlier record or dereference NULL. */
export async function readProgressionSlot(id, bytes, read) {
  assert(Buffer.isBuffer(bytes) && bytes.length === 0x48);
  const pinfo = bytes.readUInt32LE(0), jinfo = bytes.readUInt32LE(4);
  if (pinfo === 0) return { id, vacant: true };
  for (const pointer of [pinfo, jinfo]) assert(pointer >= 0x08000000 && pointer + 0x2c <= 0x0a000000);
  const result = decodeProgressionUnit(bytes, Buffer.from(await read(pinfo, 0x2c)), Buffer.from(await read(jinfo, 0x2c)));
  assert.equal(result.id, id); return result;
}
export const PROGRESSION_FAILURE_STAGES = ["baseline", "setup", "before", "forecast-input", "forecast-read", "forecast-purity", "save", "confirm", "first-result", "settled-result", "settle-proof", "strikes", "replay-load", "replay-proof", "action-proof", ...REWARD_READ_FAILURES];
function snapshots(value, allowVacant = false, rewardMetadata = false) {
  list(value, 2, unit => {
    if (allowVacant && unit.vacant === true) { exact(unit, ["id", "vacant"]); int(unit.id); return; }
    exact(unit, ["id", "characterId", "classId", "level", "experience", "ended", "dead", "stats", "weaponExperienceSlots", "personalGrowth", "inventory", ...(rewardMetadata ? ["classPower", "attributes"] : [])]);
    for (const key of ["id", "characterId", "classId", "level", "experience"]) int(unit[key]);
    if (rewardMetadata) {
      assert(Number.isInteger(unit.classPower) && unit.classPower >= -128 && unit.classPower <= 127);
      exact(unit.attributes, ["promoted", "boss", "thief", "assassin"]); Object.values(unit.attributes).forEach(bool);
    }
    bool(unit.ended); bool(unit.dead); exact(unit.stats, stats); stats.forEach(key => int(unit.stats[key]));
    assert(unit.stats.hp <= unit.stats.maxHp); exact(unit.personalGrowth, growth); growth.forEach(key => int(unit.personalGrowth[key]));
    assert.equal(unit.weaponExperienceSlots.length, 8); list(unit.weaponExperienceSlots, 8, v => int(v));
    assert.equal(unit.inventory.length, 5); list(unit.inventory, 5, item => { exact(item, ["itemId", "uses"]); int(item.itemId); int(item.uses); });
  });
  if (value.length) assert.deepEqual(value.map(unit => unit.id), [3, 135]);
}
export function validateProgressionReport(report) {
  exact(report, ["schemaVersion", "kind", "status", "capturedAt", "sourceCommit", "reference", "emulator", "provenance", "cases"]);
  assert([1, 2, 3, 4, 5, 6].includes(report.schemaVersion)); const v2 = report.schemaVersion >= 2; assert.equal(report.kind, "fe7-progression-exploratory");
  assert(["complete", "partial"].includes(report.status)); assert.equal(new Date(report.capturedAt).toISOString(), report.capturedAt);
  if (report.sourceCommit !== null) hash(report.sourceCommit, 40);
  assert.deepEqual(report.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
  exact(report.emulator, ["version", "sourceCommit"]); assert.equal(report.emulator.sourceCommit, MGBA_COMMIT);
  assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(report.emulator.version));
  exact(report.provenance, ["baselineSha256", "historicalManifestSha256", "layoutCommit", "layoutBlob", ...(report.schemaVersion >= 4 ? ["rewardCodeBlob"] : [])]);
  hash(report.provenance.baselineSha256); hash(report.provenance.historicalManifestSha256);
  assert.equal(report.provenance.layoutCommit, LAYOUT_COMMIT); assert.equal(report.provenance.layoutBlob, LAYOUT_BLOB);
  if (report.schemaVersion >= 4) assert.equal(report.provenance.rewardCodeBlob, REWARD_CODE_BLOB);
  list(report.cases, 4, entry => {
    exact(entry, ["id", "status", "setupChanges", "inputs", "before", "forecast", "after", "replayAfter", "strikes", ...(v2 ? ["failureStage"] : []), ...(report.schemaVersion >= 4 ? ["rewardSnapshots"] : [])]);
    assert(["melee", "cancel-melee", "lethal-target", "experience-99"].includes(entry.id));
    assert(["observed", "probe-error"].includes(entry.status));
    if (v2) { if (entry.status === "observed") assert.equal(entry.failureStage, null); else assert(PROGRESSION_FAILURE_STAGES.includes(entry.failureStage)); }
    list(entry.setupChanges, 2, change => { exact(change, ["unitId", "field", "before", "after"]); assert([3, 135].includes(change.unitId)); assert(["experience", "hp"].includes(change.field)); int(change.before); int(change.after); });
    list(entry.inputs, 40, input => { exact(input, ["key", "settle"]); assert(["A", "B", "UP", "DOWN", "LEFT", "RIGHT"].includes(input.key)); int(input.settle, 2000); });
    for (const key of ["before", "forecast", "after", "replayAfter"]) { snapshots(entry[key], v2 && entry.id === "lethal-target" && ["after", "replayAfter"].includes(key), report.schemaVersion >= 3); if (entry.status === "observed") assert.equal(entry[key].length, 2); }
    if (report.schemaVersion >= 4) {
      exact(entry.rewardSnapshots, ["forecast", "after", "replayAfter"]);
      Object.entries(entry.rewardSnapshots).forEach(([key, value]) => validateRewardSnapshot(value, report.schemaVersion >= 5 && entry.id === "cancel-melee" && key !== "forecast", report.schemaVersion >= 6 && entry.id === "cancel-melee" && key !== "forecast"));
      if (entry.status === "observed") {
        assert(Object.values(entry.rewardSnapshots).every(value => value !== null));
        assert.deepEqual(entry.rewardSnapshots.after, entry.rewardSnapshots.replayAfter);
      }
    }
    list(entry.strikes, 7, strike => { exact(strike, ["defender", "miss", "damage"]); bool(strike.defender); bool(strike.miss); int(strike.damage); });
    if (entry.status === "observed") {
      assert.deepEqual(entry.after, entry.replayAfter);
      // Forecast and movement are not progression operations.
      assert.deepEqual(entry.before, entry.forecast);
      if (entry.id === "cancel-melee") { assert.deepEqual(entry.after, entry.forecast); assert.deepEqual(entry.strikes, []); }
      else {
        assert(entry.after[0].ended && entry.strikes.length > 0);
        if (entry.after[1].vacant) assert(entry.id === "lethal-target" && entry.strikes.filter(strike => !strike.defender && !strike.miss).reduce((sum, strike) => sum + strike.damage, 0) >= entry.forecast[1].stats.hp, "Vacant target requires actual lethal strike evidence");
      }
    }
  });
  assert.equal(new Set(report.cases.map(entry => entry.id)).size, report.cases.length);
  if (report.status === "complete") assert(report.cases.length === 4 && report.cases.every(entry => entry.status === "observed"));
  assert(Buffer.byteLength(`${JSON.stringify(report)}\n`) <= PROGRESSION_REPORT_MAX_BYTES, "Progression report exceeds its complete serialized byte limit");
  return report;
}
/** Validate the exact compact bytes written by both capture and publication.
 * Include the final newline in the cap; pretty-printing must not expand output. */
export function serializeProgressionReport(report) {
  validateProgressionReport(report);
  return `${JSON.stringify(report)}\n`;
}
export async function publishProgressionReport(input, output) {
  assert.equal(basename(output), REPORT_NAME);
  const source = await lstat(input); assert(source.isFile() && !source.isSymbolicLink() && source.size <= PROGRESSION_REPORT_MAX_BYTES);
  const report = validateProgressionReport(JSON.parse(await readFile(input, "utf8")));
  await mkdir(dirname(output), { recursive: true }); assert(!(await lstat(dirname(output))).isSymbolicLink());
  assert.deepEqual(await readdir(dirname(output)), []);
  await writeFile(output, serializeProgressionReport(report), { flag: "wx" });
  assert.deepEqual(await readdir(dirname(output)), [REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await publishProgressionReport(process.argv[2], process.argv[3]);
  console.log("Validated one bounded sanitized progression report; no raw artifacts selected.");
}
