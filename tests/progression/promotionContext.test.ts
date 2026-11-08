import {BattleController} from '../../src/battleController';
import {promotionDetails} from '../../src/got-pov/promotionPresentation';
import {describe, expect, it} from 'vitest';
import {actionError, performAction, previewPromotion, promotionOptions} from '../../src/rules/actions';
import {promotionContextToken, MAX_PROMOTION_CONTEXT_TOKEN_BYTES} from '../../src/rules/progression/promotionContext';
import {serializeRuntimeProgressionBattle, validateRuntimeProgression} from '../../src/rules/progression/runtime';
import {promotionRuntimeFixture} from '../helpers/promotionRuntimeFixture';

function reversed(value: any): any {
  if (Array.isArray(value)) return value.map(reversed);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).reverse().map(([key,v]) => [key,reversed(v)]));
  return value;
}
const json = (v: unknown) => JSON.stringify(v);

describe('unsaved canonical promotion data context guard', () => {
  it('rejects the exact STR8 preview / valid bonus change / STR9 commit counterexample', () => {
    const f = promotionRuntimeFixture(), preview = previewPromotion(f.state, f.request, f.context);
    expect(preview.after.actor.stats.str).toBe(8);
    f.catalog.promotion!.classes['trial-veteran'].bonuses[1] = 2;
    validateRuntimeProgression(f.state, f.context); // Context is still otherwise valid.
    const before = json(f.state);
    expect(actionError(f.state, preview.request, f.context)).toMatch(/context changed/);
    expect(() => previewPromotion(f.state, preview.request, f.context)).toThrow(/context changed/);
    expect(() => performAction(f.state, preview.request, f.context)).toThrow(/context changed/);
    expect(json(f.state)).toBe(before);
    const reopened = promotionOptions(f.state, 'candidate', f.context)[0];
    expect(reopened.after.actor.stats.str).toBe(9); expect(reopened.request.expectedContextToken).not.toBe(preview.request.expectedContextToken);
    performAction(f.state, reopened.request, f.context); expect(f.state.units.candidate.stats.str).toBe(9);
  });
  it('guards the controller pending request without silently refreshing it or displaying the token', () => {
    const f = promotionRuntimeFixture(), control = new BattleController(() => structuredClone(f.state), f.context);
    control.clickTile({x: 1,y: 1}); control.clickTile({x: 1,y: 1}); control.mode = 'items'; control.beginPromotion('seal');
    const preview = control.promotionPreview()!;
    expect(JSON.stringify(promotionDetails(control.state, preview))).not.toContain('promotion-context-v1:');
    f.catalog.promotion!.classes['trial-veteran'].bonuses[1] = 2; const before = json(control.state);
    expect(control.promotionPreview()).toBeUndefined(); expect(() => control.confirmPromotion()).toThrow(/context changed/);
    expect(json(control.state)).toBe(before); expect(control.mode).toBe('promotion-confirm');
    control.cancel(); control.beginPromotion('seal'); expect(control.promotionPreview()!.after.actor.stats.str).toBe(9);
    control.confirmPromotion(); expect(control.state.units.candidate.stats.str).toBe(9);
  });
  it('requires the token as an own field of the exact plain action', () => {
    const f = promotionRuntimeFixture(), {expectedContextToken, ...material} = f.request;
    const inherited = Object.assign(Object.create({expectedContextToken}), material);
    const before = json(f.state);
    expect(() => performAction(f.state, inherited, f.context)).toThrow();
    expect(() => performAction(f.state, {...f.request, extra: true} as never, f.context)).toThrow();
    expect(json(f.state)).toBe(before);
  });
  it('accepts an equivalent cloned/reordered context and excludes bypassed executable callbacks', () => {
    const f = promotionRuntimeFixture(), preview = previewPromotion(f.state, f.request, f.context);
    const clone = reversed(JSON.parse(JSON.stringify(f.catalog)));
    clone.deriveAwards = () => {throw Error('Must not call');};
    clone.growth = {}; // Also bypassed for this opted-in catalog.
    expect(promotionContextToken(clone)).toBe(promotionContextToken(f.catalog));
    const context = {catalogs: [clone]};
    expect(previewPromotion(f.state, preview.request, context)).toEqual(preview);
    performAction(f.state, preview.request, context); expect(f.state.units.candidate.stats.str).toBe(8);
  });
  const changes: [string, (f: ReturnType<typeof promotionRuntimeFixture>) => void][] = [
    ['growth rates', f => {f.catalog.promotion!.growthByClass['trial-veteran']['trial-growth'].rates = [71,40,45,40,25,20,35];}],
    ['reward unit flags', f => {f.catalog.promotionRewards!.units.opponent.boss = true;}],
    ['reward weapon value', f => {f.catalog.promotionRewards!.items['practice-sword'].weaponExperience = 2;}],
    ['class bases and matching reward data', f => {f.catalog.promotion!.classes['trial-veteran'].classBase[0] = 32; f.catalog.promotionRewards!.classes['trial-veteran'].classBase[0] = 32;}],
    ['class CON base', f => {f.catalog.promotion!.classes['trial-veteran'].baseCon++;}],
    ['profile bounds', f => {f.catalog.profile.classes['trial-veteran'].statCaps.con++;}],
    ['profile policy data', f => {f.catalog.profile.policies.experience.version++;}],
    ['template log', f => {f.catalog.template.log.push('Different trusted template');}],
    ['template item definition', f => {f.catalog.template.itemDefinitions['practice-sword'].name = 'Alternate'; f.state.itemDefinitions['practice-sword'].name = 'Alternate';}],
    ['template class definition', f => {f.catalog.template.classes['trial-veteran'].name = 'Alternate'; f.state.classes['trial-veteran'].name = 'Alternate';}],
  ];
  it.each(changes)('rejects changed valid %s even under the same IDs and versions', (_, mutate) => {
    const f = promotionRuntimeFixture(), preview = previewPromotion(f.state, f.request, f.context);
    mutate(f); validateRuntimeProgression(f.state, f.context); const before = json(f.state);
    expect(() => performAction(f.state, preview.request, f.context)).toThrow(/context changed/);
    expect(json(f.state)).toBe(before); expect(promotionOptions(f.state, 'candidate', f.context)).toHaveLength(1);
  });
  it('covers fresh context objects, not just mutation of the same object identity', () => {
    const f = promotionRuntimeFixture(), clone = JSON.parse(JSON.stringify(f.catalog));
    clone.deriveAwards = f.catalog.deriveAwards; clone.promotion.classes['trial-veteran'].bonuses[1] = 2;
    const before = json(f.state); expect(() => performAction(f.state, f.request, {catalogs: [clone]})).toThrow(/context changed/);
    expect(json(f.state)).toBe(before);
  });
  it.each([undefined, null, 1, '', 'other', 'x'.repeat(MAX_PROMOTION_CONTEXT_TOKEN_BYTES + 1)])('rejects a missing, malformed or bounded-invalid request token (%#)', token => {
    const f = promotionRuntimeFixture(), before = json(f.state);
    const request = {...f.request, expectedContextToken: token} as never;
    expect(() => performAction(f.state, request, f.context)).toThrow(/context changed/); expect(json(f.state)).toBe(before);
  });
  it('never stores a token on battle, receipts, logs or serialized runtime state', () => {
    const f = promotionRuntimeFixture(), result = performAction(f.state, f.request, f.context);
    expect(json(result)).not.toContain('expectedContextToken'); expect(json(result)).not.toContain('promotion-context-v1:');
    expect(json(f.state)).not.toContain('expectedContextToken'); expect(json(f.state.log)).not.toContain('promotion-context-v1:');
    expect(serializeRuntimeProgressionBattle(f.state, f.context)).not.toContain('promotion-context-v1:');
  });
  it('preserves array ordering but ignores optional undefined object fields', () => {
    const f = promotionRuntimeFixture(), first = promotionContextToken(f.catalog);
    f.catalog.template.units.candidate.hidden = undefined; expect(promotionContextToken(f.catalog)).toBe(first);
    f.catalog.template.units.candidate.inventory.reverse(); expect(promotionContextToken(f.catalog)).not.toBe(first);
  });
  it('rejects oversized canonical data by UTF-8 bytes without truncation', () => {
    const f = promotionRuntimeFixture(); f.catalog.template.log = Array(100).fill('火'.repeat(1000));
    expect(() => promotionContextToken(f.catalog)).toThrow(/bound/);
  });
  it.each(['cycle','accessor','symbol','nonenumerable','sparse','nonfinite','nonrecord','callback'] as const)('rejects non-data context shape %s', kind => {
    const f = promotionRuntimeFixture(), raw: any = f.catalog.template;
    if (kind === 'cycle') raw.log = [raw];
    if (kind === 'accessor') Object.defineProperty(raw, 'turn', {enumerable: true, get: () => 1});
    if (kind === 'symbol') raw[Symbol('hidden')] = 1;
    if (kind === 'nonenumerable') Object.defineProperty(raw, 'hiddenContext', {enumerable: false, value: 1});
    if (kind === 'sparse') raw.log = Array(1);
    if (kind === 'nonfinite') raw.rngState = NaN;
    if (kind === 'nonrecord') raw.log = [new Date(0)];
    if (kind === 'callback') raw.log = [() => 1];
    expect(() => promotionContextToken(f.catalog)).toThrow();
  });
  it('rejects a getter on consumed catalog data rather than invoking it for the token', () => {
    const f = promotionRuntimeFixture(); let reads = 0;
    Object.defineProperty(f.catalog, 'profile', {get: () => {reads++; return {};}});
    expect(() => promotionContextToken(f.catalog)).toThrow(/accessor/); expect(reads).toBe(0);
  });
  it('still validates final target terrain after a fresh correctly guarded request', () => {
    const f = promotionRuntimeFixture(); f.catalog.template.classes['trial-veteran'].movementType = 'armor'; f.state.classes['trial-veteran'].movementType = 'armor';
    const request = {...f.request, expectedContextToken: promotionContextToken(f.catalog)}, before = json(f.state);
    expect(() => previewPromotion(f.state, request, f.context)).toThrow(/blocked terrain/);
    expect(() => performAction(f.state, request, f.context)).toThrow(/blocked terrain/); expect(json(f.state)).toBe(before);
  });
});
