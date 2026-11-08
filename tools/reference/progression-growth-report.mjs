import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LAYOUT_COMMIT, PROGRESSION_REPORT_MAX_BYTES } from './progression-report.mjs';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
export const GROWTH_REPORT_NAME = 'fe7-progression-growth-observations.json';
export const GROWTH_SOURCE = { commit: LAYOUT_COMMIT, codeBlob: '3ea1de67022f380e37e78f1a588fd3cf1d47c8e3', randomBlob: '5967caa0d4a332d30ff0f5daa096c95fc452fb00' };
export const GROWTH_CASES = ['zero', 'hundred', 'capped-hundred', 'retry-first-success', 'boosted-zero'];
export const GROWTH_STAGES = ['baseline', 'setup', 'save', 'growth-call', 'replay', 'draw-stream', 'proof'];
const exact = (v, keys) => { assert(v && typeof v === 'object' && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), keys.slice().sort()); };
const integer = (v, max) => assert(Number.isInteger(v) && v >= 0 && v <= max);
const vector = (v, size, max) => { assert(Array.isArray(v) && v.length === size); v.forEach(x => integer(x, max)); };
const hash = (v, n) => assert(typeof v === 'string' && new RegExp(`^[a-f0-9]{${n}}$`).test(v));
/** Exact 3x16-bit NextRN transition from pinned code_1.s, never a uint32 adapter. */
export function nextReferenceRN(state) {
  vector(state, 3, 65535);
  const [a, b, c] = state;
  const raw = (((b << 11) + (a >>> 5)) ^ ((c << 1) + (b >>> 15))) & 65535;
  return { raw, percent: Math.floor(raw * 100 / 65536), state: [raw, a, b] };
}
export function growthProbeProfile(id) {
  assert(GROWTH_CASES.includes(id));
  const rates = Array(7).fill(id.includes('hundred') ? 100 : id === 'retry-first-success' ? 20 : 0);
  // Select a reproducible nonzero three-word state with a distinguishing boundary.
  for (let seed = 1; seed < 65536; seed++) {
    const initial = [seed, 0x2345, 0xabcd]; let state = initial; const rolls = [];
    for (let i = 0; i < 21; i++) { const n = nextReferenceRN(state); rolls.push(n.percent); state = n.state; }
    if (id === 'retry-first-success' && !(rolls.slice(0, 7).every(x => x >= 20) && rolls[7] < 20)) continue;
    if (id === 'boosted-zero' && !(rolls.slice(0, 7).every(x => x >= 5) && rolls.slice(7).some(x => x < 5))) continue;
    return { rates, boosted: id === 'boosted-zero', capped: id === 'capped-hundred', rngBefore: initial };
  }
  throw new Error('No bounded discriminating seed');
}
export function validateGrowthReport(report) {
  exact(report, ['schemaVersion', 'kind', 'status', 'capturedAt', 'sourceCommit', 'romSha1', 'emulator', 'source', 'baselineSha256', 'cases']);
  assert.equal(report.schemaVersion, 1); assert.equal(report.kind, 'fe7-isolated-growth-probes');
  assert(['complete', 'partial'].includes(report.status)); assert.equal(new Date(report.capturedAt).toISOString(), report.capturedAt);
  if (report.sourceCommit !== null) hash(report.sourceCommit, 40);
  assert.equal(report.romSha1, ROM_SHA1); assert.deepEqual(report.source, GROWTH_SOURCE); hash(report.baselineSha256, 64);
  exact(report.emulator, ['version', 'sourceCommit']); assert.equal(report.emulator.sourceCommit, MGBA_COMMIT); assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(report.emulator.version));
  assert(Array.isArray(report.cases) && report.cases.length <= 5);
  for (const c of report.cases) {
    exact(c, ['id', 'status', 'failureStage', 'setup', 'before', 'after', 'replayAfter', 'draws', 'drawCount']);
    assert(GROWTH_CASES.includes(c.id)); assert(['observed', 'probe-error'].includes(c.status));
    assert(c.status === 'observed' ? c.failureStage === null : GROWTH_STAGES.includes(c.failureStage));
    if (c.setup !== null) {
      exact(c.setup, ['unitId', 'rates', 'boosted', 'capped', 'stats', 'caps', 'rngBefore']);
      assert.equal(c.setup.unitId, 3); vector(c.setup.rates, 7, 100); vector(c.setup.stats, 7, 127); vector(c.setup.caps, 7, 127); vector(c.setup.rngBefore, 3, 65535);
      const p = growthProbeProfile(c.id); for (const key of Object.keys(p)) assert.deepEqual(c.setup[key], p[key]);
      c.setup.stats.forEach((v, i) => assert(v <= c.setup.caps[i]));
    }
    for (const key of ['before', 'after', 'replayAfter']) if (c[key] !== null) {
      exact(c[key], ['level', 'experience', 'hp', 'maxHp', 'gains', 'rng']);
      for (const k of ['level', 'experience', 'hp', 'maxHp']) integer(c[key][k], 255);
      vector(c[key].gains, 7, 127); vector(c[key].rng, 3, 65535);
    }
    assert(Array.isArray(c.draws) && c.draws.length <= 21);
    let state = c.setup?.rngBefore; const matches = [];
    c.draws.forEach((d, index) => { exact(d, ['raw', 'percent', 'state']); const expected = nextReferenceRN(state); assert.deepEqual(d, expected); state = d.state; if (c.after && JSON.stringify(state) === JSON.stringify(c.after.rng)) matches.push(index + 1); });
    if (c.drawCount !== null) integer(c.drawCount, 21);
    if (c.status === 'observed') {
      assert(c.setup && c.before && c.after && c.replayAfter); assert.equal(c.draws.length, 21);
      assert.deepEqual(c.after, c.replayAfter); assert.deepEqual(c.before.rng, c.setup.rngBefore);
      assert.equal(c.before.experience, 100); assert.equal(c.after.experience, 0); assert.equal(c.after.level, c.before.level + 1);
      assert.deepEqual(c.before.gains, Array(7).fill(0)); assert.equal(c.after.hp, c.before.hp); assert.equal(c.after.maxHp, c.before.maxHp);
      assert.deepEqual(matches, [c.drawCount]); assert(c.drawCount >= 7);
      c.after.gains.forEach((v, i) => assert(v + c.setup.stats[i] <= c.setup.caps[i]));
    }
  }
  assert.equal(new Set(report.cases.map(c => c.id)).size, report.cases.length);
  if (report.status === 'complete') assert(report.cases.length === 5 && report.cases.every(c => c.status === 'observed'));
  assert(Buffer.byteLength(JSON.stringify(report) + '\n') <= PROGRESSION_REPORT_MAX_BYTES);
  return report;
}
export function serializeGrowthReport(report) { validateGrowthReport(report); return JSON.stringify(report) + '\n'; }
export async function publishGrowthReport(input, output) {
  assert.equal(basename(output), GROWTH_REPORT_NAME);
  const st = await lstat(input); assert(st.isFile() && !st.isSymbolicLink() && st.size <= PROGRESSION_REPORT_MAX_BYTES);
  const report = validateGrowthReport(JSON.parse(await readFile(input, 'utf8')));
  await mkdir(dirname(output), { recursive: true }); assert(!(await lstat(dirname(output))).isSymbolicLink()); assert.deepEqual(await readdir(dirname(output)), []);
  await writeFile(output, serializeGrowthReport(report), { flag: 'wx' }); assert.deepEqual(await readdir(dirname(output)), [GROWTH_REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await publishGrowthReport(process.argv[2], process.argv[3]);
