import { describe, expect, test } from 'vitest';
import { BattleController } from '../../src/battleController';
import { restoreBattleController } from '../../src/battleSnapshotController';
import { createReferenceScenario } from '../../src/content/referenceScenario';
import { actionError, performAction, performActionDetailed } from '../../src/rules/actions';
import { committedBattleSnapshot, validateBattleSnapshot } from '../../src/rules/battleSnapshot';
import { normalizeEquipment } from '../../src/rules/stats';
import { progressionStats, weaponExperienceCategories } from '../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle,
  type RegisteredProgressionCatalog } from '../../src/rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../src/rules/progression/types';
import type { GameState } from '../../src/rules/types';

// Synthetic source-legality regressions, not additional ROM observations.
// Pinned FE7 08021E10 excludes actor Supply; 08023CC0 checks direct-target
// exact faction, Supply and Berserk. ListTradeTargets also applies that filter
// to the actor's own passenger. Adjacent-carrier passengers remain unsupported.
function fixture(): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = 'plains';
  state.units.cavalier.position = { x: 1, y: 5 }; state.units.cavalier.stats.mov = 8;
  state.units.knight.position = { x: 3, y: 4 };
  state.units.cavalier.inventory = state.units.archer.inventory.splice(0, 1);
  for (const unit of Object.values(state.units)) normalizeEquipment(state, unit.id);
  return state;
}
const trade = { type: 'trade' as const, unitId: 'cavalier', targetId: 'knight', unitSlot: 0, targetSlot: 0 };
const illegal: Array<[string, (s: GameState) => void]> = [
  ['blue actor / green target', s => { s.units.knight.faction = 'npc'; }],
  ['green actor / blue target', s => { s.phase = 'npc'; s.units.cavalier.faction = 'npc'; }],
  ['actor unit Supply', s => { s.units.cavalier.supply = true; }],
  ['actor class Supply', s => { s.classes[s.units.cavalier.classId].supply = true; }],
  ['target unit Supply', s => { s.units.knight.supply = true; }],
  ['target class Supply', s => { s.classes[s.units.knight.classId].supply = true; }],
  ['target Berserk', s => { s.units.knight.statuses = [{ type: 'berserk', turns: 1 }]; }],
];
const playerIllegal = illegal.filter(([label]) => label !== 'green actor / blue target');
function moved(template = fixture()) {
  const control = new BattleController(() => structuredClone(template));
  control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 3, y: 5 });
  return control;
}
function select(control: BattleController, targetId = 'knight') {
  control.beginSupport('trade'); control.clickTile(control.state.units[targetId].position);
  control.chooseTradeSlot(0); control.chooseTradeSlot(0);
}
function afterTake() {
  const template = fixture(); template.units.knight.rescuedUnitId = 'lord';
  template.units.lord.carriedBy = 'knight'; template.units.lord.position = { x: 3, y: 4 };
  const control = moved(template);
  control.beginSupport('take'); control.clickTile({ x: 3, y: 4 }); control.confirmSupport();
  return { template, control };
}

describe('Trade actor and direct-target eligibility', () => {
  test.each(illegal)('%s rejects both canonical APIs atomically', (_label, mutate) => {
    const state = fixture(); mutate(state); state.units.cavalier.position = { x: 3, y: 5 };
    const raw = JSON.stringify(state);
    expect(actionError(state, trade)).toMatch(/cannot trade/);
    expect(() => performAction(state, trade)).toThrow(/cannot trade/);
    expect(() => performActionDetailed(state, trade)).toThrow(/cannot trade/);
    expect(JSON.stringify(state)).toBe(raw);
  });
  test.each(playerIllegal)('%s is absent from the controller target query', (_label, mutate) => {
    const template = fixture(); mutate(template); const control = moved(template), before = structuredClone(control.state);
    expect(control.alliedTargets('trade')).not.toContain('knight');
    expect(() => control.beginSupport('trade')).toThrow(/No eligible trade/);
    expect(() => control.execute(trade)).toThrow(/cannot trade/);
    expect(control.mode).toBe('command'); expect(control.state).toEqual(before);
  });
  test.each(playerIllegal)('%s invalidates a stale controller confirmation', (_label, mutate) => {
    const control = moved(); select(control); mutate(control.state); const before = structuredClone(control.state);
    expect(() => control.confirmSupport()).toThrow(/no longer eligible/);
    expect(() => performAction(control.state, trade)).toThrow(/cannot trade/);
    expect(control.mode).toBe('trade-confirm'); expect(control.state).toEqual(before);
  });

  test.each([
    ['absent Supply', (_s: GameState) => {}],
    ['explicit false Supply', (s: GameState) => {
      for (const id of ['cavalier', 'knight']) { s.units[id].supply = false; s.classes[s.units[id].classId].supply = false; }
    }],
    ['sleeping target', (s: GameState) => { s.units.knight.statuses = [{ type: 'sleep', turns: 1 }]; }],
    ['already-ended target', (s: GameState) => { s.units.knight.hasActed = true; }],
  ] as const)('%s remains eligible with pure cancellation and direct/controller parity', (_label, mutate) => {
    const template = fixture(); mutate(template); const control = moved(template), before = structuredClone(control.state);
    expect(control.alliedTargets('trade')).toContain('knight'); expect(actionError(control.state, trade)).toBeUndefined();
    select(control); control.cancel(); control.cancel(); control.cancel(); control.cancel();
    expect(control.state).toEqual(before); select(control);
    const direct = structuredClone(control.state), detailed = performActionDetailed(direct, trade);
    control.confirmSupport(); expect(control.state).toEqual(direct);
    expect(detailed.progressionEvents).toEqual([]); expect(detailed.facts.effects).toEqual([]);
    expect(detailed.facts.randomSource).toBe('none'); expect(control.state.rngState).toBe(before.rngState);
    expect(control.state.itemInstances).toEqual(before.itemInstances);
    expect(control.state.units.cavalier.inventory[0]).toBe(before.units.knight.inventory[0]);
    expect(control.state.units.knight.inventory[0]).toBe(before.units.cavalier.inventory[0]);
    for (const id of Object.keys(before.units)) {
      expect(control.state.units[id].stats).toEqual(before.units[id].stats);
      expect(control.state.units[id].hasActed).toBe(before.units[id].hasActed);
      expect(control.state.units[id].statuses).toEqual(before.units[id].statuses);
    }
    expect(control.state.activation).toMatchObject({ committed: true, movementSpent: 2 });
    expect(control.state.activation?.transferUsed).toBeUndefined();
  });
  test('same green faction remains supported by the direct action in its phase', () => {
    const state = fixture(); state.phase = 'npc'; state.units.cavalier.faction = state.units.knight.faction = 'npc';
    state.units.cavalier.position = { x: 3, y: 5 };
    expect(actionError(state, trade)).toBeUndefined(); expect(() => performAction(state, trade)).not.toThrow();
  });
});

describe('Trade preserves bounded passenger and legacy history contracts', () => {
  test('first post-Take own-passenger exchange survives save/reload and is consumed once', () => {
    const { template, control } = afterTake(), before = structuredClone(control.state);
    const raw = JSON.stringify(committedBattleSnapshot(control.state));
    const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw); expect(restored.alliedTargets('trade')).toContain('lord');
    select(restored, 'lord'); const direct = structuredClone(restored.state);
    performAction(direct, { ...trade, targetId: 'lord' }); restored.confirmSupport();
    expect(restored.state).toEqual(direct);
    expect(restored.state.activation).toMatchObject({ transferUsed: true, postTakeTrade: false });
    expect(restored.state.units.lord.carriedBy).toBe('cavalier'); expect(restored.state.units.cavalier.rescuedUnitId).toBe('lord');
    expect(restored.state.rngState).toBe(before.rngState);
    const usedRaw = JSON.stringify(committedBattleSnapshot(restored.state));
    const again = restoreBattleController(JSON.parse(usedRaw), () => structuredClone(template));
    expect(JSON.stringify(again.state)).toBe(usedRaw); expect(again.alliedTargets('trade')).toEqual([]);
    expect(() => again.execute({ ...trade, targetId: 'lord' })).toThrow(/already used/);
    expect(JSON.stringify(again.state)).toBe(usedRaw);
  });
  test.each([
    ['actor unit Supply', (s: GameState) => { s.units.cavalier.supply = true; }],
    ['actor class Supply', (s: GameState) => { s.classes[s.units.cavalier.classId].supply = true; }],
    ['passenger unit Supply', (s: GameState) => { s.units.lord.supply = true; }],
    ['passenger class Supply', (s: GameState) => { s.classes[s.units.lord.classId].supply = true; }],
    ['passenger Berserk', (s: GameState) => { s.units.lord.statuses = [{ type: 'berserk', turns: 1 }]; }],
  ] as const)('%s rejects without consuming the existing first-exchange allowance', (_label, mutate) => {
    const { control } = afterTake(); select(control, 'lord'); mutate(control.state);
    const before = structuredClone(control.state), passengerTrade = { ...trade, targetId: 'lord' };
    expect(control.alliedTargets('trade')).not.toContain('lord'); expect(actionError(control.state, passengerTrade)).toMatch(/cannot trade/);
    expect(() => control.confirmSupport()).toThrow(/no longer eligible/);
    expect(() => performAction(control.state, passengerTrade)).toThrow(/cannot trade/);
    expect(control.state).toEqual(before); expect(control.state.activation?.postTakeTrade).toBe(true);
  });
  test('a different carrier passenger does not acquire the own-passenger exception', () => {
    const { control } = afterTake(); control.state.units.knight.rescuedUnitId = 'archer';
    control.state.units.archer.carriedBy = 'knight'; control.state.units.archer.position = { x: 3, y: 4 };
    const before = structuredClone(control.state);
    expect(control.alliedTargets('trade')).not.toContain('archer');
    expect(() => performAction(control.state, { ...trade, targetId: 'archer' })).toThrow(/Invalid allied target/);
    expect(control.state).toEqual(before);
  });
  test('unmarked committed saves preserve bytes and the historical direct/UI distinction', () => {
    const template = fixture(), control = moved(template); control.execute(trade);
    validateBattleSnapshot(control.state, template); const raw = JSON.stringify(control.state);
    const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
    expect(JSON.stringify(restored.state)).toBe(raw); expect(restored.alliedTargets('trade')).toEqual([]);
    expect(actionError(restored.state, trade)).toBeUndefined(); expect(JSON.stringify(restored.state)).toBe(raw);
    expect(() => performAction(restored.state, trade)).not.toThrow();
    expect(restored.state.activation?.transferUsed).toBeUndefined(); expect(restored.state.activation?.postTakeTrade).toBeUndefined();
  });
});

function progressionFixture(mutate: (s: GameState) => void) {
  const template = fixture(); mutate(template); template.units.cavalier.position = { x: 3, y: 5 };
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: 'trade-legality', version: 1, contentId: 'authored-trade-legality', contentVersion: 1,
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
    deriveAwards() { throw new Error('Trade must not request progression awards'); } };
  return { context: { catalogs: [catalog] }, state: createRuntimeProgressionBattle(catalog, units) };
}
describe('Trade legality with progression and strict save compatibility', () => {
  // Live progression saves do not support conditions; Berserk is tested above.
  test.each(illegal.filter(([label]) => label !== 'target Berserk'))('%s rejects without changing serialized progression', (_label, mutate) => {
    const { state, context } = progressionFixture(mutate), raw = serializeRuntimeProgressionBattle(state, context);
    const restored = parseRuntimeProgressionBattle(raw, context);
    expect(() => performAction(restored, trade, context)).toThrow(/cannot trade/);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
  });
  test('accepted exchange awards nothing, preserves RNG and reloads exact committed state', () => {
    const { state, context } = progressionFixture(() => {}), before = structuredClone(state);
    expect(performAction(state, trade, context).progressionEvents).toEqual([]);
    expect(state.progression!.units).toEqual(before.progression!.units); expect(state.rngState).toBe(before.rngState);
    expect(state.itemInstances).toEqual(before.itemInstances);
    expect(state.progression!.operationSequence).toBe(before.progression!.operationSequence + 1);
    const raw = serializeRuntimeProgressionBattle(state, context), restored = parseRuntimeProgressionBattle(raw, context);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw); expect(restored.activation?.committed).toBe(true);
  });
});
