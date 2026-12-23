import {describe, expect, it, vi} from 'vitest';
import {createPromotionTrialsCatalog, createPromotionTrialsContext, createPromotionTrialsState} from '../../src/content/promotionTrials';
import {performAction, previewPromotion, promotionOptions} from '../../src/rules/actions';
import {createPromotionTrialsCampaign, startPromotionTrialsEncounter, updatePromotionTrialsBattle, retryPromotionTrialsEncounter, createPromotionTrialsController,
  validatePromotionTrialsCampaign, serializePromotionTrialsCampaign, parsePromotionTrialsCampaign, savePromotionTrialsCampaign, loadPromotionTrialsCampaign,
  PROMOTION_TRIALS_SAVE_KEY, PROMOTION_TRIALS_MAX_BYTES} from '../../src/got-pov/promotionTrialsCampaign';
import {createCompanyTrialsCampaign, serializeCompanyTrialsCampaign, COMPANY_TRIALS_SAVE_KEY} from '../../src/got-pov/companyTrialsCampaign';
import {createOriginalCampaign, ORIGINAL_SAVE_KEY} from '../../src/got-pov/originalCampaign';
import type {SaveStorage} from '../../src/got-pov/persistence';

const storage = () => {
  const values = new Map<string,string>();
  const api: SaveStorage = {getItem: vi.fn(key => values.get(key) ?? null), setItem: vi.fn((key,value) => {values.set(key,value);}), removeItem: vi.fn(key => {values.delete(key);})};
  return {values, api};
};
function promoted(caseId: 'full' | 'wounded' = 'wounded') {
  const campaign = startPromotionTrialsEncounter(createPromotionTrialsCampaign(caseId)), context = createPromotionTrialsContext(caseId);
  const request = promotionOptions(campaign.battle, 'candidate', context)[0].request;
  const result = performAction(campaign.battle, request, context);
  return {campaign, context, request, result};
}

describe('explicit authored promotion catalogs and separate campaign v1', () => {
  it.each(['wounded','full'] as const)('uses the exact approved header and existing runtime-v2 envelopes (%s)', caseId => {
    const c = createPromotionTrialsCampaign(caseId), raw = serializePromotionTrialsCampaign(c), disk = JSON.parse(raw);
    expect(Object.keys(disk).sort()).toEqual(['schemaVersion','gameId','caseId','screen','battle','checkpoint'].sort());
    expect(disk).toMatchObject({schemaVersion: 1, gameId: 'promotion-trials', caseId, screen: 'briefing'});
    for (const part of [disk.battle,disk.checkpoint]) {
      expect(Object.keys(part).sort()).toEqual(['schemaVersion','kind','battle'].sort());
      expect(part.schemaVersion).toBe(2); expect(part.kind).toBe('shared-progression-runtime');
      expect(part.battle.progression.profile.contentId).toBe(`promotion-trials-${caseId}`);
      expect(part.battle.progression.schemaVersion).toBe(1);
    }
    expect(raw).not.toMatch(/promotionEvents|promotionRewards|growthByClass|expectedOperationSequence|preview/);
    expect(parsePromotionTrialsCampaign(raw)).toEqual(c);
  });
  it.each(['wounded','full'] as const)('repeated save/load preserves the committed HP/items/ranks/RNG/sequence without reapplication (%s)', caseId => {
    const {campaign, context, request} = promoted(caseId), before = structuredClone(campaign), saved = storage();
    expect(savePromotionTrialsCampaign(saved.api, campaign)).toEqual({ok: true});
    const raw = saved.values.get(PROMOTION_TRIALS_SAVE_KEY)!;
    for (let i = 0; i < 3; i++) {
      const loaded = loadPromotionTrialsCampaign(saved.api); expect(loaded.status).toBe('valid');
      if (loaded.status !== 'valid') throw Error('Expected saved case');
      expect(loaded.state).toEqual(before); expect(serializePromotionTrialsCampaign(loaded.state)).toBe(raw);
      expect(() => performAction(loaded.state.battle, request, context)).toThrow();
      expect(loaded.state).toEqual(before);
      const control = createPromotionTrialsController(loaded.state); expect(control.mode).toBe('idle'); expect(control.state).toEqual(before.battle);
    }
    expect(campaign.battle.units.candidate.stats).toMatchObject({hp: caseId === 'full' ? 23 : 18, maxHp: 25, con: 11, mov: 8});
    expect(campaign.battle.progression!.operationSequence).toBe(1); expect(campaign.battle.rngState).toBe(12345);
    expect(campaign.battle.itemInstances.seal.uses).toBe(0); expect(campaign.battle.units.candidate.inventory).toEqual(['sword','axe']);
    expect(campaign).toEqual(before);
  });
  it('never reads or rewrites old namespaces or changes Company Trials v2 bytes', () => {
    const {api, values} = storage();
    values.set(COMPANY_TRIALS_SAVE_KEY, serializeCompanyTrialsCampaign(createCompanyTrialsCampaign()));
    values.set(ORIGINAL_SAVE_KEY, JSON.stringify(createOriginalCampaign()));
    values.set('got-pov:release:v1', 'legacy exact bytes'); const old = [...values];
    expect(loadPromotionTrialsCampaign(api)).toEqual({status: 'missing'});
    expect(api.getItem).toHaveBeenCalledExactlyOnceWith(PROMOTION_TRIALS_SAVE_KEY);
    const {campaign} = promoted(); expect(savePromotionTrialsCampaign(api, campaign)).toEqual({ok: true});
    loadPromotionTrialsCampaign(api); for (const [key,value] of old) expect(values.get(key)).toBe(value);
    expect(serializeCompanyTrialsCampaign(createCompanyTrialsCampaign())).toBe(old[0][1]);
    expect(api.removeItem).not.toHaveBeenCalled();
  });
  it('produces detached templates, policy data, growth maps and case factories', () => {
    const a = createPromotionTrialsCatalog('wounded'), b = createPromotionTrialsCatalog('full');
    a.template.units.candidate.stats.hp = 1; a.promotion!.classes['trial-veteran'].bonuses[0] = 99;
    a.promotion!.growthByClass['trial-rider']['trial-growth'].rates = [0,0,0,0,0,0,0];
    expect(createPromotionTrialsState('wounded').units.candidate.stats.hp).toBe(18);
    expect(b.template.units.candidate.stats.hp).toBe(23); expect(b.promotion!.classes['trial-veteran'].bonuses[0]).toBe(2);
    expect(() => createPromotionTrialsCatalog('other' as never)).toThrow();
    expect(() => createPromotionTrialsState('wounded', b)).toThrow();
  });
  const invalid: [string, (d: any) => void][] = [
    ['edition', d => {d.schemaVersion = 2;}], ['game', d => {d.gameId = 'company-trials-progression';}],
    ['case', d => {d.caseId = 'other';}], ['different supported case', d => {d.caseId = 'full';}],
    ['unknown key', d => {d.preview = {};}], ['stageIndex', d => {d.stageIndex = 0;}], ['receipt', d => {d.promotionEvents = [];}],
    ['screen', d => {d.screen = 'preview';}], ['false results', d => {d.screen = 'results';}],
    ['runtime version', d => {d.battle.schemaVersion = 3;}], ['runtime kind', d => {d.battle.kind = 'shared-progression-session';}],
    ['missing envelope', d => {d.battle = d.battle.battle;}], ['extra runtime field', d => {d.battle.receipt = {};}],
    ['missing progression', d => {delete d.battle.battle.progression;}], ['profile version', d => {d.battle.battle.progression.profile.version++;}],
    ['battle content', d => {d.battle.battle.progression.profile.contentId = 'promotion-trials-full';}],
    ['checkpoint content', d => {d.checkpoint.battle.progression.profile.contentId = 'promotion-trials-full';}],
    ['battle content version', d => {d.battle.battle.progression.profile.contentVersion++;}],
    ['persisted policy', d => {d.battle.battle.progression.policy = {};}], ['battle receipt', d => {d.battle.battle.promotionEvents = [];}],
    ['checkpoint turn', d => {d.checkpoint.battle.turn++;}], ['checkpoint RNG', d => {d.checkpoint.battle.rngState++;}],
    ['checkpoint HP healing', d => {d.checkpoint.battle.units.candidate.stats.hp = 23;}],
    ['checkpoint sequence', d => {d.checkpoint.battle.progression.operationSequence++;}],
    ['checkpoint level', d => {d.checkpoint.battle.progression.units.candidate.level++;}],
    ['checkpoint item cost', d => {d.checkpoint.battle.itemInstances.sword.uses--;}],
    ['unknown class', d => {d.battle.battle.units.candidate.classId = 'unknown';}],
    ['missing class history', d => {d.battle.battle.progression.units.candidate.classHistory = [];}],
    ['unowned retained item', d => {d.battle.battle.units.candidate.inventory.pop();}],
    ['wrong numeric equipment', d => {d.battle.battle.units.candidate.equippedItemId = 'axe';}],
    ['forged catalog item', d => {d.battle.battle.itemDefinitions['trial-seal'].maxUses = 2;}],
    ['blocked terrain', d => {d.battle.battle.terrain.plain.blocksMovement = true;}],
    ['carry mismatch', d => {d.battle.battle.units.ally.carriedBy = 'candidate';}],
    ['invalid carrying capacity', d => {d.screen = 'battle'; d.battle.battle.units.candidate.rescuedUnitId = 'ally'; d.battle.battle.units.ally.carriedBy = 'candidate'; d.battle.battle.units.candidate.stats.con = 20;}],
    ['unsaved tentative activation', d => {d.screen = 'battle'; d.battle.battle.activation = {unitId: 'candidate', origin: {x: 1,y: 1}, movementSpent: 0, committed: false};}],
  ];
  it.each(invalid)('rejects and preserves invalid %s bytes', (_, mutate) => {
    const s = storage(), disk = JSON.parse(serializePromotionTrialsCampaign(createPromotionTrialsCampaign())); mutate(disk);
    const raw = JSON.stringify(disk); s.values.set(PROMOTION_TRIALS_SAVE_KEY, raw);
    expect(loadPromotionTrialsCampaign(s.api).status).toBe('invalid'); expect(s.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(raw);
    expect(s.api.setItem).not.toHaveBeenCalled(); expect(s.api.removeItem).not.toHaveBeenCalled();
  });
  it('rejects a legal promoted checkpoint instead of letting retry heal or re-promote it', () => {
    const {campaign} = promoted(); campaign.checkpoint = structuredClone(campaign.battle);
    expect(() => validatePromotionTrialsCampaign(campaign)).toThrow(/exact selected starting case/);
    expect(() => serializePromotionTrialsCampaign(campaign)).toThrow();
  });
  it('explicit retry restores the fixed original case rather than applying another promotion', () => {
    const {campaign} = promoted(), before = structuredClone(campaign), retried = retryPromotionTrialsEncounter(campaign);
    expect(retried.battle).toEqual(createPromotionTrialsState('wounded')); expect(retried.screen).toBe('battle');
    expect(campaign).toEqual(before); expect(retried.checkpoint).toEqual(campaign.checkpoint);
    expect(retried.battle.progression!.operationSequence).toBe(0); expect(retried.battle.itemInstances.seal.uses).toBe(1);
  });
  it('saving a preview only snapshots original rollback, without changing the live preview or applying it', () => {
    const campaign = startPromotionTrialsEncounter(createPromotionTrialsCampaign()), control = createPromotionTrialsController(campaign);
    control.clickTile({x: 1,y: 1}); control.clickTile({x: 1,y: 1});
    const context = createPromotionTrialsContext('wounded'), request = promotionOptions(control.state, 'candidate', context)[0].request;
    previewPromotion(control.state, request, context); const live = structuredClone(control.state);
    const next = updatePromotionTrialsBattle(campaign, control.state);
    expect(next.battle).toEqual(campaign.checkpoint); expect(control.state).toEqual(live);
    expect(parsePromotionTrialsCampaign(serializePromotionTrialsCampaign(next)).battle).toEqual(campaign.checkpoint);
  });
  it('preserves a committed support activation on save/load without executing it', () => {
    const campaign = startPromotionTrialsEncounter(createPromotionTrialsCampaign()), context = createPromotionTrialsContext('wounded');
    performAction(campaign.battle, {type: 'rescue', unitId: 'candidate', targetId: 'ally'}, context);
    const live = structuredClone(campaign), loaded = parsePromotionTrialsCampaign(serializePromotionTrialsCampaign(campaign));
    expect(loaded).toEqual(live); expect(createPromotionTrialsController(loaded).mode).toBe('canto');
    expect(promotionOptions(loaded.battle, 'candidate', context)).toEqual([]);
  });
  it('handles results and rejects further updates or repeated starts without modifying input', () => {
    const campaign = startPromotionTrialsEncounter(createPromotionTrialsCampaign()), battle = structuredClone(campaign.battle);
    battle.units.opponent.stats.hp = 0; battle.units.opponent.defeated = true;
    const next = updatePromotionTrialsBattle(campaign, battle); expect(next.screen).toBe('results');
    expect(parsePromotionTrialsCampaign(serializePromotionTrialsCampaign(next))).toEqual(next);
    expect(() => updatePromotionTrialsBattle(next, battle)).toThrow(); expect(() => startPromotionTrialsEncounter(campaign)).toThrow();
    expect(campaign.battle.units.opponent.stats.hp).toBe(18);
  });
  it('rejects oversized UTF-8 saves by bytes, not just JavaScript length', () => {
    expect(() => parsePromotionTrialsCampaign(' '.repeat(PROMOTION_TRIALS_MAX_BYTES + 1))).toThrow(/2 MiB/);
    const c = startPromotionTrialsEncounter(createPromotionTrialsCampaign()); c.battle.log = Array(710).fill('火'.repeat(1000));
    expect(() => serializePromotionTrialsCampaign(c)).toThrow(/2 MiB/);
    const raw = JSON.stringify({data: '火'.repeat(710_000)}); expect(raw.length).toBeLessThan(PROMOTION_TRIALS_MAX_BYTES);
    expect(() => parsePromotionTrialsCampaign(raw)).toThrow(/2 MiB/);
  });
  it('reports malformed/unavailable reads and failed writes without mutating live state', () => {
    const s = storage(), c = createPromotionTrialsCampaign(), before = structuredClone(c);
    s.values.set(PROMOTION_TRIALS_SAVE_KEY, '{broken'); expect(loadPromotionTrialsCampaign(s.api).status).toBe('invalid');
    const unavailable: SaveStorage = {getItem: () => {throw Error('denied');}, setItem: () => {throw Error('quota');}, removeItem: vi.fn()};
    expect(loadPromotionTrialsCampaign(unavailable).status).toBe('unavailable'); expect(savePromotionTrialsCampaign(unavailable, c).ok).toBe(false);
    expect(c).toEqual(before); const bad = structuredClone(c); bad.caseId = 'unknown' as never;
    expect(savePromotionTrialsCampaign(s.api, bad).ok).toBe(false); expect(s.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe('{broken');
    expect(savePromotionTrialsCampaign({...s.api, setItem: () => {}}, c).ok).toBe(false);
  });
});
