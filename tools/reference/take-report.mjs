import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, readdir, lstat } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const ROM_SHA1 = "c735fdbb9e8abe19e0c6a44708df19acc962e204";
export const MGBA_COMMIT = "26b7884bc25a5933960f3cdcd98bac1ae14d42e2";
export const REPORT_NAME = "fe7-take-observations.json";
export const MAX_REPORT_BYTES = 1024 * 1024;
const exact = (value, keys) => { assert(value && typeof value === "object" && !Array.isArray(value)); assert.deepEqual(Object.keys(value).sort(), [...keys].sort()); };
const integer = (value, max = 255) => assert(Number.isInteger(value) && value >= 0 && value <= max);
const bool = value => assert.equal(typeof value, "boolean");
const choice = (value, values) => assert(values.includes(value));
const hash = (value, length = 64) => assert(typeof value === "string" && new RegExp(`^[a-f0-9]{${length}}$`).test(value));
const array = (value, max, validate) => { assert(Array.isArray(value) && value.length <= max); value.forEach(validate); };
const inputs = value => array(value, 40, key => choice(key, ["A", "B", "UP", "DOWN", "LEFT", "RIGHT"]));
function snapshot(value, strict = false) {
  if (strict && value.length) assert.deepEqual(value.map(unit => unit.id), [1, 2, 3, 4]);
  array(value, 4, unit => {
    exact(unit, ["id", "x", "y", "hp", "maxHp", "con", "mov", "ended", "carrying", "carried", "hidden", "canto", "rescue", "inventory"]);
    for (const field of ["id", "x", "y", "hp", "maxHp", "con", "mov", "rescue"]) integer(unit[field]);
    for (const field of ["ended", "carrying", "carried", "hidden", "canto"]) bool(unit[field]);
    if (strict) assert.equal(unit.inventory.length, 5);
    array(unit.inventory, 5, item => { exact(item, ["itemId", "uses"]); integer(item.itemId); integer(item.uses); });
  });
}
const hasTransfer = (units, entry) => {
  const receiver = units.find(unit => unit.id === entry.receiverId), donor = units.find(unit => unit.id === entry.donorId), passenger = units.find(unit => unit.id === entry.passengerId);
  return !!(receiver && donor && passenger && receiver.rescue === entry.passengerId && receiver.carrying &&
    donor.rescue === 0 && !donor.carrying && passenger.rescue === entry.receiverId && passenger.carried);
};
/** Strict allowlist, not a blacklist/redaction of arbitrary emulator output. */
export function validateTakeReport(report) {
  exact(report, ["schemaVersion", "kind", "status", "capturedAt", "sourceCommit", "reference", "emulator", "provenance", "cases"]);
  choice(report.schemaVersion, [1, 2]); assert.equal(report.kind, "fe7-take-exploratory");
  const strict = report.schemaVersion === 2;
  const units = value => snapshot(value, strict);
  choice(report.status, ["complete", "partial"]);
  assert.equal(new Date(report.capturedAt).toISOString(), report.capturedAt);
  if (report.sourceCommit !== null) hash(report.sourceCommit, 40);
  exact(report.reference, ["game", "region", "route", "difficulty", "romSha1"]);
  assert.deepEqual(report.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
  exact(report.emulator, ["version", "sourceCommit"]); assert.equal(report.emulator.sourceCommit, MGBA_COMMIT);
  assert(typeof report.emulator.version === "string" && /^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(report.emulator.version));
  exact(report.provenance, ["baselineSha256", "historicalManifestSha256"]);
  hash(report.provenance.baselineSha256); hash(report.provenance.historicalManifestSha256);
  array(report.cases, 16, entry => {
    exact(entry, ["id", "status", "receiverId", "donorId", "passengerId", "receiverAid", "setupChanges", "before", "takeAttempts", "takeFound", "afterTake", "continuations", ...(strict ? ["beforeCommand", "cancelAttempt"] : [])]);
    assert(typeof entry.id === "string" && /^[a-z0-9-]{1,80}$/.test(entry.id));
    choice(entry.status, ["observed", "probe-error"]);
    for (const key of ["receiverId", "donorId", "passengerId", "receiverAid"]) integer(entry[key]);
    array(entry.setupChanges, 20, change => {
      exact(change, ["unitId", "field", "before", "after"]); integer(change.unitId);
      choice(change.field, ["flags-low", "rescue", "con-bonus", "mov-bonus"]); integer(change.before); integer(change.after);
    });
    units(entry.before);
    if (strict) units(entry.beforeCommand);
    array(entry.takeAttempts, 8, attempt => {
      exact(attempt, ["menuDowns", "inputs", "transferred", ...(strict ? ["beforeSelection", "afterSelection", "after"] : [])]);
      integer(attempt.menuDowns, 7); inputs(attempt.inputs); bool(attempt.transferred);
      if (strict) {
        assert.deepEqual(attempt.inputs, [...Array(attempt.menuDowns).fill("DOWN"), "A", "A"]);
        for (const key of ["beforeSelection", "afterSelection", "after"]) { units(attempt[key]); assert.equal(attempt[key].length, 4); }
        assert.equal(attempt.transferred, hasTransfer(attempt.after, entry));
      }
    });
    bool(entry.takeFound); units(entry.afterTake);
    if (strict) {
      const found = entry.takeAttempts.find(attempt => attempt.transferred);
      assert.equal(entry.takeFound, !!found);
      if (found) assert.deepEqual(entry.afterTake, found.after);
      else assert.deepEqual(entry.afterTake, []);
      if (entry.cancelAttempt !== null) {
        const cancel = entry.cancelAttempt;
        exact(cancel, ["inputs", "beforeSelection", "afterSelection", "afterCancel", "afterBack", "transferBeforeCancel"]);
        assert(found); inputs(cancel.inputs);
        assert.deepEqual(cancel.inputs, [...Array(found.menuDowns).fill("DOWN"), "A", "B", "B"]);
        for (const key of ["beforeSelection", "afterSelection", "afterCancel", "afterBack"]) { units(cancel[key]); assert.equal(cancel[key].length, 4); }
        bool(cancel.transferBeforeCancel); assert.equal(cancel.transferBeforeCancel, hasTransfer(cancel.afterSelection, entry));
      }
      if (entry.status === "observed") {
        assert.equal(entry.before.length, 4); assert.equal(entry.beforeCommand.length, 4);
        assert(entry.takeAttempts.length > 0);
        if (found) assert(entry.cancelAttempt !== null);
      }
    }
    array(entry.continuations, 17, continuation => {
      exact(continuation, ["kind", "menuDowns", "inputs", "after", "afterBack", "dropObserved", "exchangedUnits"]);
      choice(continuation.kind, ["back", "drop-candidate", "trade-candidate"]); integer(continuation.menuDowns, 7);
      inputs(continuation.inputs); units(continuation.after); units(continuation.afterBack); bool(continuation.dropObserved);
      array(continuation.exchangedUnits, 4, id => integer(id));
    });
  });
  if (report.status === "complete") assert(report.cases.length > 0 && report.cases.every(entry => entry.status === "observed"));
  assert(Buffer.byteLength(JSON.stringify(report)) <= MAX_REPORT_BYTES, "Report exceeds the bounded derived-fact limit");
  return report;
}
/** Use the same bounded bytes for observation output and artifact publication.
 * Pretty-printing can expand a valid compact report beyond the file-size cap. */
export function serializeTakeReport(report) {
  validateTakeReport(report);
  return JSON.stringify(report);
}
export async function publishTakeReport(input, output) {
  assert.equal(basename(output), REPORT_NAME);
  const inputStat = await lstat(input);
  assert(inputStat.isFile() && !inputStat.isSymbolicLink() && inputStat.size <= MAX_REPORT_BYTES);
  const report = validateTakeReport(JSON.parse(await readFile(input, "utf8")));
  await mkdir(dirname(output), { recursive: true });
  assert(!(await lstat(dirname(output))).isSymbolicLink());
  assert.deepEqual(await readdir(dirname(output)), [], "Refuse a report directory containing any other files");
  await writeFile(output, serializeTakeReport(report), { flag: "wx" });
  assert.deepEqual(await readdir(dirname(output)), [REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await publishTakeReport(process.argv[2], process.argv[3]);
  console.log("Validated one sanitized Take observation report; no raw artifacts selected.");
}
