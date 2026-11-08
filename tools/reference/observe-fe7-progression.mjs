import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";
import { ROM_SHA1, MGBA_COMMIT } from "./take-report.mjs";
import { LAYOUT_COMMIT, LAYOUT_BLOB, readProgressionSlot, serializeProgressionReport } from "./progression-report.mjs";
import { REWARD_CODE_BLOB, REWARD_READ_FAILURES, readBattleRewardMetadata } from "./progression-reward-metadata.mjs";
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
  return readProgressionSlot(id, bytes, ref.read);
};
const snapshot = () => Promise.all([3, 135].map(unit));
const rewardSnapshot = async (allowVacant = false) => {
  const units = await Promise.all([0x0203a3f0, 0x0203a470].map(address => readBattleRewardMetadata(address, ref.read, allowVacant, allowVacant)));
  const play = await ref.read(0x0202bbf8, 32), battle = Buffer.from(await ref.read(0x0203a3d8, 2));
  // Both pinned routine literals identify gBmStatus; never guess its RAM base.
  const bm = await word(0x08029658); assert.equal(bm, await word(0x08029b64));
  assert(bm >= 0x02000000 && bm + 5 <= 0x02040000);
  const bmFlags = (await ref.read(bm + 4, 1))[0];
  const hits = Buffer.from(await ref.read(0x0203a4f0, 28));
  return { units, bmRewardsDisabled: !!(bmFlags & 0x40), playRewardsDisabled: !!(play[0x14] & 0x80), specialBattleWexp: !!(battle.readUInt16LE() & 0x20),
    silencerHitRecorded: Array.from({length: 7}, (_, i) => !!(hits.readUInt16LE(i * 4) & 0x800)).some(Boolean) };
};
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
const report = { schemaVersion: 6, kind: "fe7-progression-exploratory", status: "complete", capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? "") ? process.env.GITHUB_SHA : null,
  reference: previous.reference, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT },
  provenance: { baselineSha256: hash(baseline), historicalManifestSha256: hash(previousBytes), layoutCommit: LAYOUT_COMMIT, layoutBlob: LAYOUT_BLOB, rewardCodeBlob: REWARD_CODE_BLOB }, cases: [] };
try {
  for (const id of ["melee", "cancel-melee", "lethal-target", "experience-99"]) {
    entry = { id, status: "observed", failureStage: null, setupChanges: [], inputs: [], before: [], forecast: [], after: [], replayAfter: [], strikes: [], rewardSnapshots: { forecast: null, after: null, replayAfter: null } };
    report.cases.push(entry);
    let stage = "baseline";
    try {
      await ref.load("observed-baseline");
      assert.equal(await addressOf(3), 0x0202bde0);
      const play = await ref.read(0x0202bbf8, 32);
      assert.deepEqual([play[14], play[15], play[16], play[20] & 64, play[27]], [12, 0, 1, 0, 2]);
      stage = "setup";
      if (id === "experience-99" || id === "lethal-target") {
        const unitId = id === "experience-99" ? 3 : 135, field = unitId === 3 ? "experience" : "hp";
        const offset = unitId === 3 ? 9 : 0x13, after = unitId === 3 ? 99 : 1;
        const address = await addressOf(unitId), before = (await ref.read(address + offset, 1))[0];
        await ref.write8(address + offset, after); entry.setupChanges.push({ unitId, field, before, after });
      }
      stage = "before"; entry.before = await snapshot();
      stage = "forecast-input";
      await cursor(15, 9); await press("A", 45); await cursor(15, 6); await press("A", 80);
      await press("A"); await press("A"); stage = "forecast-read"; entry.forecast = await snapshot(); entry.rewardSnapshots.forecast = await rewardSnapshot();
      stage = "forecast-purity"; assert.deepEqual(entry.before, entry.forecast);
      stage = "save"; await ref.save("progression-confirm");
      const resolve = async () => {
        stage = "confirm"; await press(id === "cancel-melee" ? "B" : "A", id === "cancel-melee" ? 40 : 1800);
        stage = "first-result"; const first = await snapshot(), firstRewards = await rewardSnapshot(id === "cancel-melee"); await ref.frames(240);
        stage = "settled-result"; const second = await snapshot(), secondRewards = await rewardSnapshot(id === "cancel-melee");
        stage = "settle-proof"; assert.deepEqual(second, first, "Progression still changing after bounded settle"); assert.deepEqual(secondRewards, firstRewards, "Reward metadata still changing after bounded settle"); return { units: second, rewards: secondRewards };
      };
      const result = await resolve(); entry.after = result.units; entry.rewardSnapshots.after = result.rewards;
      stage = "strikes"; if (id !== "cancel-melee") entry.strikes = await strikes();
      stage = "replay-load"; await ref.load("progression-confirm"); const replay = await resolve(); entry.replayAfter = replay.units; entry.rewardSnapshots.replayAfter = replay.rewards;
      stage = "replay-proof"; assert.deepEqual(entry.after, entry.replayAfter); assert.deepEqual(entry.rewardSnapshots.after, entry.rewardSnapshots.replayAfter);
      stage = "action-proof";
      if (id === "cancel-melee") assert.deepEqual(entry.after, entry.forecast);
      else {
        assert(entry.after[0].ended && entry.strikes.length > 0);
        if (entry.after[1].vacant) assert(id === "lethal-target" && entry.strikes.filter(strike => !strike.defender && !strike.miss).reduce((sum, strike) => sum + strike.damage, 0) >= entry.forecast[1].stats.hp);
      }
      console.log(`OBSERVED progression ${id}: normal input and exact state replay recorded`);
    } catch (error) {
      if (REWARD_READ_FAILURES.includes(error?.rewardReadFailure)) stage = error.rewardReadFailure;
      entry.status = "probe-error"; entry.failureStage = stage; report.status = "partial";
      console.error(`Progression ${id} capture failed at ${stage}; no reward formula or threshold acceptance is claimed.`);
    }
  }
} finally {
  try { await writeFile(`${directory}/progression-observations.json`, serializeProgressionReport(report)); }
  finally { await ref.close(); }
}
if (report.status !== "complete") process.exitCode = 1;
