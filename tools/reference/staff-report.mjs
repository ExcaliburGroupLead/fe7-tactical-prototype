import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROM_SHA1, MGBA_COMMIT } from './take-report.mjs';
import { LAYOUT_COMMIT, LAYOUT_BLOB, PROGRESSION_REPORT_MAX_BYTES } from './progression-report.mjs';
import { REWARD_CODE_BLOB } from './progression-reward-metadata.mjs';
export const STAFF_REPORT_NAME = 'fe7-staff-observations.json';
export const STAFF_CASES = ['heal', 'experience-disabled', 'last-use'];
export const STAFF_STAGES = ['baseline', 'table', 'setup', 'command', 'candidates', 'reward-read', 'replay', 'proof'];
const exact = (v, keys) => { assert(v && typeof v === 'object' && !Array.isArray(v)); assert.deepEqual(Object.keys(v).sort(), keys.slice().sort()); };
const int = (v, max = 255) => assert(Number.isInteger(v) && v >= 0 && v <= max);
const bool = v => assert.equal(typeof v, 'boolean');
const array = (v, length, check) => { assert(Array.isArray(v) && v.length === length); v.forEach(x => check(x)); };
const hash = (v, n = 64) => assert(typeof v === 'string' && new RegExp(`^[a-f0-9]{${n}}$`).test(v));
const items = v => array(v, 5, item => { exact(item, ['itemId', 'uses']); int(item.itemId); int(item.uses); });
export function validateStaffSnapshot(value) {
  array(value, 2, u => {
    exact(u, ['id', 'characterId', 'classId', 'x', 'y', 'level', 'experience', 'hp', 'maxHp', 'ended', 'canto', 'promoted', 'weaponExperienceSlots', 'inventory']);
    for (const k of ['id', 'characterId', 'classId', 'x', 'y', 'level', 'experience', 'hp', 'maxHp']) int(u[k]);
    for (const k of ['ended', 'canto', 'promoted']) bool(u[k]); assert(u.hp <= u.maxHp);
    array(u.weaponExperienceSlots, 8, int); items(u.inventory);
  });
  assert.deepEqual(value.map(u => u.id), [3, 4]);
}
export function staffEffectObserved(before, after, action) {
  return action.actor === 3 && action.target === 4 && action.slot === 0 && before[1].hp < before[1].maxHp && after[1].hp === before[1].maxHp &&
    before[0].inventory[0].itemId === 0x4a && (before[0].inventory[0].uses === 1 ? !after[0].inventory.some(i => i.itemId === 0x4a) :
      after[0].inventory[0].itemId === 0x4a && after[0].inventory[0].uses === before[0].inventory[0].uses - 1);
}
const action = v => { exact(v, ['actor', 'target', 'slot']); Object.values(v).forEach(x => int(x)); };
const inputs = v => { assert(Array.isArray(v) && v.length <= 40); v.forEach(i => { exact(i, ['key', 'settle']); assert(['A', 'B', 'UP', 'DOWN', 'LEFT', 'RIGHT'].includes(i.key)); int(i.settle, 2000); }); };
function rewards(v) {
  if (v === null) return;
  exact(v, ['countedAttempts', 'categoryIndex', 'postUseItem', 'classBase', 'currentRanks', 'usableWeaponLevel', 'weaponOrStaff', 'excludedWeapon', 'playDisabled', 'bmDisabled', 'specialBattle', 'miss']);
  assert(Number.isInteger(v.countedAttempts) && v.countedAttempts >= -128 && v.countedAttempts <= 127);
  assert(Number.isInteger(v.usableWeaponLevel) && v.usableWeaponLevel >= -128 && v.usableWeaponLevel <= 127);
  int(v.categoryIndex); exact(v.postUseItem, ['itemId', 'uses', 'categoryIndex', 'experiencePerCount']); Object.values(v.postUseItem).forEach(x => int(x));
  array(v.classBase, 8, int); array(v.currentRanks, 8, int);
  for (const k of ['weaponOrStaff', 'excludedWeapon', 'playDisabled', 'bmDisabled', 'specialBattle', 'miss']) bool(v[k]);
}
export function validateStaffReport(r) {
  exact(r, ['schemaVersion', 'kind', 'status', 'capturedAt', 'sourceCommit', 'romSha1', 'emulator', 'provenance', 'staff', 'cases']);
  assert.equal(r.schemaVersion, 1); assert.equal(r.kind, 'fe7-ordinary-staff-exploratory'); assert(['complete', 'partial'].includes(r.status));
  assert.equal(new Date(r.capturedAt).toISOString(), r.capturedAt); if (r.sourceCommit !== null) hash(r.sourceCommit, 40);
  assert.equal(r.romSha1, ROM_SHA1); exact(r.emulator, ['version', 'sourceCommit']); assert.equal(r.emulator.sourceCommit, MGBA_COMMIT); assert(/^0\.10\.5(?:[-+.][a-zA-Z0-9.-]+)?$/.test(r.emulator.version));
  exact(r.provenance, ['baselineSha256', 'layoutCommit', 'layoutBlob', 'codeBlob']); hash(r.provenance.baselineSha256);
  assert.equal(r.provenance.layoutCommit, LAYOUT_COMMIT); assert.equal(r.provenance.layoutBlob, LAYOUT_BLOB); assert.equal(r.provenance.codeBlob, REWARD_CODE_BLOB);
  if (r.staff !== null) { exact(r.staff, ['itemId', 'kind', 'staffAttribute', 'maxUses', 'range', 'costPerUse', 'requiredRank', 'experiencePerCount']);
    for (const k of ['itemId', 'kind', 'maxUses', 'range', 'requiredRank', 'experiencePerCount']) int(r.staff[k]); int(r.staff.costPerUse, 65535);
    assert.equal(r.staff.itemId, 0x4a); assert.equal(r.staff.staffAttribute, true); assert(r.staff.kind < 8 && r.staff.maxUses > 1); }
  assert(Array.isArray(r.cases) && r.cases.length <= 3);
  for (const c of r.cases) {
    exact(c, ['id', 'status', 'failureStage', 'setupChanges', 'before', 'commandInputs', 'beforeCommand', 'attempts', 'selectedMenuDowns', 'after', 'replayAfter', 'action', 'replayAction', 'rewards', 'replayRewards']);
    assert(STAFF_CASES.includes(c.id)); assert(['observed', 'probe-error'].includes(c.status)); assert(c.status === 'observed' ? c.failureStage === null : STAFF_STAGES.includes(c.failureStage));
    assert(Array.isArray(c.setupChanges) && c.setupChanges.length <= 4); c.setupChanges.forEach(x => { exact(x, ['unitId', 'field', 'before', 'after']); assert([3, 4].includes(x.unitId)); assert(['inventory0', 'staffRank', 'hp', 'experience'].includes(x.field)); int(x.before, 65535); int(x.after, 65535); });
    for (const key of ['before', 'beforeCommand', 'after', 'replayAfter']) if (c[key] !== null) validateStaffSnapshot(c[key]);
    inputs(c.commandInputs); assert(Array.isArray(c.attempts) && c.attempts.length <= 8);
    c.attempts.forEach((a, i) => { exact(a, ['menuDowns', 'inputs', 'after', 'action', 'effectObserved']); assert.equal(a.menuDowns, i); inputs(a.inputs); validateStaffSnapshot(a.after); action(a.action); bool(a.effectObserved); assert.equal(a.effectObserved, staffEffectObserved(c.beforeCommand, a.after, a.action)); });
    if (c.selectedMenuDowns !== null) int(c.selectedMenuDowns, 7);
    for (const k of ['action', 'replayAction']) if (c[k] !== null) action(c[k]); rewards(c.rewards); rewards(c.replayRewards);
    if (c.status === 'observed') {
      assert(r.staff && c.before && c.beforeCommand && c.after && c.replayAfter && c.action && c.replayAction && c.rewards && c.replayRewards);
      assert.deepEqual(c.before, c.beforeCommand); assert.deepEqual(c.after, c.replayAfter); assert.deepEqual(c.action, c.replayAction); assert.deepEqual(c.rewards, c.replayRewards);
      assert(staffEffectObserved(c.beforeCommand, c.after, c.action));
      const selected = c.attempts.find(a => a.menuDowns === c.selectedMenuDowns); assert(selected?.effectObserved); assert.deepEqual(selected.after, c.after);
      for (let i = 0; i < 2; i++) for (const key of ['id', 'characterId', 'classId', 'x', 'y', 'promoted']) assert.equal(c.before[i][key], c.after[i][key]);
      assert.equal(c.before[1].hp, c.before[1].maxHp - 1);
      assert.equal(c.before[0].inventory[0].uses, c.id === 'last-use' ? 1 : r.staff.maxUses);
      if (c.id === 'experience-disabled') assert.equal(c.before[0].experience, 255);
    }
  }
  assert.equal(new Set(r.cases.map(c => c.id)).size, r.cases.length);
  if (r.status === 'complete') assert(r.cases.length === 3 && r.cases.every(c => c.status === 'observed'));
  assert(Buffer.byteLength(JSON.stringify(r) + '\n') <= PROGRESSION_REPORT_MAX_BYTES); return r;
}
export const serializeStaffReport = r => JSON.stringify(validateStaffReport(r)) + '\n';
export async function publishStaffReport(input, output) {
  assert.equal(basename(output), STAFF_REPORT_NAME); const st = await lstat(input); assert(st.isFile() && !st.isSymbolicLink() && st.size <= PROGRESSION_REPORT_MAX_BYTES);
  const r = validateStaffReport(JSON.parse(await readFile(input, 'utf8'))); await mkdir(dirname(output), {recursive:true}); assert(!(await lstat(dirname(output))).isSymbolicLink()); assert.deepEqual(await readdir(dirname(output)), []);
  await writeFile(output, serializeStaffReport(r), {flag:'wx'}); assert.deepEqual(await readdir(dirname(output)), [STAFF_REPORT_NAME]);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await publishStaffReport(process.argv[2], process.argv[3]);
