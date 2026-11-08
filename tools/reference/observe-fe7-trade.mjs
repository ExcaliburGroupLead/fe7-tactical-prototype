import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";
import { ROM_SHA1, MGBA_COMMIT, serializeTradeReport } from "./trade-report.mjs";

const directory = ".local-reference/fe7-us";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const previousBytes = await readFile("docs/reference/fe7-us-observations.json");
const previous = JSON.parse(previousBytes);
assert.equal(previous.reference.romSha1, ROM_SHA1);
assert(previous.checks.length === 23 && previous.checks.every(check => check.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `trade-${Date.now()}.jsonl` });
const word = async address => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const press = (key, settle = 40) => ref.press(key, settle, 3);
const addressOf = id => word(0x08b92eb0 + id * 4);
const unit = async id => {
  const address = await addressOf(id), bytes = Buffer.from(await ref.read(address, 72));
  assert(address >= 0x02000000 && address + 72 <= 0x02040000);
  const klass = bytes.readUInt32LE(4), character = bytes.readUInt32LE(0);
  assert(klass >= 0x08000000 && klass < 0x0a000000 && character >= 0x08000000 && character < 0x0a000000);
  const cls = Buffer.from(await ref.read(klass + 0x11, 2));
  const characterCon = Buffer.from(await ref.read(character + 0x13, 1)).readInt8();
  const flags = bytes.readUInt32LE(12);
  return { id, x: bytes[16], y: bytes[17], hp: bytes[19], maxHp: bytes[18],
    con: cls.readInt8(0) + characterCon + bytes.readInt8(26), mov: cls.readInt8(1) + bytes.readInt8(29),
    ended: !!(flags & 2), carrying: !!(flags & 16), carried: !!(flags & 32), hidden: !!(flags & 1), canto: !!(flags & 64), rescue: bytes[27],
    inventory: Array.from({ length: 5 }, (_, index) => ({ itemId: bytes[30 + index * 2], uses: bytes[31 + index * 2] })) };
};
const snapshot = () => Promise.all([1, 2, 3, 4].map(unit));
const cursor = async (x, y) => {
  await ref.frames(30);
  const before = Buffer.from(await ref.read(0x0202bbcc, 4));
  for (const [distance, positive, negative] of [[x - before.readInt16LE(0), "RIGHT", "LEFT"], [y - before.readInt16LE(2), "DOWN", "UP"]])
    for (let n = 0; n < Math.abs(distance); n++) await press(distance > 0 ? positive : negative, 20);
  const after = Buffer.from(await ref.read(0x0202bbcc, 4));
  assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y]);
};
const sequence = async inputs => { for (const key of inputs) await press(key, key === "A" ? 180 : 40); };
const transferred = (state, entry) => {
  const byId = id => state.find(unit => unit.id === id);
  return byId(entry.receiverId).rescue === entry.passengerId && byId(entry.receiverId).carrying &&
    byId(entry.donorId).rescue === 0 && !byId(entry.donorId).carrying && byId(entry.passengerId).rescue === entry.receiverId && byId(entry.passengerId).carried;
};
const report = { schemaVersion: 2, kind: "fe7-trade-exploratory", status: "partial", capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "") ? process.env.GITHUB_SHA : null,
  reference: previous.reference, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: digest(baseline), historicalManifestSha256: digest(previousBytes) }, cases: [] };
try {
  for (const spec of [
    { id: "mounted-remaining", receiverId: 3, passengerId: 1 },
    { id: "foot-receiver", receiverId: 1, passengerId: 4 },
    { id: "mounted-exhausted", receiverId: 3, passengerId: 1, movement: 2 }
  ]) {
    await ref.load("observed-baseline");
    assert.equal(await addressOf(1), 0x0202bd50); assert.equal(await addressOf(2), 0x0202bd98); assert.equal(await addressOf(3), 0x0202bde0);
    const play = await ref.read(0x0202bbf8, 32);
    assert.deepEqual([play[14], play[15], play[16], play[20] & 64, play[27]], [12, 0, 1, 0, 2]);
    const entry = { id: spec.id, receiverId: spec.receiverId, donorId: 2, passengerId: spec.passengerId,
      setupChanges: [], before: [], afterTake: [], takeMenuDowns: 0, trials: [], reopenAttempts: [] };
    const change = async (id, field, offset, value) => {
      const address = await addressOf(id), before = (await ref.read(address + offset, 1))[0];
      await ref.write8(address + offset, value & 255);
      entry.setupChanges.push({ unitId: id, field, before, after: value & 255 });
    };
    await change(spec.passengerId, "flags-low", 12, 33); await change(spec.passengerId, "rescue", 27, 2);
    await change(2, "flags-low", 12, 16); await change(2, "rescue", 27, spec.passengerId);
    if (spec.movement !== undefined) {
      const actor = await unit(spec.receiverId), bonus = Buffer.from(await ref.read((await addressOf(spec.receiverId)) + 29, 1)).readInt8();
      await change(spec.receiverId, "mov-bonus", 29, bonus + spec.movement - actor.mov);
    }
    entry.before = await snapshot();
    const actor = await unit(spec.receiverId);
    await cursor(actor.x, actor.y); await press("A", 25); await cursor(14, 10); await press("A", 60);
    await ref.save("trade-pre-take");
    let found = false;
    for (let downs = 0; downs < 8; downs++) {
      await ref.load("trade-pre-take"); await sequence([...Array(downs).fill("DOWN"), "A", "A"]);
      const after = await snapshot();
      if (transferred(after, entry)) { entry.afterTake = after; entry.takeMenuDowns = downs; found = true; break; }
    }
    assert(found, "No verified Take anchor"); await ref.save("trade-anchor");
    report.cases.push(entry);
    for (const partnerCandidate of ["default", "down-once"]) for (const cancel of [true, false]) {
      await ref.load("trade-anchor");
      const trial = { partnerCandidate, cancel, steps: [{ index: 0, input: "ANCHOR", units: await snapshot() }] };
      entry.trials.push(trial);
      const step = async input => { await sequence([input]); trial.steps.push({ index: trial.steps.length, input, units: await snapshot() }); };
      // Offset 2 is a previously observed exchange-producing candidate. Names of
      // screens/partners are not inferred from offsets: publish each input fact.
      const open = ["DOWN", "DOWN", "A", ...(partnerCandidate === "down-once" ? ["DOWN"] : []), "A"];
      const first = [...open, "DOWN", "A", ...(cancel ? ["B", "B"] : ["DOWN", "A", "B"])];
      for (const input of first) await step(input);
      if (!cancel && partnerCandidate === "default") await ref.save("trade-first-exit");
      await step("B");
    }
    // Independent bounded candidates all start AFTER the same first swap/B.
    // Each attempted swap is sequential to that committed first swap, not a
    // second exchange fabricated by resetting to the pre-Trade anchor.
    if (spec.id === "mounted-remaining") for (let menuDowns = 0; menuDowns < 8; menuDowns++) {
      const capture = async () => {
        await ref.load("trade-first-exit");
        const steps = [{ index: 0, input: "ANCHOR", units: await snapshot() }];
        for (const input of [...Array(menuDowns).fill("DOWN"), "A", "A", "DOWN", "A", "DOWN", "A", "B", "B"]) {
          await sequence([input]); steps.push({ index: steps.length, input, units: await snapshot() });
        }
        return steps;
      };
      const steps = await capture(), replaySteps = await capture();
      assert.deepEqual(replaySteps, steps, "Post-first-swap replay differs");
      entry.reopenAttempts.push({ menuDowns, steps, replaySteps });
    }
    console.log(`OBSERVED ${entry.id}: isolated Trade input snapshots`);
  }
  report.status = "complete";
} catch {
  process.exitCode = 1;
  console.error("Trade probe incomplete; no new gameplay rule accepted.");
} finally {
  try { await writeFile(`${directory}/trade-observations.json`, serializeTradeReport(report)); }
  finally { await ref.close(); }
}
