import { test } from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readdir, readFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MGBA_COMMIT, ROM_SHA1, REPORT_NAME, validateTakeReport, publishTakeReport } from "./take-report.mjs";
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
test("workflow uploads the exact sanitized report only, guarded to private same-repository runs", async () => {
  const workflow = await readFile(".github/workflows/reference-mechanics.yml", "utf8");
  assert.match(workflow, /github\.event\.repository\.private == true/);
  assert.match(workflow, /head\.repo\.full_name == github\.repository/);
  assert.match(workflow, /persist-credentials: false/);
  assert.equal((workflow.match(/uses: actions\/upload-artifact/g) ?? []).length, 1);
  assert.match(workflow, /path: reference-report\/fe7-take-observations\.json\n/);
  assert.match(workflow, /steps\.sanitize\.outcome == 'success'/);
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
