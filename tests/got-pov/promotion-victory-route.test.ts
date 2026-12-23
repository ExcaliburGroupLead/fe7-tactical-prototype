import { describe, expect, it } from 'vitest';
import { availableUnits } from '../../src/rules/phases';
import { evaluateObjective } from '../../src/rules/objectives';
import { promotionVictoryRoute } from '../helpers/promotionVictoryRoute';

describe('native promotion victory expectation route', () => {
  for (const caseId of ['wounded', 'full'] as const) it(`${caseId} promotes the last-ready unit and wins through ordinary actions`, () => {
    const route = promotionVictoryRoute(caseId);
    expect(availableUnits(route.lastReady.battle).map(unit => unit.id)).toEqual(['candidate']);
    expect(route.lastReady.battle.units.ally.hasActed).toBe(true);
    expect(route.promoted.battle.phase).toBe('enemy');
    expect(route.promoted.battle.progression!.operationSequence).toBe(route.lastReady.battle.progression!.operationSequence + 1);
    expect(route.promoted.battle.activation).toBeUndefined(); expect(route.promoted.battle.units.candidate.hasActed).toBe(true);
    expect(route.promoted.battle.rngState).toBe(route.lastReady.battle.rngState);
    expect(route.returned.battle.phase).toBe('player'); expect(route.returned.battle.turn).toBe(2);
    expect(route.returned.battle.log.filter(line => line === 'Turn 1: enemy phase.')).toHaveLength(1);
    expect(route.rounds.length).toBeGreaterThan(0); expect(route.rounds.length).toBeLessThanOrEqual(4);
    expect(route.victory.screen).toBe('results'); expect(evaluateObjective(route.victory.battle).victory).toBeTruthy();
    expect(route.victory.battle.units.candidate.stats.hp).toBeGreaterThan(0);
    expect(route.victory.battle.units.candidate.classId).toBe('trial-veteran');
    expect(route.victory.battle.progression!.units.candidate.classHistory).toEqual(['trial-rider', 'trial-veteran']);
    expect(route.victory.battle.itemInstances.seal.uses).toBe(0);
    expect(route.victory.battle.units.candidate.inventory).toEqual(['sword', 'axe']);
  });
});
