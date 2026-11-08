import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { LAYOUT_COMMIT, LAYOUT_BLOB, decodeProgressionUnit, serializeProgressionReport } from "./progression-report.mjs";
const directory = ".local-reference/fe7-us";
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const previousBytes = await readFile("docs/reference/fe7-us-observations.json"), previous = JSON.parse(previousBytes);
assert.equal(previous.reference.romSha1, ROM_SHA1);
assert(previous.checks.length === 23 && previous.checks.every(check => check.passed));
const ref = await startSession({ rom: process.argv[2], directory, log: `progression-${Date.now()}.jsonl` });
const word = async address => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const addressOf = async id => {
  const address = await word(0x08b92eb0 + id * 4);
  assert(address >= 0x02000000 && address + 0x48 <= 0x02040000); return address;
};
const unit = async id => {
  const bytes = Buffer.from(await ref.read(await addressOf(id), 0x48));
  const pinfo = bytes.readUInt32LE(0), jinfo = bytes.readUInt32LE(4);
  for (const pointer of [pinfo, jinfo]) assert(pointer >= 0x08000000 && pointer + 0x23 <= 0x0a000000);
  const result = decodeProgressionUnit(bytes, Buffer.from(await ref.read(pinfo, 0x23)), Buffer.from(await ref.read(jinfo, 5)));
  assert.equal(result.id, id); return result;
};
const snapshot = () => Promise.all([3, 135].map(unit));
let entry;
const press = async (key, settle = 40) => { entry.inputs.push({ key, settle }); await ref.press(key, settle, 3); };
const cursor = async (x, y) => {
  await ref.frames(30); const before = Buffer.from(await ref.read(0x0202bbcc, 4));
  for (const [distance, plus, minus] of [[x - before.readInt16LE(0), "RIGHT", "LEFT"], [y - before.readInt16LE(2), "DOWN", "UP"]])
    for (let n = 0; n < Math.abs(distance); n++) await press(distance > 0 ? plus : minus, 20);
  const after = Buffer.from(await ref.read(0x0202bbcc, 4)); assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y]);
};
const strikes = async () => {
  // Same previously verified battle-hit reader as observe-fe7-extended.mjs.
  const bytes = Buffer.from(await ref.read(0x0203a4f0, 28)), values = [];
  for (let offset = 0; offset < bytes.length; offset += 4) {
    if (bytes[offset + 2] & 128) break;
    values.push({ defender: !!(bytes.readUInt16LE(offset) & 8), miss: !!(bytes[offset] & 2), damage: bytes[offset + 3] });
  }
  return values;
};
const report = { schemaVersion: 1, kind: "fe7-progression-exploratory", status: "complete", capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "") ? process.env.GITHUB_SHA : null,
  reference: previous.reference, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: hash(baseline), historicalManifestSha256: hash(previousBytes), layoutCommit: LAYOUT_COMMIT, layoutBlob: LAYOUT_BLOB }, cases: [] };
try {
  for (const id of ["melee", "cancel-melee", "lethal-target", "experience-99"]) {
    entry = { id, status: "observed", setupChanges: [], inputs: [], before: [], forecast: [], after: [], replayAfter: [], strikes: [] };
    report.cases.push(entry);
    try {
      await ref.load("observed-baseline");
      assert.equal(await addressOf(3), 0x0202bde0);
      const play = await ref.read(0x0202bbf8, 32);
      assert.deepEqual([play[14], play[15], play[16], play[20] & 64, play[27]], [12, 0, 1, 0, 2]);
      if (id === "experience-99" || id === "lethal-target") {
        const unitId = id === "experience-99" ? 3 : 135, field = unitId === 3 ? "experience" : "hp";
        const offset = unitId === 3 ? 9 : 0x13, after = unitId === 3 ? 99 : 1;
        const address = await addressOf(unitId), before = (await ref.read(address + offset, 1))[0];
        await ref.write8(address + offset, after); entry.setupChanges.push({ unitId, field, before, after });
      }
      entry.before = await snapshot();
      await cursor(15, 9); await press("A", 45); await cursor(15, 6); await press("A", 80);
      await press("A"); await press("A"); entry.forecast = await snapshot();
      assert.deepEqual(entry.before, entry.forecast);
      await ref.save("progression-confirm");
      const resolve = async () => {
        await press(id === "cancel-melee" ? "B" : "A", id === "cancel-melee" ? 40 : 1800);
        const first = await snapshot(); await ref.frames(240); const second = await snapshot();
        assert.deepEqual(second, first, "Progression still changing after bounded settle"); return second;
      };
      entry.after = await resolve();
      if (id !== "cancel-melee") entry.strikes = await strikes();
      await ref.load("progression-confirm"); entry.replayAfter = await resolve();
      assert.deepEqual(entry.after, entry.replayAfter);
      if (id === "cancel-melee") assert.deepEqual(entry.after, entry.forecast);
      else assert(entry.after[0].ended && entry.strikes.length > 0);
      console.log(`OBSERVED progression ${id}: normal input and exact state replay recorded`);
    } catch {
      entry.status = "probe-error"; report.status = "partial";
      console.error(`Progression ${id} capture failed; no reward formula or threshold acceptance is claimed.`);
    }
  }
} finally {
  try { await writeFile(`${directory}/progression-observations.json`, serializeProgressionReport(report)); }
  finally { await ref.close(); }
}
if (report.status !== "complete") process.exitCode = 1;
