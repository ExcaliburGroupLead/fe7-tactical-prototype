import { describe, expect, test } from 'vitest';
import { BattleController } from '../../src/battleController';
import { restoreBattleController } from '../../src/battleSnapshotController';
import { createReferenceScenario } from '../../src/content/referenceScenario';
import { actionError, performAction, performActionDetailed } from '../../src/rules/actions';
import { committedBattleSnapshot, validateBattleSnapshot } from '../../src/rules/battleSnapshot';
import { calculateAid, canRescue, canTake, normalizeEquipment } from '../../src/rules/stats';
import { progressionStats, weaponExperienceCategories } from '../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle,
  type RegisteredProgressionCatalog } from '../../src/rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../src/rules/progression/types';
import type { GameState } from '../../src/rules/types';

// Source-derived synthetic regressions, not extra ROM observations.
// StanHash/fe7_us 5c8b3c5, code.s 08023EF8 L38396–38449: exact actor/donor
// faction and donor character/class Supply. Do not copy Give receiver checks.
function fixture(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = 'plains';
  state.units.cavalier.position = { x: 1, y: 5 }; state.units.cavalier.stats.mov = 8;
  state.units.knight.position = { x: 3, y: 4 }; state.units.knight.rescuedUnitId = 'lord';
  state.units.lord.carriedBy = 'knight'; state.units.lord.position = { x: 3, y: 4 };
  for (const unit of Object.values(state.units)) normalizeEquipment(state, unit.id);
  return state;
}
const take = { type: 'take' as const, unitId: 'cavalier', targetId: 'knight' };
const illegal: Array<[string, (s: GameState) => void]> = [
  ['blue receiver / green donor', s => { s.units.knight.faction = s.units.lord.faction = 'npc'; }],
  ['green receiver / blue donor', s => { s.phase = 'npc'; s.units.cavalier.faction = 'npc'; }],
  ['unit Supply donor', s => { s.units.knight.supply = true; }],
  ['class Supply donor', s => { s.classes[s.units.knight.classId].supply = true; }],
];
const playerIllegal = illegal.filter(([label]) => label !== 'green receiver / blue donor');
function moved(template = fixture()) {
  const control = new BattleController(() => structuredClone(template));
  control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 3, y: 5 });
  return control;
}

describe('Take exact-faction and donor Supply legality', () => {
  test.each(illegal)('%s rejects from a valid snapshot with no mutation or facts', (_label, mutate) => {
    const template = fixture(); mutate(template);
    template.units.cavalier.position = { x: 3, y: 5 };
    validateBattleSnapshot(template, template);
    const raw = JSON.stringify(template), state: GameState = JSON.parse(raw);
    expect(canTake(state, 'cavalier', 'knight')).toBe(false);
    expect(actionError(state, take)).toMatch(/cannot take/);
    expect(() => performAction(state, take)).toThrow(/cannot take/);
    expect(() => performActionDetailed(state, take)).toThrow(/cannot take/);
    expect(JSON.stringify(state)).toBe(raw);
    validateBattleSnapshot(state, template); expect(JSON.stringify(state)).toBe(raw);
  });

  test.each(playerIllegal)('%s is absent from controller targets and rejects directly', (_label, mutate) => {
    const template = fixture(); mutate(template); const control = moved(template);
    validateBattleSnapshot(control.state, template);
    const before = structuredClone(control.state);
    expect(control.alliedTargets('take')).not.toContain('knight');
    expect(() => control.beginSupport('take')).toThrow(/No eligible take/);
    expect(() => control.execute(take)).toThrow(/cannot take/);
    expect(control.mode).toBe('command'); expect(control.state).toEqual(before);
  });

  test.each(playerIllegal)('%s invalidates a stale confirmation atomically', (_label, mutate) => {
    const control = moved(); control.beginSupport('take'); control.clickTile({ x: 3, y: 4 });
    expect(control.mode).toBe('take-confirm'); mutate(control.state);
    const before = structuredClone(control.state);
    expect(() => control.confirmSupport()).toThrow(/no longer eligible/);
    expect(() => performAction(control.state, take)).toThrow(/cannot take/);
    expect(control.state).toEqual(before); expect(control.mode).toBe('take-confirm');
  });

  const supported: Array<[string, (s: GameState) => void]> = [
    ['same blue faction, absent Supply', () => {}],
    ['same green faction', s => { s.phase = 'npc'; for (const id of ['cavalier', 'knight', 'lord']) s.units[id].faction = 'npc'; }],
    ['explicit false unit Supply', s => { s.units.knight.supply = false; }],
    ['explicit false class Supply', s => { s.classes[s.units.knight.classId].supply = false; }],
    ['already-ended donor', s => { s.units.knight.hasActed = true; }],
    ['receiver unit Supply is not donor Supply', s => { s.units.cavalier.supply = true; }],
    ['receiver class Supply is not donor Supply', s => { s.classes[s.units.cavalier.classId].supply = true; }],
    ['Aid equality', s => { s.units.lord.stats.con = calculateAid(s, 'cavalier'); }],
    ['sleeping donor is not a Give receiver', s => { s.units.knight.statuses = [{ type: 'sleep', turns: 1 }]; }],
    ['berserk donor is not a Give receiver', s => { s.units.knight.statuses = [{ type: 'berserk', turns: 1 }]; }],
  ];
  test.each(supported)('%s preserves the supported direct transfer and resources', (_label, mutate) => {
    const state = fixture(); mutate(state); state.units.cavalier.position = { x: 3, y: 5 };
    const before = structuredClone(state);
    expect(canTake(state, 'cavalier', 'knight')).toBe(true); expect(actionError(state, take)).toBeUndefined();
    expect(state).toEqual(before);
    const { facts, progressionEvents } = performActionDetailed(state, take);
    expect(progressionEvents).toEqual([]); expect(facts.effects).toEqual([]); expect(facts.randomSource).toBe('none');
    expect(state.activation).toMatchObject({ committed: true, transferUsed: true, postTakeTrade: true });
    expect(state.units.lord.carriedBy).toBe('cavalier'); expect(state.units.knight.rescuedUnitId).toBeUndefined();
    expect(state.rngState).toBe(before.rngState); expect(state.itemInstances).toEqual(before.itemInstances);
    for (const id of Object.keys(state.units)) {
      expect(state.units[id].stats).toEqual(before.units[id].stats);
      expect(state.units[id].inventory).toEqual(before.units[id].inventory);
    }
    expect(state.units.knight.hasActed).toBe(before.units.knight.hasActed);
  });

  test('same-faction direct/controller parity and fixed save reload retain exact history', () => {
    const template = fixture(), control = moved(template), direct = structuredClone(control.state);
    const before = structuredClone(control.state);
    expect(control.alliedTargets('take')).toContain('knight'); control.beginSupport('take'); control.clickTile({ x: 3, y: 4 });
    control.cancel(); control.cancel(); expect(control.state).toEqual(before);
    control.beginSupport('take'); control.clickTile({ x: 3, y: 4 }); control.confirmSupport(); performAction(direct, take);
    expect(control.state).toEqual(direct);
    const raw = JSON.stringify(committedBattleSnapshot(control.state));
    const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw); expect(restored.mode).toBe('command');
    expect(restored.alliedTargets('trade')).toContain('knight');
    expect(() => restored.execute(take)).toThrow(/Transfer already used/); expect(JSON.stringify(restored.state)).toBe(raw);
  });

  test('Rescue retains its independent blue/green alliance rule', () => {
    const state = fixture(); delete state.units.knight.rescuedUnitId; delete state.units.lord.carriedBy;
    state.units.lord.faction = 'npc'; state.units.lord.position = { x: 2, y: 5 };
    expect(canRescue(state, 'cavalier', 'lord')).toBe(true);
    expect(actionError(state, { type: 'rescue', unitId: 'cavalier', targetId: 'lord' })).toBeUndefined();
  });

  test.each(['absent', 'available', 'consumed'] as const)('legacy %s post-Take marker bytes are not migrated', marker => {
    const template = fixture(), control = moved(template); control.execute(take);
    delete control.state.activation!.transferUsed;
    if (marker === 'absent') delete control.state.activation!.postTakeTrade;
    else control.state.activation!.postTakeTrade = marker === 'available';
    const raw = JSON.stringify(control.state);
    const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw); expect(restored.alliedTargets('take')).toEqual([]);
    expect(() => restored.execute(take)).toThrow(/provenance is unknown/);
    expect(JSON.stringify(restored.state)).toBe(raw);
  });
});

function progressionFixture(mutate: (s: GameState) => void) {
  const template = fixture(); mutate(template); template.units.cavalier.position = { x: 3, y: 5 };
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: 'take-legality', version: 1, contentId: 'authored-take-legality', contentVersion: 1,
    policies: Object.fromEntries(['experience', 'weaponExperience', 'growth', 'promotion', 'random'].map(key => [key, { id: `explicit-${key}`, version: 1 }])) as ProgressionProfileV1['policies'],
    classes: {}, units: {}, growthProfileIds: ['growth'], promotionPaths: []
  };
  const units: Record<string, UnitProgressV1> = {};
  for (const unit of Object.values(template.units)) {
    profile.classes[unit.classId] = { maxLevel: 20, maxExperience: 255,
      statCaps: Object.fromEntries(progressionStats.map(key => [key, key === 'maxHp' ? 60 : 40])) as ProgressionProfileV1['classes'][string]['statCaps'],
      weaponExperienceCaps: Object.fromEntries(weaponExperienceCategories.map(key => [key, 251])) };
    profile.units[unit.id] = { initialClassId: unit.classId, growthProfileId: 'growth' };
    units[unit.id] = { level: 1, experience: 0, weaponExperience: Object.fromEntries(weaponExperienceCategories.map(key => [key, 251])),
      growthProfileId: 'growth', classHistory: [unit.classId] };
  }
  const catalog: RegisteredProgressionCatalog = { profile, template, categories: [...weaponExperienceCategories],
    randomPolicy: 'prototype-mulberry32-u16-v1', levelPolicy: 'fe7-ordinary-v1',
    growth: { growth: { rates: [0, 0, 0, 0, 0, 0, 0], caps: [60, 40, 40, 40, 40, 40, 40], powerStat: 'str', growthBoost: false } },
    deriveAwards() { throw new Error('Take must not request progression awards'); } };
  return { context: { catalogs: [catalog] }, state: createRuntimeProgressionBattle(catalog, units) };
}
describe('Take legality with shared progression persistence', () => {
  test.each(illegal)('%s rejects without changing saved progression, RNG or history', (_label, mutate) => {
    const { state, context } = progressionFixture(mutate), raw = serializeRuntimeProgressionBattle(state, context);
    const restored = parseRuntimeProgressionBattle(raw, context);
    expect(() => performAction(restored, take, context)).toThrow(/cannot take/);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
  });
  test('same-faction Take awards nothing and roundtrips the committed activation', () => {
    const { state, context } = progressionFixture(() => {}), before = structuredClone(state);
    expect(performAction(state, take, context).progressionEvents).toEqual([]);
    expect(state.progression!.units).toEqual(before.progression!.units); expect(state.rngState).toBe(before.rngState);
    expect(state.progression!.operationSequence).toBe(before.progression!.operationSequence + 1);
    const raw = serializeRuntimeProgressionBattle(state, context), restored = parseRuntimeProgressionBattle(raw, context);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
    expect(restored.activation).toMatchObject({ committed: true, transferUsed: true, postTakeTrade: true });
  });
});
