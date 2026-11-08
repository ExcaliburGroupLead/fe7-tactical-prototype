import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";
import { ROM_SHA1, MGBA_COMMIT, validateTakeReport } from "./take-report.mjs";

const directory = ".local-reference/fe7-us";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const previousBytes = await readFile("docs/reference/fe7-us-observations.json");
const previous = JSON.parse(previousBytes);
assert.equal(previous.reference.romSha1, ROM_SHA1);
assert(previous.checks.length === 23 && previous.checks.every(check => check.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `take-${Date.now()}.jsonl` });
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
const dropObserved = (state, entry) => {
  const receiver = state.find(unit => unit.id === entry.receiverId), passenger = state.find(unit => unit.id === entry.passengerId);
  return receiver.hp > 0 && passenger.hp > 0 && receiver.rescue === 0 && !receiver.carrying && passenger.rescue === 0 && !passenger.carried && !passenger.hidden;
};
const exchangedUnits = (before, after) => {
  const inventory = units => units.flatMap(unit => unit.inventory.filter(item => item.itemId).map(item => `${item.itemId}:${item.uses}`)).sort();
  const changed = before.filter(unit => JSON.stringify(unit.inventory) !== JSON.stringify(after.find(other => other.id === unit.id).inventory)).map(unit => unit.id);
  return changed.length >= 2 && JSON.stringify(inventory(before)) === JSON.stringify(inventory(after)) ? changed : [];
};
const specs = [
  { id: "mounted-remaining", receiverId: 3, passengerId: 1 },
  { id: "foot-receiver", receiverId: 1, passengerId: 4 },
  { id: "mounted-exhausted", receiverId: 3, passengerId: 1, movement: 2 },
  { id: "mounted-aid-equal", receiverId: 3, passengerId: 1, capacity: 0 },
  { id: "mounted-aid-below", receiverId: 3, passengerId: 1, capacity: 1 },
  { id: "mounted-ended-donor", receiverId: 3, passengerId: 1, endedDonor: true },
  { id: "mounted-ended-passenger", receiverId: 3, passengerId: 1, endedPassenger: true },
];
const report = { schemaVersion: 2, kind: "fe7-take-exploratory", status: "complete", capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "") ? process.env.GITHUB_SHA : null,
  reference: previous.reference, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: digest(baseline), historicalManifestSha256: digest(previousBytes) }, cases: [] };
try {
  await ref.load("observed-baseline");
  assert.equal(await addressOf(1), 0x0202bd50); assert.equal(await addressOf(2), 0x0202bd98); assert.equal(await addressOf(3), 0x0202bde0);
  const play = await ref.read(0x0202bbf8, 32);
  assert.deepEqual([play[14], play[15], play[16], play[20] & 64, play[27]], [12, 0, 1, 0, 2]);
  for (const spec of specs) {
    const entry = { id: spec.id, status: "observed", receiverId: spec.receiverId, donorId: 2, passengerId: spec.passengerId,
      receiverAid: 0, setupChanges: [], before: [], beforeCommand: [], takeAttempts: [], takeFound: false, afterTake: [], cancelAttempt: null, continuations: [] };
    report.cases.push(entry);
    try {
      await ref.load("observed-baseline");
      const change = async (unitId, field, offset, value) => {
        const address = await addressOf(unitId), before = (await ref.read(address + offset, 1))[0];
        await ref.write8(address + offset, value & 255);
        entry.setupChanges.push({ unitId, field, before, after: value & 255 });
      };
      await change(spec.passengerId, "flags-low", 12, 33 | (spec.endedPassenger ? 2 : 0));
      await change(spec.passengerId, "rescue", 27, 2);
      await change(2, "flags-low", 12, 16 | (spec.endedDonor ? 2 : 0)); await change(2, "rescue", 27, spec.passengerId);
      // Isolated getter only. Restore the exact setup state before normal input.
      await ref.save("take-setup");
      entry.receiverAid = (await ref.call(0x08018450, await addressOf(spec.receiverId))).r0;
      await ref.load("take-setup");
      if (spec.movement !== undefined) {
        const receiver = await unit(spec.receiverId), address = await addressOf(spec.receiverId);
        const bonus = Buffer.from(await ref.read(address + 29, 1)).readInt8();
        await change(spec.receiverId, "mov-bonus", 29, bonus + spec.movement - receiver.mov);
      }
      if (spec.capacity !== undefined) {
        const passenger = await unit(spec.passengerId), address = await addressOf(spec.passengerId);
        const bonus = Buffer.from(await ref.read(address + 26, 1)).readInt8();
        await change(spec.passengerId, "con-bonus", 26, bonus + entry.receiverAid + spec.capacity - passenger.con);
      }
      entry.before = await snapshot();
      const actor = await unit(spec.receiverId);
      await cursor(actor.x, actor.y); await press("A", 25); await cursor(14, 10); await press("A", 60);
      await ref.save("take-command");
      entry.beforeCommand = await snapshot();
      // Bounded normal-input menu candidates. A missing transfer is explicitly
      // not proof of universal ineligibility; no command names are guessed.
      for (let menuDowns = 0; menuDowns < 8; menuDowns++) {
        await ref.load("take-command");
        const menuInputs = Array(menuDowns).fill("DOWN"), inputs = [...menuInputs, "A", "A"];
        await sequence(menuInputs);
        // Reads advance no frames: distinguish movement/menu effects, the first
        // selection press and the second confirmation press without guessing
        // which press actually performs the transfer.
        const beforeSelection = await snapshot();
        await press("A", 180); const afterSelection = await snapshot();
        await press("A", 180); const after = await snapshot(), found = transferred(after, entry);
        entry.takeAttempts.push({ menuDowns, inputs, beforeSelection, afterSelection, after, transferred: found });
        if (found) {
          entry.takeFound = true; entry.afterTake = after;
          // Take must not silently heal, spend an item or change base capacity.
          // Position/ended/visibility/link changes remain observations, not
          // expectations copied from our provisional implementation.
          const resources = units => units.map(({ id, hp, maxHp, con, mov, inventory }) => ({ id, hp, maxHp, con, mov, inventory }));
          assert.deepEqual(resources(after), resources(beforeSelection));
          await ref.save("take-committed");
          await ref.load("take-command"); await sequence(menuInputs);
          const cancelBefore = await snapshot();
          await press("A", 180); const cancelSelection = await snapshot();
          await press("B", 40); const afterCancel = await snapshot();
          await press("B", 100); const afterBack = await snapshot();
          entry.cancelAttempt = { inputs: [...menuInputs, "A", "B", "B"], beforeSelection: cancelBefore,
            afterSelection: cancelSelection, afterCancel, afterBack, transferBeforeCancel: transferred(cancelSelection, entry) };
          assert.deepEqual(cancelBefore, beforeSelection);
          assert.deepEqual(cancelSelection, afterSelection);
          break;
        }
      }
      if (!entry.takeFound) { console.log(`OBSERVED ${entry.id}: no Take transfer in bounded candidate inputs`); continue; }
      for (const kind of ["back", "drop-candidate", "trade-candidate"]) {
        for (let menuDowns = 0; menuDowns < (kind === "back" ? 1 : 8); menuDowns++) {
          await ref.load("take-committed");
          const inputs = kind === "back" ? ["B"] : [...Array(menuDowns).fill("DOWN"), "A", "A",
            ...(kind === "trade-candidate" ? ["DOWN", "A", "DOWN", "A", "B"] : [])];
          await sequence(inputs); await ref.frames(100);
          const after = await snapshot(); await press("B", 100); const afterBack = await snapshot();
          entry.continuations.push({ kind, menuDowns, inputs: [...inputs, "B"], after, afterBack,
            dropObserved: dropObserved(after, entry), exchangedUnits: exchangedUnits(entry.afterTake, after) });
        }
      }
      console.log(`OBSERVED ${entry.id}: Take and bounded follow-up facts captured`);
    } catch {
      entry.status = "probe-error"; report.status = "partial";
      console.error(`Probe failed in ${entry.id}; earlier derived observations are retained, not accepted as verified rules.`);
    }
  }
} catch {
  report.status = "partial";
  process.exitCode = 1;
  console.error("Take baseline/profile verification failed; no mechanics acceptance is claimed.");
} finally {
  try { validateTakeReport(report); await writeFile(`${directory}/take-observations.json`, `${JSON.stringify(report, null, 2)}\n`); }
  finally { await ref.close(); }
}
if (report.status !== "complete") process.exitCode = 1;
