import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { startSession } from './session.mjs';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
import { GROWTH_SOURCE, GROWTH_CASES, growthProbeProfile, serializeGrowthReport } from './progression-growth-report.mjs';
const directory = '.local-reference/fe7-us';
const baseline = await readFile(`${directory}/states/observed-baseline.state`);
const ref = await startSession({ rom: process.argv[2], directory, log: `progression-growth-${Date.now()}.jsonl` });
// The actor address is established by BattleApplyExpGains in pinned asm/code.s.
// Shadow PInfo is explicitly disposable probe storage, NOT a recovered game address.
const ACTOR = 0x0203a3f0, UNIT = 0x0202bde0, SHADOW = 0x0203f000;
const write = async (address, bytes) => { for (let i = 0; i < bytes.length; i++) await ref.write8(address + i, bytes[i]); };
const rng = async () => { const b = Buffer.from(await ref.read(0x03000000, 6)); return [0, 2, 4].map(i => b.readUInt16LE(i)); };
const sample = async () => {
  const b = Buffer.from(await ref.read(ACTOR, 0x80));
  return { level: b[8], experience: b[9], hp: b[0x13], maxHp: b[0x12], gains: Array.from(b.subarray(0x73, 0x7a)), rng: await rng() };
};
const report = { schemaVersion: 1, kind: 'fe7-isolated-growth-probes', status: 'complete', capturedAt: new Date().toISOString(),
  sourceCommit: /^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA ?? '') ? process.env.GITHUB_SHA : null,
  romSha1: ROM_SHA1, emulator: { version: ref.ready.version, sourceCommit: MGBA_COMMIT }, source: GROWTH_SOURCE,
  baselineSha256: createHash('sha256').update(baseline).digest('hex'), cases: [] };
try {
  for (const id of GROWTH_CASES) {
    const entry = { id, status: 'observed', failureStage: null, setup: null, before: null, after: null, replayAfter: null, draws: [], drawCount: null };
    report.cases.push(entry); let stage = 'baseline';
    try {
      await ref.load('observed-baseline');
      const lookup = Buffer.from(await ref.read(0x08b92eb0 + 3 * 4, 4)).readUInt32LE(); assert.equal(lookup, UNIT);
      stage = 'setup';
      const unit = Buffer.from(await ref.read(UNIT, 0x48)); assert.equal(unit[0xb], 3); assert(unit[8] > 0 && unit[8] < 19);
      const p = unit.readUInt32LE(0), j = unit.readUInt32LE(4);
      for (const ptr of [p, j]) assert(ptr >= 0x08000000 && ptr + 0x2c <= 0x0a000000);
      const pinfo = Buffer.from(await ref.read(p, 0x2c)), jinfo = Buffer.from(await ref.read(j, 0x2c));
      const profile = growthProbeProfile(id), caps = [60, ...Array.from(jinfo.subarray(0x14, 0x19)), 30];
      const offsets = [0x12, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19];
      // Cap helper reads the real GetUnit slot, not the disposable battle copy.
      if (profile.capped) for (let i = 0; i < 7; i++) { unit[offsets[i]] = caps[i]; await ref.write8(UNIT + offsets[i], caps[i]); }
      const battle = Buffer.alloc(0x80); unit.copy(battle); battle[9] = 100;
      battle.writeUInt32LE(profile.boosted ? unit.readUInt32LE(0xc) | 0x2000 : unit.readUInt32LE(0xc) & ~0x2000, 0xc);
      battle.writeUInt32LE(SHADOW, 0); profile.rates.forEach((rate, i) => { pinfo[0x1c + i] = rate; });
      await write(SHADOW, pinfo); await write(ACTOR, battle);
      const state = Buffer.alloc(6); profile.rngBefore.forEach((v, i) => state.writeUInt16LE(v, i * 2)); await write(0x03000000, state);
      entry.setup = { unitId: 3, ...profile, stats: offsets.map(i => unit[i]), caps }; entry.before = await sample();
      stage = 'save'; await ref.save('progression-growth-start');
      stage = 'growth-call'; await ref.call(0x08029660, ACTOR); entry.after = await sample();
      stage = 'replay'; await ref.load('progression-growth-start'); await ref.call(0x08029660, ACTOR); entry.replayAfter = await sample();
      assert.deepEqual(entry.after, entry.replayAfter);
      stage = 'draw-stream'; await ref.load('progression-growth-start');
      const matches = [];
      for (let i = 0; i < 21; i++) {
        const result = await ref.call(0x08000be0); const state = await rng();
        entry.draws.push({ raw: result.r0, percent: Math.floor(result.r0 * 100 / 65536), state });
        if (JSON.stringify(state) === JSON.stringify(entry.after.rng)) matches.push(i + 1);
      }
      stage = 'proof'; assert.equal(matches.length, 1); entry.drawCount = matches[0];
      // Validate all collected cases, but don't claim the incomplete loop is complete.
      serializeGrowthReport({ ...report, status: 'partial' });
      console.log(`OBSERVED isolated growth ${id}: ${entry.drawCount} exact reference RNG draws; replay matched`);
    } catch {
      entry.status = 'probe-error'; entry.failureStage = stage; report.status = 'partial';
      console.error(`Isolated growth ${id} failed at ${stage}; no normal-input growth acceptance claimed.`);
    }
  }
} finally {
  try { await writeFile(`${directory}/progression-growth-observations.json`, serializeGrowthReport(report)); }
  finally { await ref.close(); }
}
if (report.status !== 'complete') process.exitCode = 1;
