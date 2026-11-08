import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, readdir, lstat } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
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
  assert(Buffer.isBuffer(pinfo) && pinfo.length === 0x23);
  assert(Buffer.isBuffer(jinfo) && jinfo.length === 5);
  const flags = bytes.readUInt32LE(0x0c);
  return { id: bytes[0x0b], characterId: pinfo[4], classId: jinfo[4], level: bytes.readInt8(8), experience: bytes[9],
    ended: !!(flags & 2), dead: !!(flags & 4),
    stats: { hp: bytes[0x13], maxHp: bytes[0x12], pow: bytes[0x14], skl: bytes[0x15], spd: bytes[0x16], def: bytes[0x17], res: bytes[0x18], lck: bytes[0x19] },
    weaponExperienceSlots: Array.from(bytes.subarray(0x28, 0x30)),
    personalGrowth: Object.fromEntries(growth.map((key, index) => [key, pinfo[0x1c + index]])),
    inventory: Array.from({ length: 5 }, (_, index) => ({ itemId: bytes[0x1e + index * 2], uses: bytes[0x1f + index * 2] })) };
}
function snapshots(value) {
  list(value, 2, unit => {
    exact(unit, ["id", "characterId", "classId", "level", "experience", "ended", "dead", "stats", "weaponExperienceSlots", "personalGrowth", "inventory"]);
    for (const key of ["id", "characterId", "classId", "level", "experience"]) int(unit[key]);
    bool(unit.ended); bool(unit.dead); exact(unit.stats, stats); stats.forEach(key => int(unit.stats[key]));
    assert(unit.stats.hp <= unit.stats.maxHp); exact(unit.personalGrowth, growth); growth.forEach(key => int(unit.personalGrowth[key]));
    assert.equal(unit.weaponExperienceSlots.length, 8); list(unit.weaponExperienceSlots, 8, v => int(v));
    assert.equal(unit.inventory.length, 5); list(unit.inventory, 5, item => { exact(item, ["itemId", "uses"]); int(item.itemId); int(item.uses); });
  });
  if (value.length) assert.deepEqual(value.map(unit => unit.id), [3, 135]);
}
export function validateProgressionReport(report) {
  exact(report, ["schemaVersion", "kind", "status", "capturedAt", "sourceCommit", "reference", "emulator", "provenance", "cases"]);
  assert.equal(report.schemaVersion, 1); assert.equal(report.kind, "fe7-progression-exploratory");
  assert(["complete", "partial"].includes(report.status)); assert.equal(new Date(report.capturedAt).toISOString(), report.capturedAt);
  if (report.sourceCommit !== null) hash(report.sourceCommit, 40);
  assert.deepEqual(report.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
  exact(report.emulator, ["version", "sourceCommit"]); assert.equal(report.emulator.sourceCommit, MGBA_COMMIT);
  assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(report.emulator.version));
  exact(report.provenance, ["baselineSha256", "historicalManifestSha256", "layoutCommit", "layoutBlob"]);
  hash(report.provenance.baselineSha256); hash(report.provenance.historicalManifestSha256);
  assert.equal(report.provenance.layoutCommit, LAYOUT_COMMIT); assert.equal(report.provenance.layoutBlob, LAYOUT_BLOB);
  list(report.cases, 4, entry => {
    exact(entry, ["id", "status", "setupChanges", "inputs", "before", "forecast", "after", "replayAfter", "strikes"]);
    assert(["melee", "cancel-melee", "lethal-target", "experience-99"].includes(entry.id));
    assert(["observed", "probe-error"].includes(entry.status));
    list(entry.setupChanges, 2, change => { exact(change, ["unitId", "field", "before", "after"]); assert([3, 135].includes(change.unitId)); assert(["experience", "hp"].includes(change.field)); int(change.before); int(change.after); });
    list(entry.inputs, 40, input => { exact(input, ["key", "settle"]); assert(["A", "B", "UP", "DOWN", "LEFT", "RIGHT"].includes(input.key)); int(input.settle, 2000); });
    for (const key of ["before", "forecast", "after", "replayAfter"]) { snapshots(entry[key]); if (entry.status === "observed") assert.equal(entry[key].length, 2); }
    list(entry.strikes, 7, strike => { exact(strike, ["defender", "miss", "damage"]); bool(strike.defender); bool(strike.miss); int(strike.damage); });
    if (entry.status === "observed") {
      assert.deepEqual(entry.after, entry.replayAfter);
      // Forecast and movement are not progression operations.
      assert.deepEqual(entry.before, entry.forecast);
      if (entry.id === "cancel-melee") { assert.deepEqual(entry.after, entry.forecast); assert.deepEqual(entry.strikes, []); }
      else assert(entry.after[0].ended && entry.strikes.length > 0);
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
