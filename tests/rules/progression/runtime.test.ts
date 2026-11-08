import { describe, expect, test } from 'vitest';
import { createReferenceScenario } from '../../../src/content/referenceScenario';
import { createPlayableScenario } from '../../../src/content/playableScenario';
import { performAction, performActionDetailed } from '../../../src/rules/actions';
import { runAiUnit } from '../../../src/rules/phases';
import { normalizeEquipment, canUseItem } from '../../../src/rules/stats';
import { progressionStats, weaponExperienceCategories } from '../../../src/rules/progression/profile';
import { createRuntimeProgressionBattle, parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle,
  type RegisteredProgressionCatalog } from '../../../src/rules/progression/runtime';
import type { ProgressionProfileV1, UnitProgressV1 } from '../../../src/rules/progression/types';
import { BattleController } from '../../../src/battleController';

/** Neutral synthetic catalogs: metadata and resolver-marker mapping are explicit
 * test policy, not asserted as a source-verified adapter for any named cast. */
function fixture(second = false) {
  const template = second ? createPlayableScenario() : createReferenceScenario();
  template.units.lord.position = {x: 0, y: 4};
  template.units.bandit.position = {x: 1, y: 4};
  template.map.tiles[4][0].terrainId = 'plains'; template.map.tiles[4][1].terrainId = 'plains';
  for (const unit of Object.values(template.units)) normalizeEquipment(template, unit.id);
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: second ? 'neutral-b' : 'neutral-a', version: 1,
    contentId: second ? 'second-synthetic-map' : 'first-synthetic-map', contentVersion: 1,
    policies: Object.fromEntries(['experience', 'weaponExperience', 'growth', 'promotion', 'random'].map(k => [k, {id: `explicit-${k}`, version: 1}])) as ProgressionProfileV1['policies'],
    classes: {}, growthProfileIds: ['growth'], promotionPaths: [], units: {}
  };
  const units: Record<string, UnitProgressV1> = {};
  for (const unit of Object.values(template.units)) {
    profile.classes[unit.classId] = {maxLevel: 20, maxExperience: 255,
      statCaps: Object.fromEntries(progressionStats.map(k => [k, k === 'maxHp' ? 60 : k === 'lck' ? 30 : 40])) as ProgressionProfileV1['classes'][string]['statCaps'],
      weaponExperienceCaps: Object.fromEntries(weaponExperienceCategories.map(k => [k, 251]))};
    profile.units[unit.id] = {initialClassId: unit.classId, growthProfileId: 'growth'};
    units[unit.id] = {level: 1, experience: 99, weaponExperience: Object.fromEntries(weaponExperienceCategories.map(k => [k, 1])), growthProfileId: 'growth', classHistory: [unit.classId]};
  }
  const catalog: RegisteredProgressionCatalog = {profile, template,
    categories: ['sword', 'lance', 'axe', 'bow', 'staff', 'anima', 'light', 'dark'],
    randomPolicy: 'prototype-mulberry32-u16-v1', levelPolicy: 'fe7-ordinary-v1',
    growth: {growth: {rates: second ? [100, 0, 0, 0, 0, 0, 0] : [100, 100, 0, 0, 0, 0, 0], caps: [60, 40, 40, 40, 40, 40, 30], powerStat: 'str', growthBoost: false}},
    deriveAwards(facts, progress) {
      if (facts.action.type !== 'attack') return [];
      return [facts.action.attackerId, facts.action.defenderId].map((id, i) => {
        const targetId = i === 0 ? facts.action.type === 'attack' ? facts.action.defenderId : '' : facts.actorId;
        const actor = facts.units[id], target = facts.units[targetId];
        const meta = {promoted: false, classPower: 3, linkedClassPower: null};
        return {unitId: id, experience: {mode: 'fe7-us-eliwood-normal' as const,
          actor: {...meta, level: progress[id].level, experience: progress[id].experience, player: actor.after.faction === 'player', alive: actor.after.stats.hp > 0, assassin: false},
          target: {...meta, level: progress[targetId].level, player: target.after.faction === 'player', alive: target.after.stats.hp > 0, thief: false, boss: false, finalBoss: false},
          positiveDamageRecorded: facts.effects.some(e => e.kind === 'combat-strike' && e.strike.actorId === id && e.strike.hit && e.strike.damage > 0), silencerRecorded: false},
          weaponExperience: {category: 'sword' as const, classBase: [1, 0, 0, 0, 0, 0, 0, 0], experiencePerCount: 2, countedAttempts: 1, promoted: false, eligible: id === 'lord'}};
      });
    }
  };
  const context = {catalogs: [catalog]};
  return {catalog, context, state: createRuntimeProgressionBattle(catalog, units)};
}
const attack = {type: 'attack', attackerId: 'lord', defenderId: 'bandit', randomNumbers: [0, 99, 99]} as const;
const command = () => ({...attack, randomNumbers: [...attack.randomNumbers]});
describe('atomic registered progression inside original actions', () => {
  test.each([false, true])('two explicit catalogs resolve combat once, award and grow (%s)', second => {
    const {state, context} = fixture(second), before = structuredClone(state);
    const fixed = structuredClone(state); delete fixed.progression;
    const base = performActionDetailed(fixed, command());
    const result = performActionDetailed(state, command(), context);
    expect(result.result).toEqual(base.result);
    expect(result.facts.effects).toEqual(base.facts.effects);
    expect(state.units.lord.stats.hp).toBe(fixed.units.lord.stats.hp);
    expect(state.units.lord.stats.maxHp).toBe(before.units.lord.stats.maxHp + 1);
    expect(state.units.lord.stats.str).toBe(before.units.lord.stats.str + (second ? 0 : 1));
    expect(state.progression!.units.lord.level).toBe(2);
    expect(state.progression!.units.lord.weaponExperience.sword).toBe(3);
    expect(result.progressionEvents[0].growth!.drawCount).toBe(7);
    expect(state.progression!.operationSequence).toBe(1);
    result.progressionEvents[0].after.level = 19;
    expect(state.progression!.units.lord.level).toBe(2);
    const text = serializeRuntimeProgressionBattle(state, context);
    expect(parseRuntimeProgressionBattle(text, context)).toEqual(state);
  });
  test('late invalid growth rejects battle, inventory, progression and RNG together', () => {
    const {state, context, catalog} = fixture(); catalog.growth.growth.rates = [100, -1, 0, 0, 0, 0, 0];
    const before = JSON.stringify(state);
    expect(() => performAction(state, command(), context)).toThrow();
    expect(JSON.stringify(state)).toBe(before);
  });
  test('missing catalog, duplicate awards and wrong profile fail closed', () => {
    const f = fixture(), before = JSON.stringify(f.state);
    expect(() => performAction(f.state, command())).toThrow('trusted');
    expect(() => performAction(f.state, command(), fixture(true).context)).toThrow('trusted');
    const original = f.catalog.deriveAwards;
    f.catalog.deriveAwards = (facts, units) => { const a = original(facts, units); return [a[0], a[0]]; };
    expect(() => performAction(f.state, command(), f.context)).toThrow('Duplicate');
    expect(JSON.stringify(f.state)).toBe(before);
  });
  test('move, equip, Cancel and save projections do not advance sequence/RNG or awards', () => {
    const {state, context, catalog} = fixture(), before = structuredClone(state);
    catalog.deriveAwards = () => { throw Error('No preview should request an award'); };
    performAction(state, {type: 'move', unitId: 'lord', to: {x: 0, y: 3}}, context);
    const live = JSON.stringify(state), saved = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state, context), context);
    expect(JSON.stringify(state)).toBe(live);
    expect(saved.units.lord.position).toEqual(before.units.lord.position);
    performAction(state, {type: 'equip', unitId: 'lord', itemInstanceId: state.units.lord.inventory[0]}, context);
    performAction(state, {type: 'cancel', unitId: 'lord'}, context);
    expect(state.progression).toEqual(before.progression); expect(state.rngState).toBe(before.rngState);
  });
  test('numeric WEXP determines rank with no cached letters', () => {
    const {state} = fixture(); const item = state.units.lord.inventory[0];
    expect(canUseItem(state, 'lord', item)).toBe(true);
    state.progression!.units.lord.weaponExperience.sword = 0;
    expect(canUseItem(state, 'lord', item)).toBe(false);
  });
  test('AI uses same atomic hook and counts only committed actions', () => {
    const {state, context} = fixture(); state.phase = 'enemy';
    const results = runAiUnit(state, 'bandit', context);
    expect(results.length).toBeGreaterThan(0);
    expect(state.progression!.operationSequence).toBe(1);
  });
  test('controller movement retains opt-in context', () => {
    const {state, context} = fixture(); const controller = new BattleController(() => structuredClone(state), context);
    controller.clickTile(state.units.lord.position);
    controller.clickTile({x: 0, y: 3});
    expect(controller.state.units.lord.position).toEqual({x: 0, y: 3});
    expect(controller.state.progression!.operationSequence).toBe(0);
  });
  test('forecast queries are pure; controller confirmation exposes committed events once', () => {
    const {state, context} = fixture(); const controller = new BattleController(() => structuredClone(state), context);
    controller.clickTile(state.units.lord.position); controller.clickTile(state.units.lord.position);
    controller.chooseWeapon(state.units.lord.inventory[0]); controller.clickTile(state.units.bandit.position);
    const before = JSON.stringify(controller.state);
    for (let i = 0; i < 5; i++) { controller.forecast(); controller.targets(); controller.previewState(); }
    expect(JSON.stringify(controller.state)).toBe(before);
    const result = controller.confirmCombat();
    expect(result.progressionEvents?.[0].operationSequence).toBe(1);
    expect(controller.state.progression!.operationSequence).toBe(1);
    const committed = JSON.stringify(controller.state);
    expect(() => controller.confirmCombat()).toThrow();
    expect(JSON.stringify(controller.state)).toBe(committed);
  });
  test('entering level20 grows once, disables EXP and trims displayed award', () => {
    const {state, context} = fixture(); state.progression!.units.lord.level = 19;
    const result = performActionDetailed(state, command(), context);
    expect(state.progression!.units.lord).toMatchObject({level: 20, experience: 255});
    expect(result.progressionEvents[0].experienceAward).toBe(1);
    expect(result.progressionEvents[0].growth!.drawCount).toBe(7);
    expect(parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state, context), context)).toEqual(state);
  });
  test('sequence overflow and invalid EXP snapshots reject without mutation', () => {
    const {state, context} = fixture(); state.progression!.operationSequence = Number.MAX_SAFE_INTEGER;
    const before = JSON.stringify(state);
    expect(() => performAction(state, {type: 'wait', unitId: 'lord'}, context)).toThrow('exhausted');
    expect(JSON.stringify(state)).toBe(before);
    state.progression!.units.lord.experience = 100;
    expect(() => serializeRuntimeProgressionBattle(state, context)).toThrow();
  });

  test('committed rescue and Canto snapshot preserve one sequence without awards', () => {
    const {state, context, catalog} = fixture(true);
    state.units.cavalier.position = {x: 0, y: 5};
    catalog.deriveAwards = () => { throw Error('Support must not request combat rewards'); };
    performAction(state, {type: 'rescue', unitId: 'cavalier', targetId: 'lord'}, context);
    expect(state.progression!.operationSequence).toBe(1);
    performAction(state, {type: 'move', unitId: 'cavalier', to: {x: 0, y: 6}}, context);
    const before = JSON.stringify(state);
    const restored = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(state, context), context);
    expect(JSON.stringify(state)).toBe(before);
    expect(restored.units.cavalier.position).toEqual({x: 0, y: 5});
    expect(restored.units.cavalier.rescuedUnitId).toBe('lord');
    expect(restored.units.lord.carriedBy).toBe('cavalier');
    expect(restored.progression!.operationSequence).toBe(1);
    expect(restored.rngState).toBe(state.rngState);
  });
  test('enemy-initiated combat awards the player defender through the same transaction', () => {
    const {state, context} = fixture(); state.phase = 'enemy';
    const result = performActionDetailed(state, {...command(), attackerId: 'bandit', defenderId: 'lord'}, context);
    expect(result.progressionEvents.map(e => e.unitId)).toEqual(['bandit', 'lord']);
    expect(result.progressionEvents[0].growth).toBeUndefined();
    expect(result.progressionEvents[1].growth!.drawCount).toBe(7);
    expect(state.progression!.units.lord.level).toBe(2);
    expect(state.progression!.operationSequence).toBe(1);
  });
  test('adapter participant mismatches roll back the resolved draft', () => {
    const {state, context, catalog} = fixture(), original = catalog.deriveAwards;
    catalog.deriveAwards = (facts, units) => { const awards = original(facts, units); awards[0].experience!.actor.player = false; return awards; };
    const before = JSON.stringify(state);
    expect(() => performAction(state, command(), context)).toThrow('resolved participants');
    expect(JSON.stringify(state)).toBe(before);
  });

  test('returned facts describe final committed growth/RNG while adapter receives resolver facts', () => {
    const {state, context, catalog} = fixture(), original = catalog.deriveAwards;
    const before = structuredClone(state);
    const fixed = structuredClone(state); delete fixed.progression;
    const resolved = performActionDetailed(fixed, command());
    let adapterAfter: number | undefined;
    catalog.deriveAwards = (facts, units) => {
      adapterAfter = facts.rngAfter;
      expect(facts.units.lord.after.stats).toEqual(fixed.units.lord.stats);
      return original(facts, units);
    };
    const result = performActionDetailed(state, command(), context);
    expect(adapterAfter).toBe(fixed.rngState);
    expect(result.facts.rngBefore).toBe(before.rngState);
    expect(result.facts.rngAfter).toBe(state.rngState);
    expect(result.facts.rngAfter).not.toBe(adapterAfter);
    expect(result.facts.units.lord.before).toEqual(before.units.lord);
    for (const [id, unit] of Object.entries(result.facts.units)) expect(unit.after).toEqual(state.units[id]);
    expect(result.facts.effects).toEqual(resolved.facts.effects);
    result.facts.units.lord.after.stats.maxHp = 1;
    result.progressionEvents[0].growth!.after[0] = 1;
    expect(state.units.lord.stats.maxHp).toBe(before.units.lord.stats.maxHp + 1);
  });
  test('post-growth profile-cap failure commits no state or RNG', () => {
    const {state, context, catalog} = fixture();
    catalog.profile.classes[state.units.lord.classId].statCaps.maxHp = state.units.lord.stats.maxHp;
    const before = JSON.stringify(state);
    expect(() => performActionDetailed(state, command(), context)).toThrow('caps');
    expect(JSON.stringify(state)).toBe(before);
  });

});
