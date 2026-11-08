import { test } from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readdir, readFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MGBA_COMMIT, ROM_SHA1, REPORT_NAME, MAX_REPORT_BYTES, validateTakeReport, serializeTakeReport, publishTakeReport } from "./take-report.mjs";
const fixture = () => ({ schemaVersion: 1, kind: "fe7-take-exploratory", status: "partial", capturedAt: "2026-11-07T00:00:00.000Z", sourceCommit: null,
  reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 },
  emulator: { version: "0.10.5", sourceCommit: MGBA_COMMIT }, provenance: { baselineSha256: "a".repeat(64), historicalManifestSha256: "b".repeat(64) }, cases: [] });
const unit = () => ({ id: 1, x: 14, y: 10, hp: 18, maxHp: 18, con: 7, mov: 5, ended: false, carrying: false, carried: true,
  hidden: true, canto: false, rescue: 3, inventory: [{ itemId: 9, uses: 40 }] });
const observed = () => ({ id: "fixture-only", status: "observed", receiverId: 3, donorId: 2, passengerId: 1, receiverAid: 15,
  setupChanges: [{ unitId: 1, field: "rescue", before: 0, after: 2 }], before: [unit()], takeAttempts: [{ menuDowns: 0, inputs: ["A", "A"], transferred: true }],
  takeFound: true, afterTake: [unit()], continuations: [{ kind: "back", menuDowns: 0, inputs: ["B", "B"], after: [unit()], afterBack: [unit()], dropObserved: false, exchangedUnits: [] }] });

test("accepts only the bounded derived-fact schema, without claiming fixture evidence", () => {
  const report = fixture(); report.cases.push(observed());
  assert.equal(validateTakeReport(report), report);
});
test("rejects raw state, screenshots, logs, ROM fields and unexpected nested keys", () => {
  for (const key of ["rom", "state", "bytes", "screenshot", "log", "source"]) {
    const root = fixture(); root[key] = "forbidden"; assert.throws(() => validateTakeReport(root));
    const nested = fixture(); nested.cases.push(observed()); nested.cases[0].before[0][key] = [1, 2, 3];
    assert.throws(() => validateTakeReport(nested));
  }
});
test("rejects a different ROM, emulator pin, uncontrolled input or unbounded data", () => {
  const rom = fixture(); rom.reference.romSha1 = "c".repeat(40); assert.throws(() => validateTakeReport(rom));
  const pin = fixture(); pin.emulator.sourceCommit = "d".repeat(40); assert.throws(() => validateTakeReport(pin));
  const input = fixture(); input.cases.push(observed()); input.cases[0].takeAttempts[0].inputs.push("write8"); assert.throws(() => validateTakeReport(input));
  const big = fixture(); big.cases = Array.from({ length: 17 }, observed); assert.throws(() => validateTakeReport(big));
  const empty = fixture(); empty.status = "complete"; assert.throws(() => validateTakeReport(empty));
});
test("publisher writes exactly one sanitized file and refuses extra files, symlinks and wrong names", async () => {
  const temporary = await mkdtemp(join(tmpdir(), "fe7-take-report-"));
  try {
    const source = join(temporary, "input.json"), target = join(temporary, "clean", REPORT_NAME);
    await writeFile(source, JSON.stringify(fixture())); await publishTakeReport(source, target);
    assert.deepEqual(await readdir(join(temporary, "clean")), [REPORT_NAME]);
    assert.deepEqual(JSON.parse(await readFile(target, "utf8")), fixture());
    await assert.rejects(() => publishTakeReport(source, target));
    await mkdir(join(temporary, "unsafe")); await writeFile(join(temporary, "unsafe", "raw.state"), "fixture-only");
    await assert.rejects(() => publishTakeReport(source, join(temporary, "unsafe", REPORT_NAME)));
    await symlink(source, join(temporary, "linked.json")); await assert.rejects(() => publishTakeReport(join(temporary, "linked.json"), join(temporary, "other", REPORT_NAME)));
    await assert.rejects(() => publishTakeReport(source, join(temporary, "wrong.txt")));
  } finally { await rm(temporary, { recursive: true, force: true }); }
});
test("each private observer uploads only its own validated artifact; the gate uploads nothing", async () => {
  const workflow = await readFile(".github/workflows/reference-mechanics.yml", "utf8");
  const jobs = workflow.slice(workflow.indexOf("jobs:\n") + 6).split(/^  (?=[a-z][\w-]*:\n)/m).filter(part => part.trim());
  assert.equal(jobs.length, 10);
  const validation = jobs.find(job => job.startsWith("validate-reports:\n"));
  assert(validation, "The one additional job must be the report/gate validator");
  assert.match(validation, /github\.event\.repository\.private == true/);
  assert.match(validation, /head\.repo\.full_name == github\.repository/);
  assert.match(validation, /persist-credentials: false/);
  assert.match(validation, /run: node --test tools\/reference\/\*report\.test\.mjs tools\/reference\/ci-observation-gate\.test\.mjs/);
  assert.match(validation, /run: node tools\/reference\/ci-observation-gate\.mjs/);
  assert.doesNotMatch(validation, /upload-artifact|observe-fe7|run: rm|secrets\./);
  const observers = jobs.filter(job => job !== validation);
  assert.equal(observers.length, 9);
  assert.match(workflow, /cancel-in-progress: false/);
  const allowed = new Map([
    ["observe-promotion", { sanitize: "sanitize-promotion", path: "promotion-report/fe7-promotion-observations.json", name: "fe7-promotion-sanitized-observations", tool: "promotion-report.mjs" }],
    ["observe-give", { sanitize: "sanitize-give", path: "give-report/fe7-give-observations.json", name: "fe7-give-sanitized-observations", tool: "give-report.mjs" }],
    ["observe-staff", { sanitize: "sanitize-staff", path: "staff-report/fe7-staff-observations.json", name: "fe7-staff-sanitized-observations", tool: "staff-report.mjs" }],
    ["observe", { sanitize: "sanitize", path: "reference-report/fe7-take-observations.json", name: "fe7-take-sanitized-observations", tool: "take-report.mjs" }],
    ["observe-progression-growth", { sanitize: "sanitize-progression-growth", path: "progression-growth-report/fe7-progression-growth-observations.json", name: "fe7-progression-growth-sanitized-observations", tool: "progression-growth-report.mjs" }],
    ["observe-progression", { sanitize: "sanitize-progression", path: "progression-report/fe7-progression-observations.json", name: "fe7-progression-sanitized-observations", tool: "progression-report.mjs" }],
    ["observe-trade", { sanitize: "sanitize-trade", path: "trade-report/fe7-trade-observations.json", name: "fe7-trade-sanitized-observations", tool: "trade-report.mjs" }],
    ["observe-poison-boundaries", { sanitize: "sanitize-poison-boundaries", path: "artifacts/poison-boundaries/fe7-poison-boundaries.json", name: "fe7-poison-boundaries-sanitized-observations", tool: "conditions-boundaries-report.mjs" }],
    ["observe-conditions", { sanitize: "sanitize-conditions", path: "artifacts/conditions/fe7-conditions-observations.json", name: "fe7-conditions-sanitized-observations", tool: "conditions-report.mjs" }]
  ]);
  for (const job of observers) {
    const name = job.match(/^([\w-]+):/)[1], rule = allowed.get(name);
    assert(rule, `Unexpected reference job ${name}`); allowed.delete(name);
    assert.match(job, /github\.event\.repository\.private == true/);
    assert.match(job, /head\.repo\.full_name == github\.repository/);
    assert.match(job, /persist-credentials: false/);
    assert.equal((job.match(/uses: actions\/upload-artifact/g) ?? []).length, 1);
    assert.deepEqual([...job.matchAll(/^          path: (.+)$/gm)].map(match => match[1]), [rule.path]);
    const upload = job.slice(job.indexOf("uses: actions/upload-artifact"));
    assert(upload.includes(`name: ${rule.name}\n`));
    assert(job.includes(`if: always() && steps.${rule.sanitize}.outcome == 'success'\n        uses: actions/upload-artifact`));
    assert(job.includes(`run: node tools/reference/${rule.tool} `));
    assert(job.includes(` ${rule.path}\n`));
  }
  assert.equal(allowed.size, 0);
  assert.match(workflow, /permissions:\n  contents: read\n/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.doesNotMatch(workflow, /pull_request_target|secrets\.|include-hidden-files: true/);
});

test("Linux strict-C11 driver build exposes the POSIX path limit", { skip: process.platform !== "linux" }, async () => {
  const build = await readFile("tools/reference/build.mjs", "utf8");
  assert.match(build, /-D_POSIX_C_SOURCE=200809L/);
  const result = spawnSync("cc", ["-std=c11", "-Werror", "-D_POSIX_C_SOURCE=200809L", "-x", "c", "-fsyntax-only", "-"], {
    input: "#include <limits.h>\nint path_boundary[PATH_MAX];\n", encoding: "utf8"
  });
  assert.equal(result.error, undefined); assert.equal(result.status, 0, result.stderr);
});

// Synthetic sanitizer fixtures only, not reference observations.
const confirmation = () => {
  const report = fixture(); report.schemaVersion = 2; report.status = "complete";
  const before = [1, 2, 3, 4].map(id => ({ ...unit(), id, x: 12 + id, y: 10,
    carrying: id === 2, carried: id === 1, hidden: id === 1, rescue: id === 1 ? 2 : id === 2 ? 1 : 0,
    inventory: Array.from({ length: 5 }, (_, index) => ({ itemId: index === 0 ? 9 : 0, uses: index === 0 ? 40 : 0 })) }));
  const command = structuredClone(before); command[2].x = 14;
  const after = structuredClone(command);
  Object.assign(after[0], { rescue: 3, ended: true, x: 14, y: 10 });
  Object.assign(after[1], { rescue: 0, carrying: false });
  Object.assign(after[2], { rescue: 1, carrying: true });
  report.cases = [{ ...observed(), before, beforeCommand: command, afterTake: after,
    takeAttempts: [{ menuDowns: 0, inputs: ["A", "A"], beforeSelection: structuredClone(command),
      afterSelection: structuredClone(command), after: structuredClone(after), transferred: true }],
    cancelAttempt: { inputs: ["A", "B", "B"], beforeSelection: structuredClone(command), afterSelection: structuredClone(command),
      afterCancel: structuredClone(command), afterBack: structuredClone(before), transferBeforeCancel: false }, continuations: [] }];
  return report;
};
test("v2 keeps command, selection, confirmation and cancellation facts separate", () => {
  const report = confirmation(), before = JSON.stringify(report);
  assert.equal(validateTakeReport(report), report); assert.equal(JSON.stringify(report), before);
  assert.equal(report.cases[0].takeAttempts[0].beforeSelection[0].ended, false);
  assert.equal(report.cases[0].afterTake[0].ended, true);
  // A candidate may transfer on the first press: its cancellation flag must
  // describe that fact, not automatically claim B was an uncommitted cancel.
  const early = confirmation(), entry = early.cases[0];
  entry.takeAttempts[0].afterSelection = structuredClone(entry.afterTake);
  entry.cancelAttempt.afterSelection = structuredClone(entry.afterTake);
  entry.cancelAttempt.transferBeforeCancel = true;
  validateTakeReport(early);
});
test("v2 rejects missing snapshots, extra fields, inconsistent transfer flags and forged input paths", () => {
  const mutations = [
    entry => { delete entry.beforeCommand; },
    entry => { entry.beforeCommand = []; },
    entry => { entry.beforeCommand[0].rawBytes = [1, 2]; },
    entry => { entry.takeAttempts[0].beforeSelection.pop(); },
    entry => { entry.takeAttempts[0].afterSelection[1].id = 1; },
    entry => { entry.takeAttempts[0].afterSelection[0].inventory.pop(); },
    entry => { entry.takeAttempts[0].after[0].screenshot = "raw"; },
    entry => { entry.takeAttempts[0].transferred = false; },
    entry => { entry.takeAttempts[0].inputs = ["B", "A"]; },
    entry => { entry.afterTake[0].hp--; },
    entry => { entry.cancelAttempt = null; },
    entry => { entry.cancelAttempt.afterCancel[0].log = "raw"; },
    entry => { entry.cancelAttempt.inputs.push("A"); },
    entry => { entry.cancelAttempt.transferBeforeCancel = true; },
  ];
  for (const mutate of mutations) { const report = confirmation(); mutate(report.cases[0]); assert.throws(() => validateTakeReport(report)); }
});
test("v2 distinguishes bounded negative search and partial capture from confirmation", () => {
  const negative = confirmation(), entry = negative.cases[0];
  entry.takeFound = false; entry.afterTake = []; entry.cancelAttempt = null;
  entry.takeAttempts[0].after = structuredClone(entry.beforeCommand); entry.takeAttempts[0].transferred = false;
  validateTakeReport(negative);
  const partial = confirmation(); partial.status = "partial";
  partial.cases[0].status = "probe-error"; partial.cases[0].cancelAttempt = null;
  validateTakeReport(partial);
  partial.status = "complete"; assert.throws(() => validateTakeReport(partial));
});


test("near-limit v2 observation and artifact use the same compact validated bytes", async () => {
  const report = confirmation();
  const example = report.cases[0];
  example.takeAttempts = Array.from({ length: 8 }, (_, menuDowns) => ({ ...structuredClone(example.takeAttempts[0]),
    menuDowns, inputs: [...Array(menuDowns).fill("DOWN"), "A", "A"], transferred: menuDowns === 7,
    after: structuredClone(menuDowns === 7 ? example.afterTake : example.beforeCommand) }));
  example.cancelAttempt.inputs = [...Array(7).fill("DOWN"), "A", "B", "B"];
  report.cases = [];
  const continuation = { kind: "drop-candidate", menuDowns: 0, inputs: ["A", "A", "B"],
    after: structuredClone(example.afterTake), afterBack: structuredClone(example.afterTake), dropObserved: false, exchangedUnits: [] };
  let lastValid = structuredClone(report);
  outer: for (let index = 0; index < 16; index++) {
    const entry = structuredClone(example); entry.id = `synthetic-size-boundary-${index}`;
    report.cases.push(entry);
    if (Buffer.byteLength(JSON.stringify(report)) > MAX_REPORT_BYTES) break;
    lastValid = structuredClone(report);
    for (let count = 0; count < 17; count++) {
      entry.continuations.push(structuredClone(continuation));
      if (Buffer.byteLength(JSON.stringify(report)) > MAX_REPORT_BYTES) break outer;
      lastValid = structuredClone(report);
    }
  }
  const compact = serializeTakeReport(lastValid);
  assert(Buffer.byteLength(compact) > MAX_REPORT_BYTES * .95, "fixture exercises the actual size boundary");
  assert(Buffer.byteLength(compact) <= MAX_REPORT_BYTES);
  assert(Buffer.byteLength(JSON.stringify(lastValid, null, 2)) > MAX_REPORT_BYTES, "old pretty encoding reproduces the overflow");
  assert.throws(() => serializeTakeReport(report), /bounded derived-fact limit/);
  const temporary = await mkdtemp(join(tmpdir(), "fe7-take-limit-"));
  try {
    const source = join(temporary, "observed.json"), target = join(temporary, "clean", REPORT_NAME);
    await writeFile(source, compact); await publishTakeReport(source, target);
    const artifact = await readFile(target, "utf8");
    assert.equal(artifact, compact); assert(Buffer.byteLength(artifact) <= MAX_REPORT_BYTES);
    // Oversized physical input is still rejected even if whitespace could be stripped.
    await writeFile(source, JSON.stringify(lastValid, null, 2));
    await assert.rejects(() => publishTakeReport(source, join(temporary, "second", REPORT_NAME)));
    const observer = await readFile("tools/reference/observe-fe7-take.mjs", "utf8");
    assert.match(observer, /writeFile\(`\$\{directory\}\/take-observations\.json`, serializeTakeReport\(report\)\)/);
  } finally { await rm(temporary, { recursive: true, force: true }); }
});
