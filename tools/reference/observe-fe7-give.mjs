import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { GIVE_SOURCE, GIVE_SPECS, readCantoGeometry, makeGiveReader, giveIdentityObserved, giveTransferObserved, giveInput, recordGiveStep } from "./give-reference.mjs";
import { serializeGiveReport } from "./give-report.mjs";

const directory = ".local-reference/fe7-us";
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const previousBytes = await readFile("docs/reference/fe7-us-observations.json"), previous = JSON.parse(previousBytes);
assert.deepEqual(previous.reference, { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: ROM_SHA1 });
assert(previous.checks.length === 23 && previous.checks.every(c => c.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `give-${Date.now()}.jsonl` });
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const report = { schemaVersion: 2, cantoGeometry: null, kind: "fe7-give-exploratory", status: "partial", capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "") ? process.env.GITHUB_SHA : null,
  reference: previous.reference, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: digest(baseline), historicalManifestSha256: digest(previousBytes), source: GIVE_SOURCE }, cases: [] };

try {
  // Same pinned reference session; only a finite derived geometry fact is published.
  report.cantoGeometry = await readCantoGeometry(ref.read);
  for (const spec of GIVE_SPECS) {
    const c = { ...spec, status: "probe-error", failureStage: "baseline", setupChanges: [], before: null, afterActorSelection: null,
      commandInputs: [], beforeCommand: null, attempts: [], selectedMenuDowns: null,
      confirmTrace: null, confirmReplay: null, cancelTrace: null, cancelReplay: null };
    report.cases.push(c); let stage = "baseline";
    try {
      await ref.load("observed-baseline");
      const play = await ref.read(0x0202bbf8, 32);
      assert.deepEqual([play[14], play[15], play[16], play[17], play[20] & 64, play[27]], [12, 0, 1, 0, 0, 2]);
      stage = "layout"; const reader = await makeGiveReader(ref.read);
      stage = "setup"; const initial = await reader.snapshot();
      assert(initial.units.every(u => u.hp > 0 && !u.ended && !u.carrying && !u.carried && !u.canto && u.status === 0));
      const byId = (s, id) => s.units.find(u => u.id === id);
      assert.deepEqual([byId(initial, 2).x, byId(initial, 2).y], [14, 11]);
      assert.deepEqual([byId(initial, spec.donorId).x, byId(initial, spec.donorId).y], spec.donorId === 3 ? [15, 9] : [15, 11]);
      const change = async (unitId, field, offset, value) => {
        const address = reader.addressOf(unitId), before = (await ref.read(address + offset, 1))[0];
        await ref.write8(address + offset, value & 255);
        c.setupChanges.push({ unitId, field, before, after: value & 255 });
      };
      // Controlled reciprocal carry setup only. All command effects below use
      // normal keys; no action/transfer function is called or state-forced.
      await change(spec.passengerId, "flags-low", 0x0c, 33);
      await change(spec.passengerId, "rescue", 0x1b, spec.donorId);
      await change(spec.donorId, "flags-low", 0x0c, 16);
      await change(spec.donorId, "rescue", 0x1b, spec.passengerId);
      if (spec.id === "mounted-ended-receiver") await change(spec.receiverId, "flags-low", 0x0c, 2);
      if (spec.id === "mounted-exhausted") {
        const bonus = Buffer.from(await ref.read(reader.addressOf(spec.donorId) + 0x1d, 1)).readInt8();
        await change(spec.donorId, "mov-bonus", 0x1d, bonus + 2 - byId(initial, spec.donorId).mov);
      }
      c.before = await reader.snapshot();
      const donor = byId(c.before, spec.donorId), receiver = byId(c.before, spec.receiverId), passenger = byId(c.before, spec.passengerId);
      assert.equal(donor.faction, receiver.faction);
      assert(receiver.aid >= passenger.con && donor.aid >= passenger.con);
      const press = async (key, settleFrames = 40) => {
        c.commandInputs.push({ key, holdFrames: 3, settleFrames }); await ref.press(key, settleFrames, 3);
      };
      const cursor = async (x, y) => {
        c.commandInputs.push({ key: "NONE", holdFrames: 0, settleFrames: 30 }); await ref.frames(30);
        const b = Buffer.from(await ref.read(0x0202bbcc, 4));
        for (const [d, positive, negative] of [[x - b.readInt16LE(0), "RIGHT", "LEFT"], [y - b.readInt16LE(2), "DOWN", "UP"]])
          for (let i = 0; i < Math.abs(d); i++) await press(d > 0 ? positive : negative, 20);
        const a = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.deepEqual([a.readInt16LE(0), a.readInt16LE(2)], [x, y]);
      };
      stage = "movement"; await cursor(donor.x, donor.y); await press("A", 25); c.afterActorSelection = await reader.snapshot();
      await cursor(14, 10); await press("A", 60);
      stage = "command"; c.beforeCommand = await reader.snapshot();
      assert.deepEqual([byId(c.beforeCommand, donor.id).x, byId(c.beforeCommand, donor.id).y], [14, 10]);
      assert.equal(c.beforeCommand.context.activeUnitId, donor.id); assert.equal(c.beforeCommand.context.actorId, donor.id);
      assert.equal(c.beforeCommand.context.movementSpent, 2);
      await ref.save("give-command");

      const startTrace = async () => {
        await ref.load("give-command"); const anchor = await reader.snapshot();
        assert.deepEqual(anchor, c.beforeCommand); return { anchor, steps: [] };
      };
      const runTrace = async (target, keys) => {
        for (const key of keys) target.steps.push(await recordGiveStep(ref, reader, giveInput(key)));
      };
      stage = "candidates";
      for (let downs = 0; downs < 8; downs++) {
        const attempt = { menuDowns: downs, trace: await startTrace(), identityObserved: false, transferObserved: false };
        c.attempts.push(attempt);
        await runTrace(attempt.trace, [...Array(downs).fill("DOWN"), "A", "A"]);
        attempt.identityObserved = giveIdentityObserved(attempt.trace, spec);
        attempt.transferObserved = giveTransferObserved(attempt.trace.steps.at(-1).after, spec);
        if (attempt.identityObserved && attempt.transferObserved) { c.selectedMenuDowns = downs; break; }
      }
      assert.notEqual(c.selectedMenuDowns, null, "No actual action-0x0A Give identified in the bounded candidates");
      const commands = Array(c.selectedMenuDowns).fill("DOWN");
      stage = "confirm-replay";
      for (const key of ["confirmTrace", "confirmReplay"]) {
        c[key] = await startTrace(); await runTrace(c[key], [...commands, "A", "A", "B"]);
      }
      assert.deepEqual(c.confirmReplay, c.confirmTrace);
      stage = "cancel-replay";
      for (const key of ["cancelTrace", "cancelReplay"]) {
        c[key] = await startTrace(); await runTrace(c[key], [...commands, "A", "B", "B"]);
      }
      assert.deepEqual(c.cancelReplay, c.cancelTrace);
      stage = "proof"; c.status = "observed"; c.failureStage = null;
      serializeGiveReport(report);
      console.log(`OBSERVED Give ${spec.id}: action identity, confirmation/Back and cancellation replay captured.`);
    } catch {
      c.status = "probe-error"; c.failureStage = stage;
      // Retain a valid interrupted trace without manufacturing a final outcome.
      for (const attempt of c.attempts) {
        attempt.identityObserved = giveIdentityObserved(attempt.trace, spec);
        attempt.transferObserved = giveTransferObserved(attempt.trace.steps.at(-1)?.after ?? attempt.trace.anchor, spec);
      }
      console.error(`Give ${spec.id} incomplete at ${stage}; no live gameplay acceptance claimed.`);
    }
  }
  report.status = report.cases.every(c => c.status === "observed") ? "complete" : "partial";
} finally {
  try { await writeFile(`${directory}/give-observations.json`, serializeGiveReport(report)); }
  finally { await ref.close(); }
}
if (report.status !== "complete") process.exitCode = 1;
