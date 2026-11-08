import { describe, expect, test } from 'vitest';
import { BattleController } from '../../src/battleController';
import { restoreBattleController } from '../../src/battleSnapshotController';
import { createReferenceScenario } from '../../src/content/referenceScenario';
import { actionError, performAction } from '../../src/rules/actions';
import { committedBattleSnapshot, validateBattleSnapshot } from '../../src/rules/battleSnapshot';
import { normalizeEquipment } from '../../src/rules/stats';
import { progressionStats, weaponExperienceCategories } from '../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle,
  type RegisteredProgressionCatalog } from '../../src/rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../src/rules/progression/types';
import type { GameState } from '../../src/rules/types';

// Authored safety fixtures, not additional ROM observations or cast assignments.
function fixture(passengerTerrainBlocked = false): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = 'plains';
  state.units.cavalier.position = { x: 1, y: 5 };
  state.units.cavalier.rescuedUnitId = 'lord';
  state.units.lord.carriedBy = 'cavalier'; state.units.lord.position = { x: 1, y: 5 };
  state.units.knight.position = { x: 3, y: 4 };
  if (passengerTerrainBlocked) {
    state.units.lord.classId = 'armor';
    state.map.tiles[4][3].terrainId = 'mountain';
  }
  for (const unit of Object.values(state.units)) normalizeEquipment(state, unit.id);
  return state;
}
function pending(template = fixture()) {
  const control = new BattleController(() => structuredClone(template));
  control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 3, y: 5 });
  control.beginSupport('give'); control.clickTile(control.state.units.knight.position);
  return control;
}
const trade = { type: 'trade' as const, unitId: 'cavalier', targetId: 'knight', unitSlot: 0, targetSlot: 0 };

describe('new Give conservative exchange boundary', () => {
  test('direct and controller paths reject post-Give Trade without mutating any state', () => {
    const control = pending(); control.confirmSupport(); const before = structuredClone(control.state);
    expect(control.alliedTargets('trade')).toEqual([]);
    expect(actionError(control.state, trade)).toMatch(/post-Give/);
    expect(() => performAction(control.state, trade)).toThrow(/post-Give/);
    expect(() => control.execute(trade)).toThrow(/post-Give/);
    expect(control.state).toEqual(before); expect(control.mode).toBe('command');
  });
  test('first post-Take exchange remains allowed and its second exchange remains rejected', () => {
    const template = fixture(); delete template.units.cavalier.rescuedUnitId;
    template.units.knight.rescuedUnitId = 'lord'; template.units.lord.carriedBy = 'knight';
    template.units.lord.position = { ...template.units.knight.position };
    const control = new BattleController(() => structuredClone(template));
    control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 3, y: 5 });
    control.beginSupport('take'); control.clickTile(control.state.units.knight.position); control.confirmSupport();
    expect(control.state.activation).toMatchObject({ transferUsed: true, postTakeTrade: true });
    expect(control.alliedTargets('trade')).toContain('knight');
    expect(() => control.execute(trade)).not.toThrow();
    expect(control.state.activation).toMatchObject({ transferUsed: true, postTakeTrade: false });
    const before = structuredClone(control.state);
    expect(() => performAction(control.state, trade)).toThrow(); expect(control.state).toEqual(before);
  });
  test('no transfer marker is inferred for a legacy committed activation', () => {
    const control = pending(); control.cancel(); control.cancel();
    control.state.activation!.committed = true;
    expect(Object.hasOwn(control.state.activation!, 'transferUsed')).toBe(false);
    // Preserve the historical direct action API; the new guard is scoped only
    // to explicit new transfer history, not all legacy committed commands.
    expect(() => performAction(control.state, trade)).not.toThrow();
    expect(Object.hasOwn(control.state.activation!, 'transferUsed')).toBe(false);
  });
});

describe('carried positions are not independent terrain occupants', () => {
  test('fixed Give into receiver-only terrain validates and reloads the committed state exactly', () => {
    const template = fixture(true), control = pending(template);
    validateBattleSnapshot(control.state, template); control.confirmSupport();
    const raw = JSON.stringify(committedBattleSnapshot(control.state));
    const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw); expect(restored.mode).toBe('command');
    expect(restored.state.units.lord).toMatchObject({ carriedBy: 'knight', position: { x: 3, y: 4 }, hasActed: true });
    expect(restored.state.units.knight.rescuedUnitId).toBe('lord');
  });
  test.each([
    ['non-carried unit on blocked terrain', (s: GameState) => { delete s.units.lord.carriedBy; delete s.units.knight.rescuedUnitId; }],
    ['carrier on blocked terrain', (s: GameState) => { s.units.knight.position = { x: 4, y: 4 }; }],
    ['missing reciprocal carrier link', (s: GameState) => { delete s.units.knight.rescuedUnitId; }],
    ['wrong reciprocal passenger link', (s: GameState) => { s.units.lord.carriedBy = 'cavalier'; }],
    ['unknown carrier', (s: GameState) => { s.units.lord.carriedBy = 'unknown'; }],
    ['self carrier', (s: GameState) => { s.units.lord.carriedBy = 'lord'; }],
    ['nested carrier', (s: GameState) => { s.units.knight.carriedBy = 'archer'; s.units.archer.rescuedUnitId = 'knight'; }],
    ['dead passenger', (s: GameState) => { s.units.lord.stats.hp = 0; }],
    ['dead carrier', (s: GameState) => { s.units.knight.stats.hp = 0; }],
    ['cross-faction carry link', (s: GameState) => { s.units.lord.faction = 'npc'; }],
    ['unsupported hidden flag', (s: GameState) => { s.units.lord.hidden = true; }],
    ['out-of-map carried position', (s: GameState) => { s.units.lord.position.x = s.map.width; }],
    ['non-integer carried position', (s: GameState) => { s.units.lord.position.x = 1.5; }],
  ] as const)('still rejects %s', (_label, mutate) => {
    const template = fixture(true); template.map.tiles[4][4].terrainId = 'wall';
    const control = pending(template); control.confirmSupport();
    mutate(control.state); const raw = JSON.stringify(control.state);
    expect(() => validateBattleSnapshot(control.state, template)).toThrow();
    expect(JSON.stringify(control.state)).toBe(raw);
  });
  test('legacy carried coordinates remain bounded but are not silently synchronized on load', () => {
    const template = fixture(true), control = pending(template); control.confirmSupport();
    control.state.units.lord.position = { x: 1, y: 5 };
    const raw = JSON.stringify(control.state); const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw);
  });
  test('the carried-terrain exception does not permit dropping onto blocked passenger terrain', () => {
    const template = fixture(true); template.map.tiles[4][4].terrainId = 'mountain';
    const control = pending(template); control.confirmSupport();
    control.execute({ type: 'wait', unitId: 'cavalier' });
    const before = structuredClone(control.state);
    expect(() => performAction(control.state, { type: 'drop', unitId: 'knight', to: { x: 4, y: 4 } })).toThrow(/Passenger cannot occupy/);
    expect(control.state).toEqual(before); validateBattleSnapshot(control.state, template);
  });
});

function progressionFixture() {
  const template = fixture(true);
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: 'give-safety', version: 1, contentId: 'authored-carried-terrain', contentVersion: 1,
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
    deriveAwards() { throw new Error('A support action must not request progression awards'); } };
  const context = { catalogs: [catalog] };
  return { context, state: createRuntimeProgressionBattle(catalog, units) };
}
test('progression Give into receiver-only terrain commits once, reloads, and rejects Trade atomically', () => {
  const { context, state } = progressionFixture();
  const control = new BattleController(() => structuredClone(state), context);
  control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 3, y: 5 });
  control.beginSupport('give'); control.clickTile(control.state.units.knight.position);
  const before = structuredClone(control.state), result = control.confirmSupport();
  expect(result.progressionEvents).toEqual([]); expect(control.state.progression!.units).toEqual(before.progression!.units);
  expect(control.state.progression!.operationSequence).toBe(before.progression!.operationSequence + 1);
  expect(control.state.rngState).toBe(before.rngState);
  const raw = serializeRuntimeProgressionBattle(control.state, context), restored = parseRuntimeProgressionBattle(raw, context);
  expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
  expect(() => performAction(restored, trade, context)).toThrow(/post-Give/);
  expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
});
