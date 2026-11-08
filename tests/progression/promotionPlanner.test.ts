import {describe, expect, it} from 'vitest';
import {planOrdinaryPromotion, type PromotionPlanningInput} from '../../src/rules/progression/promotionPlanner';
import {validatePromotionPlanningCatalog, type PromotionPlanningCatalog} from '../../src/rules/progression/promotionPolicy';
import {promotionMaterialFixture} from '../helpers/promotionMaterialFixture';
import observed from '../../docs/reference/fe7-promotion-accepted-observations.json';

function frozen<T>(value: T): T {
  if (value && typeof value === 'object') { Object.values(value).forEach(frozen); Object.freeze(value); }
  return value;
}
const run = (f = promotionMaterialFixture()) => planOrdinaryPromotion(f.input, f.catalog);
const unchangedRejection = (mutate: (input: PromotionPlanningInput, catalog: PromotionPlanningCatalog) => void) => {
  const f = promotionMaterialFixture(); mutate(f.input, f.catalog); const before = JSON.stringify(f);
  expect(() => run(f)).toThrow(); expect(JSON.stringify(f)).toBe(before);
};

describe('isolated promotion material planner, not a live canonical action', () => {
  it.each([false, true])('matches the actual core/HP/rank/item vector, with authored CON/MOV (%s)', full => {
    const f = promotionMaterialFixture(full), before = JSON.stringify(f), result = run(f);
    const actual = observed.cases[full ? 1 : 0].confirm.after.units.find(u => u.unitId === 3)!;
    expect(result.after.actor.stats).toEqual({maxHp: actual.stats.maxHp, hp: actual.stats.hp, str: actual.stats.power, mag: 0, skl: actual.stats.skill, spd: actual.stats.speed, def: actual.stats.defense, res: actual.stats.resistance, lck: actual.stats.luck, con: 11, mov: 8});
    expect(Object.values(result.after.progress.weaponExperience)).toEqual(actual.weaponExperience);
    expect(result.after.progress).toMatchObject({level: 1, experience: 0, classHistory: ['trial-rider', 'trial-veteran'], growthProfileId: 'trial-growth'});
    expect(result.after.actor).toMatchObject({classId: 'trial-veteran', inventory: ['sword', 'axe'], equippedItemId: 'sword', hasActed: true});
    expect(result.after.item).toEqual({id: 'seal', definitionId: 'trial-seal', uses: 0});
    expect(result.operationSequence).toBe(0); expect(result.finalization).toBe('ordinary-end-turn');
    expect(JSON.stringify(f)).toBe(before);
  });
  it('accepts deeply frozen inputs, returns detached data, and never calls a reward/RNG hook', () => {
    const f = frozen(promotionMaterialFixture()), before = JSON.stringify(f), result = run(f);
    result.after.actor.stats.hp = 1; result.after.progress.classHistory.push('caller-edit'); result.before.actor.inventory.length = 0;
    expect(JSON.stringify(f)).toBe(before); expect(run(f).after.actor.stats.hp).toBe(18);
  });
  it('accepts optional valid static rank metadata without using it over numeric WEXP', () => {
    const f = promotionMaterialFixture();
    f.catalog.classes['trial-rider'].weaponRanks = {sword: 'E', staff: 'S'};
    expect(run(f).after.progress.weaponExperience.sword).toBe(61);
    expect(run(f).after.progress.weaponExperience.staff).toBe(0);
  });
  it.each(['E','D','C','B','A','S'])('accepts rank %s for every known optional static category', rank => {
    const f = promotionMaterialFixture();
    f.catalog.classes['trial-rider'].weaponRanks = Object.fromEntries(['sword','lance','axe','bow','staff','anima','light','dark'].map(key => [key, rank]));
    expect(() => run(f)).not.toThrow();
    f.catalog.classes['trial-rider'].weaponRanks = {}; expect(() => run(f)).not.toThrow();
  });
  it.each([null, 1, 'S', new Date(0), new Map(), new Set()])('rejects non-record static rank metadata (%s)', value => {
    const f = promotionMaterialFixture(); f.catalog.classes['trial-rider'].weaponRanks = value as never;
    expect(() => run(f)).toThrow();
  });
  it.each([null, 1, true, {}, new String('S'), [], {toString: () => 'S'}])('rejects non-string static rank values (%s)', rank => {
    const f = promotionMaterialFixture(); f.catalog.classes['trial-rider'].weaponRanks = {sword: rank} as never;
    expect(() => run(f)).toThrow();
  });
  it('treats a strict position as coordinates, independent of JSON key order', () => {
    const f = promotionMaterialFixture();
    f.input.activation = {unitId: 'candidate', origin: {y: 1, x: 1}, movementSpent: 0, committed: false};
    const before = JSON.stringify(f);
    expect(run(f).after.actor.classId).toBe('trial-veteran'); expect(JSON.stringify(f)).toBe(before);
    Object.assign(f.input.activation.origin, {untrusted: true});
    expect(() => run(f)).toThrow();
  });
  it('permits a same-tile uncommitted activation without mutating it', () => {
    const f = promotionMaterialFixture(); f.input.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: false};
    const before = JSON.stringify(f.input); expect(run(f).after.actor.hasActed).toBe(true); expect(JSON.stringify(f.input)).toBe(before);
  });
  it('preserves explicit personal CON/MOV residuals rather than replacing totals', () => {
    const f = promotionMaterialFixture(); f.input.actor.stats.con = 10; f.input.actor.stats.mov = 8;
    expect(run(f).after.actor.stats).toMatchObject({con: 12, mov: 9});
  });
  it('normalizes only equipment, preserving retained item order and uses', () => {
    const f = promotionMaterialFixture(); f.input.actor.inventory = ['seal', 'axe', 'sword'];
    const result = run(f); expect(result.after.actor.inventory).toEqual(['axe', 'sword']); expect(result.after.actor.equippedItemId).toBe('axe');
    expect(f.input.itemInstances.axe.uses).toBe(20); expect(f.input.itemInstances.sword.uses).toBe(46);
  });
  it('validates target growth and reward metadata independently of the current class', () => {
    const f = promotionMaterialFixture(); validatePromotionPlanningCatalog(f.catalog);
    expect(f.catalog.promotion.growthByClass['trial-rider']['trial-growth'].caps).not.toEqual(f.catalog.promotion.growthByClass['trial-veteran']['trial-growth'].caps);
    expect(f.catalog.promotion.classes['trial-veteran'].reward.linkedClassPower).toBe(3);
  });
  for (const level of [0, 1, 9, 21, 127, 128, 255, NaN, 10.5]) it(`rejects unsupported/ineligible canonical level ${level} without mutation`, () => unchangedRejection(input => {input.progress.level = level;}));
  it.each([10, 20])('accepts the ordinary registered threshold range at level%d', level => {
    const f = promotionMaterialFixture(); f.input.progress.level = level; if (level === 20) f.input.progress.experience = 255;
    expect(run(f).after.progress.level).toBe(1); expect(run(f).after.progress.experience).toBe(0);
  });
  const stateFailures: [string, (input: PromotionPlanningInput) => void][] = [
    ['level20 without disabled EXP', i => {i.progress.level = 20;}],
    ['stale sequence', i => {i.request.expectedOperationSequence = 1;}], ['exhausted sequence', i => {i.operationSequence = i.request.expectedOperationSequence = Number.MAX_SAFE_INTEGER;}],
    ['stale class', i => {i.request.expectedClassId = 'trial-veteran';}], ['wrong actor', i => {i.request.unitId = 'other';}], ['unknown rule', i => {i.request.ruleId = 'not-a-rule';}],
    ['enemy phase', i => {i.phase = 'enemy';}], ['finished battle', i => {i.battleFinished = true;}], ['fog', i => {i.fogOfWar = true;}], ['rain', i => {i.weather = 'rain';}],
    ['already acted', i => {i.actor.hasActed = true;}], ['hidden', i => {i.actor.hidden = true;}], ['dead', i => {i.actor.stats.hp = 0;}], ['carrying', i => {i.actor.rescuedUnitId = 'ally';}],
    ['carried', i => {i.actor.carriedBy = 'ally';}], ['poison', i => {i.actor.statuses.push({type: 'poison', turns: 2});}], ['Supply', i => {i.actor.supply = true;}],
    ['moved activation', i => {i.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 1, committed: false};}],
    ['different origin', i => {i.activation = {unitId: 'candidate', origin: {x: 0,y: 1}, movementSpent: 0, committed: false};}],
    ['committed Trade', i => {i.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: true};}],
    ['Take/Give history', i => {i.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: false, transferUsed: true};}],
    ['false post-Take history', i => {i.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: false, postTakeTrade: false};}],
    ['Canto', i => {i.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: true, canto: {origin: {x: 1,y: 1}, movementSpent: 0}};}],
    ['wrong slot', i => {i.actor.inventory = ['sword','seal','axe'];}], ['missing item', i => {delete i.itemInstances.seal;}], ['depleted item', i => {i.itemInstances.seal.uses = 0;}],
    ['extra use', i => {i.itemInstances.seal.uses = 2;}], ['wrong item definition', i => {i.itemInstances.seal.definitionId = 'practice-sword';}],
    ['duplicate inventory', i => {i.actor.inventory.push('seal');}], ['wrong growth profile', i => {i.progress.growthProfileId = 'unknown';}],
    ['repeated class history', i => {i.progress.classHistory.push('trial-rider');}], ['missing rank category', i => {delete i.progress.weaponExperience.staff;}],
    ['unsupported inactive POW axis', i => {i.actor.stats.mag = 1;}], ['invalid equipment', i => {i.actor.equippedItemId = 'axe';}],
  ];
  for (const [name, mutate] of stateFailures) it(`atomically rejects ${name}`, () => unchangedRejection(mutate));
  it('does not reinterpret an already applied result as another promotion', () => {
    const f = promotionMaterialFixture(), p = run(f);
    f.input.actor = p.after.actor; f.input.progress = p.after.progress; f.input.itemInstances.seal = p.after.item; f.input.operationSequence = 1;
    const before = JSON.stringify(f); expect(() => run(f)).toThrow(); expect(JSON.stringify(f)).toBe(before);
  });
  const metadataFailures: [string, (c: PromotionPlanningCatalog) => void][] = [
    ['coercible item rank', c => {Object.assign(c.itemDefinitions['practice-sword'], {rank: {toString: () => 'D'}});}],
    ['boxed item rank', c => {Object.assign(c.itemDefinitions['practice-sword'], {rank: new String('D')});}],
    ['coercible weapon category', c => {Object.assign(c.itemDefinitions['practice-sword'], {weaponType: {toString: () => 'sword'}});}],
    ['coercible damage kind', c => {Object.assign(c.itemDefinitions['practice-sword'], {damageKind: {toString: () => 'physical'}});}],
    ['boxed gender', c => {const gender = new String('male'); Object.assign(c.classes['trial-rider'], {gender}); Object.assign(c.classes['trial-veteran'], {gender});}],
    ['coercible staff rank', c => {Object.assign(c.itemDefinitions, {staff: {id: 'staff', name: 'Staff', itemType: 'staff', effect: 'heal', rank: {toString: () => 'E'}, range: [1], maxUses: 10, power: 5}});}],
    ['invalid class weapon rank', c => {c.classes['trial-rider'].weaponRanks = {sword: 'Z'} as never;}],
    ['unknown class weapon category', c => {c.classes['trial-rider'].weaponRanks = {unknown: 'S'} as never;}],
    ['non-object class weapon ranks', c => {c.classes['trial-rider'].weaponRanks = [] as never;}],
    ['missing target growth', c => {delete c.promotion.growthByClass['trial-veteran'];}],
    ['stale target caps', c => {c.promotion.growthByClass['trial-veteran']['trial-growth'].caps = [60,20,20,20,20,20,30];}],
    ['missing linked reward power', c => {c.promotion.classes['trial-veteran'].reward.linkedClassPower = null;}],
    ['category order', c => {c.promotion.categories.reverse();}], ['wrong evidence', c => {Object.assign(c.promotion, {evidence: 'unverified'});}],
    ['wrong scenario', c => {Object.assign(c.promotion, {scenario: 3});}], ['unproved membership', c => {Object.assign(c.promotion.rules['ordinary-trial'].source, {classListed: false});}],
    ['unsupported item89', c => {Object.assign(c.promotion.rules['ordinary-trial'].source, {itemId: 0x89});}],
    ['duplicate rule', c => {c.promotion.rules.other = structuredClone(c.promotion.rules['ordinary-trial']);}],
    ['unknown fixed target', c => {c.promotion.classes['trial-rider'].linkedClassId = 'missing';}],
    ['duplicate numeric class', c => {c.promotion.classes['trial-veteran'].sourceClassId = 40;}],
    ['missing class', c => {delete c.classes['trial-veteran'];}], ['unsupported ability', c => {c.classes['trial-veteran'].classCritBonus = 15;}],
    ['unmounted class', c => {c.classes['trial-rider'].mounted = false;}], ['rank cap mismatch', c => {c.profile.classes['trial-veteran'].weaponExperienceCaps.sword = 181;}],
    ['sparse vector', c => {delete c.promotion.classes['trial-veteran'].bonuses[0];}], ['out-of-range vector', c => {c.promotion.classes['trial-veteran'].bonuses[0] = 128;}],
    ['equipped HP bonus', c => {Object.assign(c.itemDefinitions['practice-sword'], {hpBonus: 5});}],
    ['pretend healing item', c => {Object.assign(c.itemDefinitions['trial-seal'], {effect: 'heal', power: 2});}],
    ['sparse weapon range', c => {const d = c.itemDefinitions['practice-sword']; if (d.itemType === 'weapon') d.range = Array(1);}],
    ['unknown class stat bonus', c => {Object.assign(c.classes['trial-veteran'], {statBonus: 5});}],
    ['unknown policy field', c => {Object.assign(c.promotion, {allowEverything: true});}],
  ];
  for (const [name, mutate] of metadataFailures) it(`rejects malformed/incompatible metadata: ${name}`, () => unchangedRejection((_i,c) => mutate(c)));
  it('post-transformation bound failure leaves every input untouched', () => unchangedRejection((i,c) => {
    i.actor.stats.con = 20; c.promotion.classes['trial-veteran'].baseCon = 15;
  }));
});
