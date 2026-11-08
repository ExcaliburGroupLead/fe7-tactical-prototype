import { describe, expect, test } from 'vitest';
import { BattleController } from '../../src/battleController';
import { restoreBattleController } from '../../src/battleSnapshotController';
import { createReferenceScenario } from '../../src/content/referenceScenario';
import { actionError, performAction, performActionDetailed } from '../../src/rules/actions';
import { committedBattleSnapshot, validateBattleSnapshot } from '../../src/rules/battleSnapshot';
import { calculateAid, canRescue, normalizeEquipment } from '../../src/rules/stats';
import { progressionStats, weaponExperienceCategories } from '../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle,
  type RegisteredProgressionCatalog } from '../../src/rules/progression/runtime';
import { createProgressionSession, parseProgressionSession, serializeProgressionSession } from '../../src/rules/progression/session';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../src/rules/progression/types';
import type { Faction, GameState } from '../../src/rules/types';

// Source-derived synthetic compatibility tests, not FE7 SRAM or new ROM evidence.
// Pinned code.s 08023DD8 calls AreUnitIdsAllied (0x80), not exact faction (0xC0).
// The approved correction changes only the persisted relationship predicate.
function fixture(carrier: Faction = 'player', passenger: Faction = 'npc'): GameState {
  const state = createReferenceScenario();
  for (const row of state.map.tiles) for (const tile of row) tile.terrainId = 'plains';
  state.phase = carrier === 'neutral' ? 'player' : carrier;
  state.units.cavalier.faction = state.units.knight.faction = carrier;
  state.units.cavalier.position = { x: 1, y: 5 };
  state.units.knight.position = { x: 1, y: 4 };
  state.units.lord.faction = passenger; state.units.lord.position = { x: 2, y: 5 };
  for (const unit of Object.values(state.units)) normalizeEquipment(state, unit.id);
  return state;
}
const rescue = { type: 'rescue' as const, unitId: 'cavalier', targetId: 'lord' };
const wait = { type: 'wait' as const, unitId: 'cavalier' };
const take = { type: 'take' as const, unitId: 'knight', targetId: 'cavalier' };
const drop = { type: 'drop' as const, unitId: 'knight', to: { x: 2, y: 4 } };
function linked(template: GameState) {
  const state = structuredClone(template);
  state.units.cavalier.rescuedUnitId = 'lord'; state.units.lord.carriedBy = 'cavalier';
  return state;
}
function fixedReload(state: GameState, template: GameState) {
  const before = JSON.stringify(state), raw = JSON.stringify(committedBattleSnapshot(state));
  const restored = restoreBattleController(JSON.parse(raw), () => structuredClone(template));
  expect(JSON.stringify(restored.state)).toBe(raw); expect(JSON.stringify(state)).toBe(before);
  return restored;
}
function selected(template: GameState) {
  const control = new BattleController(() => structuredClone(template));
  control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 1, y: 5 });
  return control;
}

describe('allied Rescue legal actions before persistence correction', () => {
  test.each([['player', 'npc'], ['npc', 'player']] as const)('%s rescues %s with no resources or rewards', (carrier, passenger) => {
    const state = fixture(carrier, passenger), before = structuredClone(state);
    validateBattleSnapshot(state, before);
    expect(canRescue(state, 'cavalier', 'lord')).toBe(true); expect(actionError(state, rescue)).toBeUndefined();
    expect(state).toEqual(before);
    const detail = performActionDetailed(state, rescue);
    expect(detail.progressionEvents).toEqual([]); expect(detail.facts.effects).toEqual([]);
    expect(detail.facts.randomSource).toBe('none'); expect(state.rngState).toBe(before.rngState);
    expect(state.itemInstances).toEqual(before.itemInstances);
    expect(state.units.cavalier.rescuedUnitId).toBe('lord'); expect(state.units.lord.carriedBy).toBe('cavalier');
    expect(state.units.lord.faction).toBe(passenger); expect(state.units.lord.position).toEqual(before.units.lord.position);
    expect(state.units.lord.hasActed).toBe(before.units.lord.hasActed);
    for (const id of Object.keys(state.units)) {
      expect(state.units[id].stats).toEqual(before.units[id].stats);
      expect(state.units[id].inventory).toEqual(before.units[id].inventory);
    }
  });

  test('player controller query/cancel and confirmed Rescue match the direct action', () => {
    const control = selected(fixture()), before = structuredClone(control.state);
    expect(control.alliedTargets('rescue')).toContain('lord');
    control.beginSupport('rescue'); control.clickTile({ x: 2, y: 5 }); control.cancel(); control.cancel();
    expect(control.state).toEqual(before);
    const direct = structuredClone(before); performAction(direct, rescue);
    control.beginSupport('rescue'); control.clickTile({ x: 2, y: 5 }); control.confirmSupport();
    expect(control.state).toEqual(direct); expect(control.mode).toBe('canto');
  });

  test('existing allied Take/Drop preserve other-phase flags and do not grant passenger Trade/Give', () => {
    const state = fixture(); performAction(state, rescue); performAction(state, wait);
    const passenger = structuredClone(state.units.lord); performAction(state, take);
    expect(state.units.lord).toEqual({ ...passenger, carriedBy: 'knight' });
    expect(state.activation).toMatchObject({ committed: true, transferUsed: true });
    expect(state.activation?.postTakeTrade).toBeUndefined();
    expect(actionError(state, { type: 'trade', unitId: 'knight', targetId: 'lord', unitSlot: 0, targetSlot: 0 })).toBeDefined();
    expect(actionError(state, { type: 'give', unitId: 'knight', targetId: 'cavalier' })).toBeDefined();
    performAction(state, drop);
    expect(state.units.lord.carriedBy).toBeUndefined(); expect(state.units.lord.position).toEqual(drop.to);
    expect(state.units.lord.hasActed).toBe(passenger.hasActed); expect(state.units.lord.faction).toBe('npc');
  });

  test('Aid equality remains legal and an oversized allied passenger is atomically rejected', () => {
    const state = fixture(); state.units.lord.stats.con = calculateAid(state, 'cavalier');
    expect(canRescue(state, 'cavalier', 'lord')).toBe(true);
    state.units.lord.stats.con++; const raw = JSON.stringify(state);
    expect(canRescue(state, 'cavalier', 'lord')).toBe(false);
    expect(() => performAction(state, rescue)).toThrow(/cannot carry/); expect(JSON.stringify(state)).toBe(raw);
    const control = selected(state); expect(control.alliedTargets('rescue')).not.toContain('lord');
  });
});

describe('fixed-content allied persistence acceptance', () => {
  test.each([['player', 'npc'], ['npc', 'player']] as const)('%s/%s Rescue saves and reloads without changing legacy coordinates', (carrier, passenger) => {
    const template = fixture(carrier, passenger), state = structuredClone(template); performAction(state, rescue);
    const restored = fixedReload(state, template);
    expect(restored.mode).toBe('canto'); expect(restored.state.units.lord.position).toEqual(template.units.lord.position);
    expect(restored.state.units.lord.faction).toBe(passenger);
  });

  test('controller Rescue, Canto preview rollback, Take and Drop remain usable between reloads', () => {
    const template = fixture(), control = selected(template);
    control.beginSupport('rescue'); control.clickTile({ x: 2, y: 5 }); control.confirmSupport();
    control.clickTile({ x: 2, y: 5 });
    const restored = fixedReload(control.state, template);
    expect(restored.state.units.cavalier.position).toEqual({ x: 1, y: 5 });
    expect(control.state.units.cavalier.position).toEqual({ x: 2, y: 5 });
    restored.execute(wait); restored.clickTile({ x: 1, y: 4 }); restored.clickTile({ x: 1, y: 4 });
    restored.beginSupport('take'); restored.clickTile({ x: 1, y: 5 }); restored.confirmSupport();
    const transferred = fixedReload(restored.state, template);
    expect(transferred.mode).toBe('command'); expect(transferred.state.activation?.postTakeTrade).toBeUndefined();
    expect(transferred.alliedTargets('trade')).not.toContain('lord');
    expect(transferred.state.units.lord.position).toEqual(template.units.lord.position);
    transferred.beginSupport('drop'); transferred.clickTile(drop.to); transferred.confirmSupport();
    const ended = fixedReload(transferred.state, template);
    expect(ended.state.units.lord).toMatchObject({ faction: 'npc', position: drop.to, hasActed: false });
    expect(ended.state.units.lord.carriedBy).toBeUndefined(); expect(ended.state.units.knight.rescuedUnitId).toBeUndefined();
  });

  test('allied carried-only terrain is accepted without synchronizing a stale position', () => {
    const template = fixture(); template.map.tiles[5][2].terrainId = 'wall';
    const state = linked(template); const restored = fixedReload(state, template);
    expect(restored.state.units.lord.position).toEqual({ x: 2, y: 5 });
    const raw = JSON.stringify(restored.state);
    expect(() => performAction(restored.state, { type: 'drop', unitId: 'cavalier', to: { x: 2, y: 5 } })).toThrow(/Passenger cannot occupy/);
    expect(JSON.stringify(restored.state)).toBe(raw);
  });

  test.each([['player', 'npc', false], ['player', 'npc', true], ['npc', 'player', false], ['npc', 'player', true]] as const)(
    '%s/%s allied Take/Drop preserve ended=%s across direct reloads', (carrier, passenger, ended) => {
      const template = fixture(carrier, passenger); template.units.lord.hasActed = ended;
      let state = structuredClone(template); performAction(state, rescue);
      state = fixedReload(state, template).state; performAction(state, wait); performAction(state, take);
      state = fixedReload(state, template).state;
      expect(state.units.lord).toMatchObject({ faction: passenger, position: template.units.lord.position, hasActed: ended, carriedBy: 'knight' });
      expect(state.activation?.postTakeTrade).toBeUndefined(); performAction(state, drop);
      state = fixedReload(state, template).state;
      expect(state.units.lord).toMatchObject({ faction: passenger, position: drop.to, hasActed: ended });
      expect(state.units.lord.carriedBy).toBeUndefined();
    });
});

describe('relationship validation does not replace identity or structural safety', () => {
  test.each(['player', 'npc', 'enemy'] as const)('legacy same-%s carry retains exact bytes', faction => {
    const template = fixture(faction, faction), state = structuredClone(template); performAction(state, rescue);
    const restored = fixedReload(state, template);
    expect(restored.state.units.cavalier.faction).toBe(faction); expect(restored.state.units.lord.faction).toBe(faction);
    expect(restored.state.activation?.postTakeTrade).toBeUndefined(); expect(restored.state.activation?.transferUsed).toBeUndefined();
  });

  test.each([
    ['player', 'enemy'], ['enemy', 'player'], ['npc', 'enemy'], ['enemy', 'npc'],
    ['player', 'neutral'], ['neutral', 'player'], ['npc', 'neutral'], ['neutral', 'npc'],
    ['enemy', 'neutral'], ['neutral', 'enemy'],
  ] as const)('rejects an identity-correct %s/%s link', (carrier, passenger) => {
    const template = fixture(carrier, passenger), state = linked(template), raw = JSON.stringify(state);
    expect(() => validateBattleSnapshot(state, template)).toThrow(/links disagree/); expect(JSON.stringify(state)).toBe(raw);
  });

  test('rejects the pre-existing synthetic neutral/neutral loophole', () => {
    const template = fixture('neutral', 'neutral'), state = linked(template);
    expect(() => validateBattleSnapshot(state, template)).toThrow(/links disagree/);
  });

  test('fixed trusted stats retain their existing scope without a new Aid migration rule', () => {
    const template = fixture('player', 'player'); template.units.lord.stats.con = calculateAid(template, 'cavalier') + 1;
    const state = linked(template), raw = JSON.stringify(state);
    // This authored starting link is not a legal new Rescue. Fixed validation
    // has never rechecked capacity; progression validation separately does.
    validateBattleSnapshot(state, template); expect(JSON.stringify(fixedReload(state, template).state)).toBe(raw);
  });

  test.each([
    ['faction identity mutation', (s: GameState) => { s.units.lord.faction = 'npc'; }],
    ['unknown carrier', (s: GameState) => { s.units.lord.carriedBy = 'unknown'; }],
    ['self carrier', (s: GameState) => { s.units.lord.carriedBy = 'lord'; }],
    ['missing carrier link', (s: GameState) => { delete s.units.cavalier.rescuedUnitId; }],
    ['missing passenger link', (s: GameState) => { delete s.units.lord.carriedBy; }],
    ['nested carrier', (s: GameState) => { s.units.cavalier.carriedBy = 'knight'; s.units.knight.rescuedUnitId = 'cavalier'; }],
    ['dead carrier', (s: GameState) => { s.units.cavalier.stats.hp = 0; }],
    ['dead passenger', (s: GameState) => { s.units.lord.stats.hp = 0; }],
    ['carrier blocked terrain', (s: GameState) => { s.units.cavalier.position = { x: 4, y: 5 }; }],
    ['unrelated blocked terrain', (s: GameState) => { s.units.archer.position = { x: 4, y: 5 }; }],
    ['out-of-bounds carried position', (s: GameState) => { s.units.lord.position.x = s.map.width; }],
  ] as const)('still rejects %s with no input mutation', (_label, mutate) => {
    const template = fixture('player', 'player'); template.map.tiles[5][4].terrainId = 'wall';
    const state = linked(template); mutate(state); const raw = JSON.stringify(state);
    expect(() => validateBattleSnapshot(state, template)).toThrow(); expect(JSON.stringify(state)).toBe(raw);
  });
});

function progression(template = fixture()) {
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: 'allied-rescue', version: 1, contentId: 'authored-allied-rescue', contentVersion: 1,
    policies: Object.fromEntries(['experience', 'weaponExperience', 'growth', 'promotion', 'random'].map(key => [key, { id: `explicit-${key}`, version: 1 }])) as ProgressionProfileV1['policies'],
    classes: {}, units: {}, growthProfileIds: ['growth'], promotionPaths: [],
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
    randomPolicy: 'prototype-mulberry32-u16-v1', levelPolicy: 'fe7-ordinary-v1', growth: {},
    deriveAwards() { throw new Error('Rescue/Take/Drop must not request progression awards'); } };
  return { catalog, context: { catalogs: [catalog] }, state: createRuntimeProgressionBattle(catalog, units) };
}

describe('registered-progression allied persistence acceptance', () => {
  test.each([['player', 'npc'], ['npc', 'player']] as const)('%s/%s Rescue commits once and reloads both progression envelopes', (carrier, passenger) => {
    const { state, context, catalog } = progression(fixture(carrier, passenger)), before = structuredClone(state);
    const detail = performActionDetailed(state, rescue, context);
    expect(detail.progressionEvents).toEqual([]); expect(state.rngState).toBe(before.rngState);
    expect(state.progression!.units).toEqual(before.progression!.units);
    expect(state.progression!.operationSequence).toBe(before.progression!.operationSequence + 1);
    const raw = serializeRuntimeProgressionBattle(state, context), restored = parseRuntimeProgressionBattle(raw, context);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
    const plain = structuredClone(restored); delete plain.progression;
    const session = createProgressionSession(plain, restored.progression!.units, catalog.profile, catalog.template, 'numeric-wexp');
    const sessionRaw = serializeProgressionSession(session, catalog.profile, catalog.template, 'numeric-wexp');
    expect(serializeProgressionSession(parseProgressionSession(sessionRaw, catalog.profile, catalog.template, 'numeric-wexp'), catalog.profile, catalog.template, 'numeric-wexp')).toBe(sessionRaw);
  });

  test('progression controller Rescue matches direct actions and retains Take/Drop after reload', () => {
    const { state, context } = progression(), control = new BattleController(() => structuredClone(state), context);
    control.clickTile({ x: 1, y: 5 }); control.clickTile({ x: 1, y: 5 });
    const direct = structuredClone(control.state), initial = structuredClone(control.state);
    control.beginSupport('rescue'); control.clickTile({ x: 2, y: 5 }); control.confirmSupport();
    performAction(direct, rescue, context); expect(control.state).toEqual(direct);
    let restored = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(direct, context), context);
    for (const action of [wait, take, drop]) {
      expect(performAction(restored, action, context).progressionEvents).toEqual([]);
      const raw = serializeRuntimeProgressionBattle(restored, context);
      restored = parseRuntimeProgressionBattle(raw, context); expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
    }
    expect(restored.progression!.units).toEqual(initial.progression!.units);
    expect(restored.rngState).toBe(initial.rngState); expect(restored.itemInstances).toEqual(initial.itemInstances);
    expect(restored.units.lord).toMatchObject({ faction: 'npc', position: drop.to, hasActed: false });
  });

  test('unchanged same-faction progression bytes and capacity guard remain strict', () => {
    const { state, context } = progression(fixture('player', 'player')); performAction(state, rescue, context);
    const raw = serializeRuntimeProgressionBattle(state, context), restored = parseRuntimeProgressionBattle(raw, context);
    expect(serializeRuntimeProgressionBattle(restored, context)).toBe(raw);
    restored.units.lord.stats.con = calculateAid(restored, 'cavalier') + 1;
    const invalid = JSON.stringify(restored);
    expect(() => serializeRuntimeProgressionBattle(restored, context)).toThrow(/carrying capacity/);
    expect(() => performAction(restored, wait, context)).toThrow(/carrying capacity/);
    expect(JSON.stringify(restored)).toBe(invalid);
  });

  test('the same progression capacity guard also checks an otherwise valid allied link', () => {
    const { state, context } = progression(); performAction(state, rescue, context);
    const raw = serializeRuntimeProgressionBattle(state, context), envelope = JSON.parse(raw);
    envelope.battle.units.lord.stats.con = calculateAid(state, 'cavalier') + 1;
    expect(() => parseRuntimeProgressionBattle(JSON.stringify(envelope), context)).toThrow(/carrying capacity/);
    expect(serializeRuntimeProgressionBattle(state, context)).toBe(raw);
  });

  test.each([
    ['identity mutation', (s: GameState) => { s.units.lord.faction = 'player'; }],
    ['missing reciprocal link', (s: GameState) => { delete s.units.cavalier.rescuedUnitId; }],
    ['nested carrier', (s: GameState) => { s.units.cavalier.carriedBy = 'knight'; s.units.knight.rescuedUnitId = 'cavalier'; }],
    ['dead passenger', (s: GameState) => { s.units.lord.stats.hp = 0; }],
  ] as const)('progression rejects allied %s without changing a good envelope', (_label, mutate) => {
    const { state, context } = progression(); performAction(state, rescue, context);
    const raw = serializeRuntimeProgressionBattle(state, context), envelope = JSON.parse(raw);
    mutate(envelope.battle);
    expect(() => parseRuntimeProgressionBattle(JSON.stringify(envelope), context)).toThrow();
    expect(serializeRuntimeProgressionBattle(state, context)).toBe(raw);
  });

  test.each([['player', 'enemy'], ['npc', 'enemy'], ['neutral', 'neutral']] as const)(
    'progression rejects an identity-correct %s/%s link without rewriting input', (carrier, passenger) => {
      const { state, context } = progression(fixture(carrier, passenger));
      const raw = serializeRuntimeProgressionBattle(state, context), envelope = JSON.parse(raw);
      envelope.battle = linked(envelope.battle);
      expect(() => parseRuntimeProgressionBattle(JSON.stringify(envelope), context)).toThrow(/links disagree/);
      expect(serializeRuntimeProgressionBattle(state, context)).toBe(raw);
    });

  test('successful allied Rescue never rewrites the earlier serialized envelope', () => {
    const { state, context } = progression(), raw = serializeRuntimeProgressionBattle(state, context);
    expect(actionError(state, rescue)).toBeUndefined(); performAction(state, rescue, context);
    expect(serializeRuntimeProgressionBattle(state, context)).not.toBe(raw);
    const prior = parseRuntimeProgressionBattle(raw, context);
    expect(serializeRuntimeProgressionBattle(prior, context)).toBe(raw);
    expect(prior.units.cavalier.rescuedUnitId).toBeUndefined(); expect(prior.units.lord.carriedBy).toBeUndefined();
    expect(prior.progression!.operationSequence).toBe(0); expect(state.progression!.operationSequence).toBe(1);
  });
});
