import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
import { GROWTH_SOURCE, GROWTH_CASES, GROWTH_REPORT_NAME, nextReferenceRN, growthProbeProfile, validateGrowthReport, serializeGrowthReport, publishGrowthReport } from './progression-growth-report.mjs';
function fixture() {
  return { schemaVersion: 1, kind: 'fe7-isolated-growth-probes', status: 'complete', capturedAt: '2026-11-08T00:00:00.000Z', sourceCommit: null,
    romSha1: ROM_SHA1, emulator: { version: '0.10.5', sourceCommit: MGBA_COMMIT }, source: GROWTH_SOURCE, baselineSha256: 'a'.repeat(64),
    cases: GROWTH_CASES.map(id => {
      const profile = growthProbeProfile(id), caps = [60, 20, 20, 20, 20, 20, 30], stats = profile.capped ? caps : [23, 7, 5, 7, 7, 0, 3];
      const draws = []; let state = profile.rngBefore;
      for (let i = 0; i < 21; i++) { const n = nextReferenceRN(state); draws.push(n); state = n.state; }
      const drawCount = id === 'retry-first-success' ? 8 : ['zero', 'boosted-zero'].includes(id) ? 21 : 7;
      const before = { level: 2, experience: 100, hp: 23, maxHp: stats[0], gains: Array(7).fill(0), rng: profile.rngBefore };
      const gains = id === 'hundred' ? Array(7).fill(1) : id === 'retry-first-success' ? [1, 0, 0, 0, 0, 0, 0] : Array(7).fill(0);
      const after = { ...before, level: 3, experience: 0, gains, rng: draws[drawCount - 1].state };
      return { id, status: 'observed', failureStage: null, setup: { unitId: 3, ...profile, stats, caps }, before, after, replayAfter: structuredClone(after), draws, drawCount };
    }) };
}
test('3-word transition uses exact unsigned16 result and scaling, including carry', () => {
  assert.deepEqual(nextReferenceRN([0xffff, 0xffff, 0xffff]), { raw: 0, percent: 0, state: [0, 65535, 65535] });
  assert.deepEqual(nextReferenceRN([32, 0, 1]), { raw: 3, percent: 0, state: [3, 32, 0] });
  assert.throws(() => nextReferenceRN([4294967295, 0, 0]));
});
test('controlled profiles distinguish retry cutoff and unboosted retries', () => {
  const retry = fixture().cases[3], boosted = fixture().cases[4];
  assert(retry.draws.slice(0, 7).every(x => x.percent >= 20)); assert(retry.draws[7].percent < 20);
  assert(boosted.draws.slice(0, 7).every(x => x.percent >= 5)); assert(boosted.draws.slice(7).some(x => x.percent < 5));
});
test('complete bounded synthetic report passes, and is not real evidence', () => { assert.equal(validateGrowthReport(fixture()).status, 'complete'); });
test('raw data, wrong pins, uint32 state, broken draw transitions, false count and mismatched replay fail closed', () => {
  for (const mutate of [r => r.bytes = [], r => r.source = { ...r.source, codeBlob: 'b'.repeat(40) }, r => r.cases[0].before.rng = [1], r => r.cases[0].draws[0].raw++, r => r.cases[0].drawCount = 7, r => r.cases[0].replayAfter.level++]) {
    const r = fixture(); mutate(r); assert.throws(() => validateGrowthReport(r));
  }
});
test('partial failure is bounded, never complete acceptance', () => {
  const r = fixture(); r.status = 'partial'; r.cases = [{ id: 'zero', status: 'probe-error', failureStage: 'setup', setup: null, before: null, after: null, replayAfter: null, draws: [], drawCount: null }];
  validateGrowthReport(r); r.status = 'complete'; assert.throws(() => validateGrowthReport(r));
});
test('compact published file stays within128KiB and contains only allowed file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'growth-report-'));
  try { const report = fixture(), bytes = serializeGrowthReport(report), input = join(dir, 'in.json'), output = join(dir, 'out', GROWTH_REPORT_NAME);
    assert(Buffer.byteLength(bytes) <= 128 * 1024); await writeFile(input, bytes); await publishGrowthReport(input, output);
    assert.equal(await readFile(output, 'utf8'), bytes); assert.deepEqual(await readdir(join(dir, 'out')), [GROWTH_REPORT_NAME]);
    await assert.rejects(publishGrowthReport(input, output)); await writeFile(input, ' '.repeat(128 * 1024 + 1)); await assert.rejects(publishGrowthReport(input, join(dir, 'large', GROWTH_REPORT_NAME)));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
