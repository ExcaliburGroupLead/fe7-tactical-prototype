import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, readdir, lstat } from "node:fs/promises";
import { basename, dirname, resolve, parse } from "node:path";
import { pathToFileURL } from "node:url";
import { ROM_SHA1, MGBA_COMMIT, MAX_REPORT_BYTES } from "./take-report.mjs";
import { GIVE_SOURCE, GIVE_SPECS, GIVE_UNIT_IDS, GIVE_MAX_STEP_FRAMES, giveIdentityObserved, giveTransferObserved, giveInput } from "./give-reference.mjs";

export const GIVE_REPORT_NAME = "fe7-give-observations.json";
export const GIVE_FAILURE_STAGES = ["baseline", "layout", "setup", "movement", "command", "candidates", "confirm-replay", "cancel-replay", "proof"];
export { MAX_REPORT_BYTES as GIVE_MAX_REPORT_BYTES };
const exact = (v, keys) => { assert(v && typeof v === "object" && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), [...keys].sort()); };
const integer = (v, max = 255, min = 0) => assert(Number.isInteger(v) && v >= min && v <= max);
const bool = v => assert.equal(typeof v, "boolean");
const array = (v, max, fn) => { assert(Array.isArray(v) && v.length <= max); v.forEach((x, i) => fn(x, i)); };
const hash = (v, length = 64) => assert(typeof v === "string" && new RegExp(`^[a-f0-9]{${length}}$`).test(v));
const contextKeys = ["activeUnitId", "actorId", "targetId", "movementSpent", "actionCode", "partialActions", "phase"];
const sameUnit = (snapshot, id) => snapshot.units.find(u => u.id === id);
export function validateGiveContext(value) {
  exact(value, contextKeys);
  for (const key of contextKeys) integer(value[key]);
  assert([0, 64, 128, 192].includes(value.phase)); integer(value.partialActions, 15);
}
export function validateGiveSnapshot(value) {
  exact(value, ["units", "context"]); validateGiveContext(value.context);
  array(value.units, 4, u => {
    exact(u, ["id", "characterId", "classId", "faction", "x", "y", "hp", "maxHp", "power", "skill", "speed", "defense", "resistance", "luck", "con", "mov", "aid",
      "ended", "carrying", "carried", "hidden", "canto", "cantoCapable", "supply", "rescue", "status", "statusTurns", "inventory"]);
    for (const key of ["id", "characterId", "classId", "faction", "x", "y", "hp", "maxHp", "power", "skill", "speed", "defense", "resistance", "luck", "con", "mov", "rescue"]) integer(u[key]);
    integer(u.aid, 255, -128); integer(u.status, 15); integer(u.statusTurns, 15);
    for (const key of ["ended", "carrying", "carried", "hidden", "canto", "cantoCapable", "supply"]) bool(u[key]);
    assert.equal(u.faction, u.id & 0xc0); assert(u.hp <= u.maxHp);
    array(u.inventory, 5, item => { exact(item, ["itemId", "uses"]); integer(item.itemId); integer(item.uses); });
    assert.equal(u.inventory.length, 5);
  });
  assert.deepEqual(value.units.map(u => u.id), GIVE_UNIT_IDS);
}
function input(value, movement = false) {
  exact(value, ["key", "holdFrames", "settleFrames"]);
  assert(["A", "B", "UP", "DOWN", "LEFT", "RIGHT", ...(movement ? ["NONE"] : [])].includes(value.key));
  integer(value.holdFrames, 3); integer(value.settleFrames, 180);
  assert.equal(value.holdFrames, value.key === "NONE" ? 0 : 3);
  assert(value.holdFrames + value.settleFrames > 0 && value.holdFrames + value.settleFrames <= GIVE_MAX_STEP_FRAMES);
  if (!movement) assert.deepEqual(value, giveInput(value.key));
}
function trace(value) {
  exact(value, ["anchor", "steps"]); validateGiveSnapshot(value.anchor);
  array(value.steps, 10, (step, i) => {
    exact(step, ["key", "holdFrames", "settleFrames", "events", "after"]);
    input({ key: step.key, holdFrames: step.holdFrames, settleFrames: step.settleFrames }); validateGiveSnapshot(step.after);
    array(step.events, 24, (event, n) => {
      exact(event, ["frame", ...contextKeys]); const { frame, ...c } = event;
      validateGiveContext(c); integer(frame, step.holdFrames + step.settleFrames);
      if (n) assert(frame > step.events[n - 1].frame);
    });
    assert(step.events.length >= 2); assert.equal(step.events[0].frame, 0);
    assert.equal(step.events.at(-1).frame, step.holdFrames + step.settleFrames);
    const { frame: firstFrame, ...first } = step.events[0], { frame: lastFrame, ...last } = step.events.at(-1);
    assert.deepEqual(first, i ? value.steps[i - 1].after.context : value.anchor.context);
    assert.deepEqual(last, step.after.context);
  });
}
const last = t => t.steps.length ? t.steps.at(-1).after : t.anchor;
function path(t, expected, finished) {
  assert(t.steps.length <= expected.length);
  assert.deepEqual(t.steps.map(s => s.key), expected.slice(0, t.steps.length));
  if (finished) assert.equal(t.steps.length, expected.length);
}
const resources = s => s.units.map(({ x, y, ended, carrying, carried, hidden, canto, rescue, ...rest }) => rest);
const carry = s => s.units.map(({ id, carrying, carried, rescue }) => ({ id, carrying, carried, rescue }));

function observedProof(c, spec) {
  assert(c.before && c.afterActorSelection && c.beforeCommand && c.confirmTrace && c.confirmReplay && c.cancelTrace && c.cancelReplay);
  assert.notEqual(c.selectedMenuDowns, null);
  const candidate = c.attempts.find(a => a.menuDowns === c.selectedMenuDowns);
  assert(candidate?.identityObserved && candidate.transferObserved);
  const n = c.selectedMenuDowns, confirmed = c.confirmTrace.steps[n + 1].after;
  const preSelection = n ? c.confirmTrace.steps[n - 1].after : c.confirmTrace.anchor;
  const selection = c.confirmTrace.steps[n].after, cancelled = c.cancelTrace.steps[n + 1].after;
  assert.deepEqual(c.confirmTrace.steps.slice(0, n + 2), candidate.trace.steps);
  assert.deepEqual(c.confirmReplay, c.confirmTrace); assert.deepEqual(c.cancelReplay, c.cancelTrace);
  assert.deepEqual(c.cancelTrace.steps.slice(0, n + 1), c.confirmTrace.steps.slice(0, n + 1));
  const expectedSetup = [
    [spec.passengerId, "flags-low", 33], [spec.passengerId, "rescue", spec.donorId],
    [spec.donorId, "flags-low", 16], [spec.donorId, "rescue", spec.passengerId],
    ...(spec.id === "mounted-ended-receiver" ? [[spec.receiverId, "flags-low", 2]] : []),
    ...(spec.id === "mounted-exhausted" ? [[spec.donorId, "mov-bonus", null]] : [])
  ];
  assert.equal(c.setupChanges.length, expectedSetup.length);
  expectedSetup.forEach(([id, field, value], index) => {
    const change = c.setupChanges[index]; assert.equal(change.unitId, id); assert.equal(change.field, field);
    if (value !== null) assert.equal(change.after, value);
  });
  for (const t of [c.confirmTrace, c.cancelTrace]) {
    assert.equal(t.anchor.context.phase, 0);
    for (const s of t.steps) { assert.equal(s.after.context.phase, 0); for (const e of s.events) assert.equal(e.phase, 0); }
  }
  assert.deepEqual(selection.units, preSelection.units);
  assert.deepEqual(cancelled.units, selection.units);
  assert(!giveTransferObserved(selection, spec)); assert(!giveIdentityObserved(c.cancelTrace, spec));
  assert(giveIdentityObserved(c.confirmTrace, spec) && giveTransferObserved(confirmed, spec));
  assert(giveIdentityObserved({ steps: [c.confirmTrace.steps[n + 1]] }, spec));
  const donor = sameUnit(c.beforeCommand, spec.donorId), receiver = sameUnit(c.beforeCommand, spec.receiverId), passenger = sameUnit(c.beforeCommand, spec.passengerId);
  assert.equal(c.beforeCommand.context.activeUnitId, donor.id); assert.equal(c.beforeCommand.context.actorId, donor.id);
  assert.equal(c.beforeCommand.context.phase, 0); assert.equal(c.beforeCommand.context.partialActions & 1, 0);
  assert.equal(c.beforeCommand.context.actionCode, 0);
  assert.equal(confirmed.context.activeUnitId, donor.id); assert.equal(confirmed.context.actorId, donor.id);
  assert.equal(confirmed.context.actionCode, 0); assert.equal(confirmed.context.partialActions & 1, 1);
  assert.equal(cancelled.context.actionCode, 0); assert.equal(cancelled.context.partialActions & 1, 0);
  assert(donor.carrying && donor.rescue === passenger.id && !donor.carried && !donor.ended && !donor.canto);
  assert(passenger.carried && passenger.rescue === donor.id && !passenger.carrying && passenger.hidden);
  assert(!receiver.carrying && !receiver.carried && !receiver.supply && ![2, 4].includes(receiver.status));
  assert.equal(donor.faction, receiver.faction); assert.equal(passenger.faction, 0);
  assert(receiver.aid >= passenger.con && donor.aid >= passenger.con);
  assert.equal(Math.abs(donor.x - receiver.x) + Math.abs(donor.y - receiver.y), 1);
  assert.equal(receiver.ended, spec.id === "mounted-ended-receiver");
  assert.equal(donor.cantoCapable, spec.id !== "foot-donor");
  assert.equal(c.beforeCommand.context.movementSpent, 2);
  assert(spec.id === "mounted-exhausted" ? donor.mov === 2 : donor.mov > 2);
  assert.deepEqual(resources(confirmed), resources(c.beforeCommand));
  for (const id of [donor.id, receiver.id]) {
    const old = sameUnit(c.beforeCommand, id), current = sameUnit(confirmed, id);
    assert.deepEqual([current.x, current.y, current.ended], [old.x, old.y, old.ended]);
  }
  const given = sameUnit(confirmed, passenger.id);
  assert.deepEqual([given.x, given.y, given.ended, given.hidden], [receiver.x, receiver.y, true, true]);
  const afterBack = last(c.confirmTrace), cancelledBack = last(c.cancelTrace), originalDonor = sameUnit(c.before, donor.id);
  assert(giveTransferObserved(afterBack, spec)); assert.deepEqual(resources(afterBack), resources(c.beforeCommand));
  assert.deepEqual(carry(cancelledBack), carry(c.beforeCommand)); assert.deepEqual(resources(cancelledBack), resources(c.beforeCommand));
  const cancelledDonor = sameUnit(cancelledBack, donor.id), cancelledPassenger = sameUnit(cancelledBack, passenger.id);
  assert.deepEqual([cancelledDonor.x, cancelledDonor.y, cancelledDonor.ended], [originalDonor.x, originalDonor.y, originalDonor.ended]);
  assert.equal(cancelledPassenger.ended, passenger.ended);
  assert.deepEqual(sameUnit(cancelledBack, receiver.id), receiver);
  // Donor ended/Canto after committed Back are observed outputs, not predicted
  // by this validator. The report preserves foot/exhausted/mounted differences.
}

export function validateGiveReport(r) {
  assert(r && [1, 2].includes(r.schemaVersion), "Unsupported Give schema");
  exact(r, ["schemaVersion", "kind", "status", "capturedAt", "sourceCommit", "reference", "emulator", "provenance", "cases", ...(r.schemaVersion === 2 ? ["cantoGeometry"] : [])]);
  if (r.schemaVersion === 2) {
    if (r.cantoGeometry === null) assert.equal(r.status, "partial", "Complete Give report requires geometry fact");
    else { exact(r.cantoGeometry, ["orthogonalNeighborSet"]); bool(r.cantoGeometry.orthogonalNeighborSet); }
  }
  assert.equal(r.kind, "fe7-give-exploratory"); assert(["complete", "partial"].includes(r.status));
  assert.equal(new Date(r.capturedAt).toISOString(), r.capturedAt); if (r.sourceCommit !== null) hash(r.sourceCommit, 40);
  assert.deepEqual(r.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
  exact(r.emulator, ["version", "sourceCommit"]); assert.equal(r.emulator.sourceCommit, MGBA_COMMIT);
  assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(r.emulator.version));
  exact(r.provenance, ["baselineSha256", "historicalManifestSha256", "source"]);
  hash(r.provenance.baselineSha256); hash(r.provenance.historicalManifestSha256); assert.deepEqual(r.provenance.source, GIVE_SOURCE);
  array(r.cases, 4, (c, index) => {
    exact(c, ["id", "status", "failureStage", "donorId", "receiverId", "passengerId", "setupChanges", "before", "afterActorSelection", "commandInputs", "beforeCommand", "attempts", "selectedMenuDowns", "confirmTrace", "confirmReplay", "cancelTrace", "cancelReplay"]);
    const spec = GIVE_SPECS[index]; for (const key of ["id", "donorId", "receiverId", "passengerId"]) assert.equal(c[key], spec[key]);
    assert(["observed", "probe-error"].includes(c.status)); assert(c.status === "observed" ? c.failureStage === null : GIVE_FAILURE_STAGES.includes(c.failureStage));
    array(c.setupChanges, 6, change => {
      exact(change, ["unitId", "field", "before", "after"]); assert(GIVE_UNIT_IDS.includes(change.unitId));
      assert(["flags-low", "rescue", "mov-bonus"].includes(change.field)); integer(change.before); integer(change.after);
      assert(change.field !== "mov-bonus" || (change.unitId === spec.donorId && spec.id === "mounted-exhausted"));
    });
    assert.equal(new Set(c.setupChanges.map(x => `${x.unitId}:${x.field}`)).size, c.setupChanges.length);
    for (const key of ["before", "afterActorSelection", "beforeCommand"]) if (c[key] !== null) validateGiveSnapshot(c[key]);
    array(c.commandInputs, 40, i => input(i, true));
    array(c.attempts, 8, (a, i) => {
      exact(a, ["menuDowns", "trace", "identityObserved", "transferObserved"]); assert.equal(a.menuDowns, i);
      trace(a.trace); assert.deepEqual(a.trace.anchor, c.beforeCommand); path(a.trace, [...Array(i).fill("DOWN"), "A", "A"], c.status === "observed");
      bool(a.identityObserved); bool(a.transferObserved);
      assert.equal(a.identityObserved, giveIdentityObserved(a.trace, spec)); assert.equal(a.transferObserved, giveTransferObserved(last(a.trace), spec));
    });
    if (c.selectedMenuDowns !== null) integer(c.selectedMenuDowns, 7);
    for (const key of ["confirmTrace", "confirmReplay", "cancelTrace", "cancelReplay"]) if (c[key] !== null) {
      assert.notEqual(c.selectedMenuDowns, null); trace(c[key]); assert.deepEqual(c[key].anchor, c.beforeCommand);
      path(c[key], [...Array(c.selectedMenuDowns).fill("DOWN"), "A", ...(key.startsWith("confirm") ? ["A", "B"] : ["B", "B"])], c.status === "observed");
    }
    if (c.status === "observed") observedProof(c, spec);
  });
  if (r.status === "complete") assert(r.cases.length === 4 && r.cases.every(c => c.status === "observed"));
  assert(Buffer.byteLength(JSON.stringify(r)) <= MAX_REPORT_BYTES, "Give report exceeds the existing bounded derived-fact limit");
  return r;
}
export const serializeGiveReport = r => JSON.stringify(validateGiveReport(r));

async function noSymlinkAncestors(path) {
  let current = resolve(path);
  while (current !== parse(current).root) {
    try { assert(!(await lstat(current)).isSymbolicLink(), "Symlink paths are not publication targets"); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    current = dirname(current);
  }
}
export async function publishGiveReport(inputPath, outputPath) {
  assert.equal(basename(outputPath), GIVE_REPORT_NAME);
  await noSymlinkAncestors(inputPath); await noSymlinkAncestors(outputPath);
  const st = await lstat(inputPath); assert(st.isFile() && !st.isSymbolicLink() && st.size <= MAX_REPORT_BYTES);
  const bytes = serializeGiveReport(JSON.parse(await readFile(inputPath, "utf8")));
  await mkdir(dirname(outputPath), { recursive: true }); assert.deepEqual(await readdir(dirname(outputPath)), []);
  await writeFile(outputPath, bytes, { flag: "wx" }); assert.deepEqual(await readdir(dirname(outputPath)), [GIVE_REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await publishGiveReport(process.argv[2], process.argv[3]);
  console.log("Validated one compact sanitized Give observation report.");
}
