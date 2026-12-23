import {describe, expect, it, vi} from 'vitest';
import {actionError, performAction, performActionDetailed, previewPromotion, promotionOptions} from '../../src/rules/actions';
import {parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle, validateRuntimeProgression} from '../../src/rules/progression/runtime';
import {createFe7OrdinaryRewardAdapter} from '../../src/rules/progression/rewardAdapter';
import {promotionRuntimeFixture} from '../helpers/promotionRuntimeFixture';
import {createCompanyTrialsCatalog, createCompanyTrialsState} from '../../src/content/companyTrials';
import {createOriginalScenario} from '../../src/got-pov/originalCampaign';

const json = (v: unknown) => JSON.stringify(v);
const failure = (mutate: (f: ReturnType<typeof promotionRuntimeFixture>) => void) => {
  const f = promotionRuntimeFixture(); mutate(f); const before = json(f.state);
  expect(actionError(f.state, f.request, f.context)).toBeTypeOf('string');
  expect(() => previewPromotion(f.state, f.request, f.context)).toThrow();
  expect(() => performAction(f.state, f.request, f.context)).toThrow();
  const options = promotionOptions(f.state, 'candidate', f.context);
  if (f.request.expectedClassId === 'trial-rider' && f.request.expectedOperationSequence === 0) expect(options).toEqual([]);
  else expect(options).toHaveLength(1); // Fresh options can replace a stale caller guard.
  expect(json(f.state)).toBe(before);
};

describe('canonical ordinary promotion transaction', () => {
  it.each([false, true])('previews and commits the full/wounded vector exactly once (%s)', full => {
    const f = promotionRuntimeFixture(full), before = json(f.state), rng = f.state.rngState;
    const callback = vi.spyOn(f.catalog, 'deriveAwards');
    expect(actionError(f.state, f.request, f.context)).toBeUndefined();
    const preview = previewPromotion(f.state, f.request, f.context);
    expect(promotionOptions(f.state, 'candidate', f.context)).toEqual([preview]);
    expect(json(f.state)).toBe(before); expect(preview.operationSequence).toBe(0);
    const {result, facts, progressionEvents} = performActionDetailed(f.state, f.request, f.context);
    expect(f.state.units.candidate).toEqual(preview.after.actor);
    expect(f.state.progression!.units.candidate).toEqual(preview.after.progress);
    expect(f.state.itemInstances.seal.uses).toBe(0); expect(f.state.units.candidate.inventory).toEqual(['sword', 'axe']);
    expect(f.state.units.candidate.stats.hp).toBe(full ? 23 : 18); expect(f.state.units.candidate.stats.maxHp).toBe(25);
    expect(f.state.itemInstances.sword.uses).toBe(46); expect(f.state.itemInstances.axe.uses).toBe(20);
    expect(f.state.progression!.operationSequence).toBe(1); expect(f.state.activation).toBeUndefined();
    expect(f.state.rngState).toBe(rng); expect(progressionEvents).toEqual([]); expect(callback).not.toHaveBeenCalled();
    expect(result.promotionEvents).toHaveLength(1); expect(result.promotionEvents![0].operationSequence).toBe(1);
    expect(facts).toMatchObject({randomSource: 'none', rngBefore: rng, rngAfter: rng, stage: 'action', activationAfter: undefined});
    expect(facts.units.candidate.after).toEqual(f.state.units.candidate); expect(f.state.log).toHaveLength(2);
    // Returned preview/facts/receipts cannot modify or replay the committed state.
    preview.after.actor.stats.hp = 1; result.promotionEvents![0].after.actor.stats.hp = 2; facts.units.candidate.after.stats.hp = 3;
    expect(f.state.units.candidate.stats.hp).toBe(full ? 23 : 18);
    const committed = json(f.state); expect(() => performAction(f.state, f.request, f.context)).toThrow(); expect(json(f.state)).toBe(committed);
    const saved = serializeRuntimeProgressionBattle(f.state, f.context), loaded = parseRuntimeProgressionBattle(saved, f.context);
    expect(json(loaded)).toBe(json(JSON.parse(saved).battle));
    expect(() => performAction(loaded, f.request, f.context)).toThrow(); expect(loaded.rngState).toBe(rng);
    loaded.turn++; loaded.units.candidate.hasActed = false;
    expect(() => performAction(loaded, {...f.request, expectedOperationSequence: 1, expectedClassId: 'trial-veteran'}, f.context)).toThrow();
  });
  it('accepts same-tile activation, but ends with no Canto despite affordable movement', () => {
    const f = promotionRuntimeFixture(); performAction(f.state, {type: 'move', unitId: 'candidate', to: {y: 1, x: 1}}, f.context);
    expect(f.state.activation?.committed).toBe(false); expect(f.state.progression!.operationSequence).toBe(0);
    expect(previewPromotion(f.state, f.request, f.context).after.actor.hasActed).toBe(true);
    performAction(f.state, f.request, f.context); expect(f.state.activation).toBeUndefined();
    expect(f.state.units.candidate.hasActed).toBe(true);
  });
  it('does not reinterpret a promotion item as heal or execute without trusted opt-in', () => {
    const f = promotionRuntimeFixture(), before = json(f.state);
    expect(() => performAction(f.state, {type: 'useItem', unitId: 'candidate', itemInstanceId: 'seal'}, f.context)).toThrow();
    expect(json(f.state)).toBe(before); delete f.state.progression;
    expect(() => performAction(f.state, f.request, f.context)).toThrow();
    expect(() => previewPromotion(f.state, f.request, f.context)).toThrow();
  });
  const failures: [string, (f: ReturnType<typeof promotionRuntimeFixture>) => void][] = [
    ['missing context', f => {f.context.catalogs = [];}],
    ['ambiguous context', f => {f.context.catalogs.push(f.catalog);}],
    ['stale preview sequence', f => {f.request.expectedOperationSequence++;}],
    ['changed class guard', f => {f.request.expectedClassId = 'trial-veteran';}],
    ['missing policy', f => {delete f.catalog.promotion;}],
    ['missing rewards', f => {delete f.catalog.promotionRewards;}],
    ['stale promoted flag', f => {f.catalog.promotionRewards!.classes['trial-veteran'].promoted = false;}],
    ['stale class power', f => {f.catalog.promotionRewards!.classes['trial-veteran'].classPower = 4;}],
    ['stale linked power', f => {f.catalog.promotionRewards!.classes['trial-veteran'].linkedClassPower = 4;}],
    ['stale base ranks', f => {f.catalog.promotionRewards!.classes['trial-veteran'].classBase[0] = 1;}],
    ['missing opponent metadata', f => {delete f.catalog.promotionRewards!.units.opponent;}],
    ['missing weapon metadata', f => {delete f.catalog.promotionRewards!.items['practice-sword'];}],
    ['stale reward category order', f => {f.catalog.promotionRewards!.categories.reverse();}],
    ['stale target growth', f => {f.catalog.promotion!.growthByClass['trial-veteran']['trial-growth'].caps = [60,20,20,20,20,20,30];}],
    ['owned by two units', f => {f.state.units.ally.inventory.push('seal');}],
    ['lost retained item owner', f => {f.state.units.candidate.inventory = ['seal', 'sword'];}],
    ['overlapping map units', f => {f.state.units.ally.position = {...f.state.units.candidate.position};}],
    ['unregistered mutable item definition', f => {f.state.itemDefinitions['trial-seal'].name = 'Changed';}],
    ['unregistered mutable class definition', f => {f.state.classes['trial-veteran'].movementType = 'foot';}],
    ['unsupported committed activation', f => {f.state.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: true};}],
    ['carrying another unit', f => {f.state.units.candidate.rescuedUnitId = 'ally'; f.state.units.ally.carriedBy = 'candidate';}],
    ['invalid unrelated carrying capacity', f => {f.state.units.opponent.faction = 'player'; f.catalog.template.units.opponent.faction = 'player'; f.state.units.ally.rescuedUnitId = 'opponent'; f.state.units.opponent.carriedBy = 'ally'; f.state.units.ally.stats.con = 20;}],
    ['unsupported terrain after target-class change', f => {f.catalog.template.classes['trial-veteran'].movementType = 'armor'; f.state.classes['trial-veteran'].movementType = 'armor';}],
    ['invalid resulting CON cap', f => {f.state.units.candidate.stats.con = 20;}],
    ['full history log would overflow only after commit', f => {f.state.log = Array(5000).fill('prior');}],
  ];
  for (const [name, mutate] of failures) it(`rejects ${name} atomically in preview/dry-run/commit`, () => failure(mutate));
  it('previews current state again, never executes mutated/cached display data', () => {
    const f = promotionRuntimeFixture(), preview = previewPromotion(f.state, f.request, f.context);
    preview.after.actor.classId = 'forged'; preview.after.progress.weaponExperience.sword = 251;
    f.state.units.candidate.stats.hp = 17; performAction(f.state, preview.request, f.context);
    expect(f.state.units.candidate.stats.hp).toBe(17); expect(f.state.units.candidate.classId).toBe('trial-veteran');
    expect(f.state.progression!.units.candidate.weaponExperience.sword).toBe(61);
  });
  it('uses target promoted rewards and target class growth caps on later combat, with no legacy callback fallback', () => {
    const f = promotionRuntimeFixture(); performAction(f.state, f.request, f.context);
    f.state.turn = 2; f.state.units.candidate.hasActed = false;
    f.state.units.candidate.stats.str = 20; f.state.progression!.units.candidate.experience = 99;
    f.state.units.opponent.position = {x: 1, y: 2}; f.state.units.opponent.stats.maxHp = f.state.units.opponent.stats.hp = 60;
    f.catalog.promotion!.growthByClass['trial-veteran']['trial-growth'].rates = [100,100,100,100,100,100,100];
    f.catalog.growth['trial-growth'].rates = [0,0,0,0,0,0,0]; // Must not override the promoted class map.
    validateRuntimeProgression(f.state, f.context);
    const before = structuredClone(f.state.progression!.units), hp = f.state.units.candidate.stats.hp;
    const {facts, progressionEvents} = performActionDetailed(f.state, {type: 'attack', attackerId: 'candidate', defenderId: 'opponent', randomNumbers: [0]}, f.context);
    const awards = createFe7OrdinaryRewardAdapter(f.catalog.promotionRewards!, f.catalog.template)(facts, before);
    expect(awards.find(a => a.unitId === 'candidate')!.experience!.actor).toMatchObject({promoted: true, classPower: 3, linkedClassPower: 3, level: 1});
    expect(f.state.progression!.units.candidate.level).toBe(2); expect(f.state.units.candidate.stats.str).toBe(21);
    expect(progressionEvents.find(e => e.unitId === 'candidate')!.growth?.gains[1]).toBe(1);
    expect(f.state.units.candidate.stats.hp).toBeLessThanOrEqual(hp); // Growth did not heal.
    expect(f.state.progression!.operationSequence).toBe(2);
  });
  it('retains the legacy custom award callback receiver when promotion is absent', () => {
    const f = promotionRuntimeFixture(); delete f.catalog.promotion; delete f.catalog.promotionRewards;
    let called = 0;
    f.catalog.deriveAwards = function () { expect(this).toBe(f.catalog); called++; return []; };
    f.state.units.opponent.position = {x: 1, y: 2};
    performAction(f.state, {type: 'attack', attackerId: 'candidate', defenderId: 'opponent', randomNumbers: [0]}, f.context);
    expect(called).toBe(1);
  });
  it('leaves existing fixed/Company Trials factories, bytes and reward callback behavior unchanged', () => {
    const original = json(createOriginalScenario(0)), legacy = createCompanyTrialsCatalog(), initial = json(createCompanyTrialsState(0, legacy));
    const f = promotionRuntimeFixture(); performAction(f.state, f.request, f.context);
    expect(json(createOriginalScenario(0))).toBe(original); expect(json(createCompanyTrialsState(0))).toBe(initial);
    expect(promotionOptions(createCompanyTrialsState(0), 'rowan', {catalogs: [legacy]})).toEqual([]);
    expect(legacy.promotion).toBeUndefined(); expect(legacy.promotionRewards).toBeUndefined();
  });
});
