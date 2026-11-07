import { expect, test } from "vitest";
import { actionError, performAction, performActionDetailed, type GameAction } from "../../src/rules/actions";
import { chooseAiAction } from "../../src/rules/ai";
import { advancePhase, availableUnits } from "../../src/rules/phases";
import { evaluateObjective } from "../../src/rules/objectives";
import type { GameState } from "../../src/rules/types";
import { createOriginalCampaign, createOriginalController, nextOriginalEncounter, startOriginalEncounter, updateOriginalBattle } from "../../src/got-pov/originalCampaign";
import { originalCommands } from "../../src/got-pov/originalViewModel";
import { originalReleasePlans } from "../e2e/originalReleasePlans";

/** Independent integration gate: detailed observations cannot change old results,
 * controller behavior, saved bytes or RNG in any of the three authored trials. */
test("additive action facts preserve original and GoT trial transactions, including enemy actions", () => {
  let campaign = createOriginalCampaign(), transactions = 0, combat = 0, staff = 0, enemy = 0;
  function transaction(source: GameState, action: GameAction) {
    const legacy = structuredClone(source), observed = structuredClone(source);
    const beforeBytes = JSON.stringify(observed);
    expect(actionError(observed, action)).toBeUndefined();
    expect(JSON.stringify(observed)).toBe(beforeBytes);
    const expected = performAction(legacy, action);
    const { result, facts } = performActionDetailed(observed, action);
    expect(result).toEqual(expected);
    expect(JSON.stringify(observed)).toBe(JSON.stringify(legacy));
    expect(facts.schemaVersion).toBe(1);
    expect(facts.action).toEqual(action);
    expect(facts.rngBefore).toBe(source.rngState); expect(facts.rngAfter).toBe(legacy.rngState);
    expect(facts.phase).toBe(source.phase); expect(facts.turn).toBe(source.turn);
    expect(facts.outcomeAfter).toEqual(evaluateObjective(legacy));
    for (const [id, pair] of Object.entries(facts.units)) {
      expect(pair.before).toEqual(source.units[id]); expect(pair.after).toEqual(legacy.units[id]);
    }
    if (result.kind === "combat") {
      combat++;
      expect(facts.effects).toHaveLength(result.rounds.length);
      for (const [index, effect] of facts.effects.entries()) {
        expect(effect.kind).toBe("combat-strike");
        if (effect.kind !== "combat-strike") throw new Error("Expected actual combat strike");
        expect(effect.strike).toMatchObject(result.rounds[index]);
        expect(effect.strike.weaponInstanceId).toBe(source.units[effect.strike.actorId].equippedItemId);
        expect(effect.strike.effectiveDamage).toBe(effect.strike.targetHpBefore - effect.strike.targetHpAfter);
      }
    }
    if (action.type === "staff") staff++;
    if (source.phase === "enemy") enemy++;
    // Mutating detached observations cannot corrupt committed game state/results.
    facts.units[facts.actorId].after.stats.hp = -999;
    facts.effects.length = 0;
    expect(JSON.stringify(observed)).toBe(JSON.stringify(legacy)); expect(result).toEqual(expected);
    transactions++;
    return { state: legacy, result };
  }

  for (const plan of originalReleasePlans) {
    const active = startOriginalEncounter(campaign), ui = createOriginalController(active);
    function validateCurrent() {
      const saved = updateOriginalBattle(active, ui.state);
      expect(saved.schemaVersion).toBe(1); expect(saved.gameId).toBe("got-original");
      expect(Object.keys(saved.battle)).not.toContain("facts");
      expect(Object.keys(saved.battle)).not.toContain("progression");
      expect(Object.keys(saved.battle)).not.toContain("commitSequence");
    }
    function ai() {
      for (let guard = 0; ui.state.phase !== "player" && !ui.finished; guard++) {
        if (guard > 20) throw new Error("Unfinished original AI phase");
        const actor = availableUnits(ui.state)[0], expected = structuredClone(ui.state);
        const results = [];
        if (actor) {
          const first = chooseAiAction(expected, actor.id);
          const initial = transaction(expected, first); Object.assign(expected, initial.state); results.push(initial.result);
          if (first.type === "move") {
            const next = chooseAiAction(expected, actor.id);
            const following = transaction(expected, next.type === "attack" ? next : { type: "wait", unitId: actor.id });
            Object.assign(expected, following.state); results.push(following.result);
          }
        } else advancePhase(expected);
        expect(ui.enemyStep()).toEqual(results); expect(ui.state).toEqual(expected); validateCurrent();
      }
    }
    for (const order of plan.orders) {
      ai();
      originalCommands(ui).find(command => command.id === `select-${order.unitId}`)!.invoke();
      const move = transaction(ui.state, { type: "move", unitId: order.unitId, to: order.to });
      ui.clickTile(order.to); expect(ui.state).toEqual(move.state); validateCurrent();
      const planned = order.action;
      let source = ui.state, action: GameAction;
      if (planned.type === "attack" || planned.type === "staff") {
        ui.chooseWeapon(planned.itemId);
        if (planned.type === "attack") {
          ui.clickTile(ui.state.units[planned.targetId].position);
          source = ui.previewState();
          action = { type: "attack", attackerId: order.unitId, defenderId: planned.targetId };
        } else action = { type: "staff", unitId: order.unitId, targetId: planned.targetId, itemInstanceId: planned.itemId };
      } else action = { type: planned.type, unitId: order.unitId };
      const expected = transaction(source, action);
      const result = planned.type === "attack" ? ui.confirmCombat()
        : planned.type === "staff" ? ui.clickTile(ui.state.units[planned.targetId].position)
          : ui.execute(action);
      if (expected.state.phase === "player" && !Object.keys(evaluateObjective(expected.state)).length && !availableUnits(expected.state).length) advancePhase(expected.state);
      expect(result).toEqual(expected.result); expect(ui.state).toEqual(expected.state); validateCurrent();
    }
    ai(); expect(ui.finished).toBe(true);
    const saved = updateOriginalBattle(active, ui.state);
    campaign = plan.stageIndex < 2 ? nextOriginalEncounter(saved) : saved;
  }
  expect(transactions).toBe(95); expect(combat).toBeGreaterThan(15);
  expect(staff).toBeGreaterThan(0); expect(enemy).toBeGreaterThan(10);
}, 60_000);
