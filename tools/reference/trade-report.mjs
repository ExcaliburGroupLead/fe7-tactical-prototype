import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, readdir, lstat } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const ROM_SHA1 = "c735fdbb9e8abe19e0c6a44708df19acc962e204";
export const MGBA_COMMIT = "26b7884bc25a5933960f3cdcd98bac1ae14d42e2";
export const REPORT_NAME = "fe7-trade-observations.json";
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
export function validateTradeReport(report) {
  exact(report, ["schemaVersion", "kind", "status", "capturedAt", "sourceCommit", "reference", "emulator", "provenance", "cases"]);
  choice(report.schemaVersion, [1, 2]); assert.equal(report.kind, "fe7-trade-exploratory");
  choice(report.status, ["complete", "partial"]);
  assert.equal(new Date(report.capturedAt).toISOString(), report.capturedAt);
  if (report.sourceCommit !== null) hash(report.sourceCommit, 40);
  assert.deepEqual(report.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
  exact(report.emulator, ["version", "sourceCommit"]); assert.equal(report.emulator.sourceCommit, MGBA_COMMIT);
  assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(report.emulator.version));
  exact(report.provenance, ["baselineSha256", "historicalManifestSha256"]);
  hash(report.provenance.baselineSha256); hash(report.provenance.historicalManifestSha256);
  const ids = [];
  array(report.cases, 3, entry => {
    exact(entry, ["id", "receiverId", "donorId", "passengerId", "setupChanges", "before", "afterTake", "takeMenuDowns", "trials", ...(report.schemaVersion === 2 ? ["reopenAttempts"] : [])]);
    choice(entry.id, ["mounted-remaining", "foot-receiver", "mounted-exhausted"]); ids.push(entry.id);
    choice(entry.receiverId, [1, 3]); assert.equal(entry.donorId, 2); choice(entry.passengerId, [1, 4]);
    integer(entry.takeMenuDowns, 7);
    array(entry.setupChanges, 5, change => {
      exact(change, ["unitId", "field", "before", "after"]); choice(change.unitId, [1, 2, 3, 4]);
      choice(change.field, ["flags-low", "rescue", "mov-bonus"]); integer(change.before); integer(change.after);
    });
    const units = value => { snapshot(value, true); assert.equal(value.length, 4); };
    units(entry.before); units(entry.afterTake);
    array(entry.trials, 4, trial => {
      exact(trial, ["partnerCandidate", "cancel", "steps"]);
      choice(trial.partnerCandidate, ["default", "down-once"]); bool(trial.cancel);
      array(trial.steps, 30, step => {
        exact(step, ["index", "input", "units"]); integer(step.index, 29);
        choice(step.input, ["ANCHOR", "A", "B", "DOWN"]); units(step.units);
      });
      assert(trial.steps.length > 0); trial.steps.forEach((step, index) => assert.equal(step.index, index));
      const open = ["DOWN", "DOWN", "A", ...(trial.partnerCandidate === "down-once" ? ["DOWN"] : []), "A"];
      const expected = ["ANCHOR", ...open, "DOWN", "A", ...(trial.cancel ? ["B", "B"] : ["DOWN", "A", "B", ...(report.schemaVersion === 1 ? [...open, "DOWN", "A", "DOWN", "A", "B"] : [])]), "B"];
      if (report.status === "complete") assert.deepEqual(trial.steps.map(step => step.input), expected);
      assert.equal(trial.steps[0].input, "ANCHOR"); assert.deepEqual(trial.steps[0].units, entry.afterTake);
    });
    if (report.schemaVersion === 2) {
      array(entry.reopenAttempts, 8, attempt => {
        exact(attempt, ["menuDowns", "steps", "replaySteps"]); integer(attempt.menuDowns, 7);
        array(attempt.steps, 16, step => {
          exact(step, ["index", "input", "units"]); integer(step.index, 15);
          choice(step.input, ["ANCHOR", "A", "B", "DOWN"]); units(step.units);
        });
        assert.deepEqual(attempt.replaySteps, attempt.steps);
        const expected = ["ANCHOR", ...Array(attempt.menuDowns).fill("DOWN"), "A", "A", "DOWN", "A", "DOWN", "A", "B", "B"];
        if (report.status === "complete") assert.deepEqual(attempt.steps.map(step => step.input), expected);
        attempt.steps.forEach((step, index) => assert.equal(step.index, index));
        assert.equal(attempt.steps[0].input, "ANCHOR");
        const first = entry.trials.find(trial => trial.partnerCandidate === "default" && !trial.cancel);
        assert(first); assert.deepEqual(attempt.steps[0].units, first.steps[9].units);
      });
      if (report.status === "complete") assert.deepEqual(entry.reopenAttempts.map(attempt => attempt.menuDowns), entry.id === "mounted-remaining" ? [0,1,2,3,4,5,6,7] : []);
    }
    if (report.status === "complete") {
      assert.deepEqual(entry.trials.map(trial => `${trial.partnerCandidate}:${trial.cancel}`).sort(),
        ["default:false", "default:true", "down-once:false", "down-once:true"]);
    }
  });
  assert.equal(new Set(ids).size, ids.length);
  if (report.status === "complete") assert.equal(report.cases.length, 3);
  assert(Buffer.byteLength(JSON.stringify(report)) <= MAX_REPORT_BYTES);
  return report;
}
export function serializeTradeReport(report) { validateTradeReport(report); return JSON.stringify(report); }
export async function publishTradeReport(input, output) {
  assert.equal(basename(output), REPORT_NAME);
  const stat = await lstat(input); assert(stat.isFile() && !stat.isSymbolicLink() && stat.size <= MAX_REPORT_BYTES);
  const bytes = serializeTradeReport(JSON.parse(await readFile(input, "utf8")));
  await mkdir(dirname(output), { recursive: true });
  assert(!(await lstat(dirname(output))).isSymbolicLink());
  assert.deepEqual(await readdir(dirname(output)), []);
  await writeFile(output, bytes, { flag: "wx" });
  assert.deepEqual(await readdir(dirname(output)), [REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await publishTradeReport(process.argv[2], process.argv[3]);
  console.log("Validated one sanitized Trade observation report.");
}
