import type { GrowthMode } from "../gameplay-lab/growth";
import { advanceClass } from "../gameplay-lab/progression";
import { applyBattleAction, createBattle, resolveEnemyPhase } from "./battle";
import { createBattleUnits, createParty, encounter, FE7_INITIAL_SEED, POV_FE7_CONTENT, nextEncounterDefinition, playerIds, POV_CAMPAIGN_CONTENT, POV_CONTENT, POV_RELEASE_CONTENT, POV_RULESET, povProgression } from "./catalog";
import { validatePovState } from "./persistence";
import { accrueRewards, applyMissionRewards, createRewardLedger } from "./rewards";
import type { BattleAction, BattleEvent, BattleState, CombatModel, PlayerId, Point, PovState } from "./types";

export type ActivationCommand = Exclude<BattleAction, { type: "move" } | { type: "end-player-phase" }>;
/** Ordered facts from this commit only; presentation queues are not part of the save. */
export interface CampaignTransition { state: PovState; events: BattleEvent[] }

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function requireBattle(state: PovState): void {
  validatePovState(state);
  requireRule(state.screen === "battle" && !state.battle.outcome, "No active encounter is available");
}

/** Commit battle, pending rewards and any final result as a single saveable value. */
function commitBattle(state: PovState, battle: BattleState, events: BattleEvent[]): CampaignTransition {
  const next = structuredClone(state);
  next.battle = battle;
  next.rewards = accrueRewards(next.rewards, events);
  if (battle.outcome) {
    next.screen = "results";
    if (battle.outcome === "victory") {
      const result = applyMissionRewards(next.party, next.rewards, battle.outcome);
      next.party = result.party;
      next.rewards = result.ledger;
    }
  }
  validatePovState(next);
  return { state: next, events: structuredClone(events) };
}

export function createPovState(growthMode: GrowthMode = "fixed", combatModel?: CombatModel): PovState {
  const party = createParty();
  const rewards = createRewardLedger();
  const state: PovState = {
    schemaVersion: 1, gameId: "got-pov", rulesetId: POV_RULESET, contentVersion: combatModel === "fe7" ? POV_FE7_CONTENT : combatModel === "exchange" ? POV_RELEASE_CONTENT : POV_CONTENT,
    growthMode, screen: "briefing", party,
    battle: createBattle(`${encounter.id}:1`, createBattleUnits(party, growthMode, encounter.id, combatModel), encounter.id, combatModel),
    rewards, checkpoint: { party: structuredClone(party), rewards: structuredClone(rewards), ...(combatModel === "fe7" ? { rngState: FE7_INITIAL_SEED } : {}) }
  };
  validatePovState(state);
  return state;
}

export function startEncounter(state: PovState): PovState {
  validatePovState(state);
  requireRule(state.screen === "briefing", "This encounter has already started");
  const next = structuredClone(state);
  next.screen = "battle";
  validatePovState(next);
  return next;
}

/**
 * Movement previews stay in the view. Both the destination and final command
 * must succeed here before any position, supply, reward or event is committed.
 */
export function commitActivationWithEvents(state: PovState, unitId: PlayerId, to: Point, command: ActivationCommand): CampaignTransition {
  requireBattle(state);
  requireRule(playerIds.includes(unitId), "Choose a known party member");
  requireRule(command && ["attack", "heal", "interact", "wait"].includes(command.type) && command.unitId === unitId, "Command must belong to the selected party member");
  requireRule(to && Number.isSafeInteger(to.x) && Number.isSafeInteger(to.y), "Choose a whole map position");
  const actor = state.battle.units.find(unit => unit.id === unitId);
  requireRule(actor, "Selected party member is missing from the encounter");
  let battle = structuredClone(state.battle);
  const events: BattleEvent[] = [];
  if (actor.position.x !== to.x || actor.position.y !== to.y) {
    const movement = applyBattleAction(battle, { type: "move", unitId, to });
    battle = movement.state;
    events.push(...movement.events);
  }
  const action = applyBattleAction(battle, command);
  events.push(...action.events);
  return commitBattle(state, action.state, events);
}

export function endPlayerPhaseWithEvents(state: PovState): CampaignTransition {
  requireBattle(state);
  const result = applyBattleAction(state.battle, { type: "end-player-phase" });
  return commitBattle(state, result.state, result.events);
}

export function runEnemyTurnWithEvents(state: PovState): CampaignTransition {
  requireBattle(state);
  const result = resolveEnemyPhase(state.battle);
  return commitBattle(state, result.state, result.events);
}

/** State-only compatibility helpers preserve the existing campaign contract. */
export function commitActivation(state: PovState, unitId: PlayerId, to: Point, command: ActivationCommand): PovState {
  return commitActivationWithEvents(state, unitId, to, command).state;
}

export function endPlayerPhase(state: PovState): PovState {
  return endPlayerPhaseWithEvents(state).state;
}

export function runEnemyTurn(state: PovState): PovState {
  return runEnemyTurnWithEvents(state).state;
}

export function promoteMember(state: PovState, unitId: PlayerId, targetClassId: string): PovState {
  validatePovState(state);
  requireRule(state.screen === "results" && state.battle.outcome === "victory" && state.rewards.applied, "Promotion is available only after committed victory rewards");
  requireRule(playerIds.includes(unitId), "Choose a known party member");
  const next = structuredClone(state);
  next.party[unitId].progression = advanceClass(state.party[unitId].progression, targetClassId, povProgression).state;
  validatePovState(next);
  return next;
}

/**
 * A completed victory opens exactly the next arena. Camp restores the full
 * company and care supplies; career XP/promotions carry into the new checkpoint.
 * These are explicit prototype campaign rules, not FE7 recovery claims.
 */
export function advanceEncounter(state: PovState): PovState {
  validatePovState(state);
  requireRule(state.screen === "results" && state.battle.outcome === "victory" && state.rewards.applied, "Complete the encounter with committed victory rewards before continuing");
  const definition = nextEncounterDefinition(state.battle.encounterId);
  requireRule(definition, "The three-encounter sequence is complete");
  const next = structuredClone(state);
  next.contentVersion = state.battle.combatModel === "fe7" ? POV_FE7_CONTENT : state.battle.combatModel === "exchange" ? POV_RELEASE_CONTENT : POV_CAMPAIGN_CONTENT;
  next.screen = "briefing";
  next.rewards = createRewardLedger();
  next.checkpoint = { party: structuredClone(next.party), rewards: createRewardLedger(), ...(state.battle.combatModel === "fe7" ? { rngState: state.battle.rngState } : {}) };
  next.battle = createBattle(`${definition.id}:1`, createBattleUnits(next.party, next.growthMode, definition.id, state.battle.combatModel), definition.id, state.battle.combatModel, state.battle.rngState);
  validatePovState(next);
  return next;
}

/** Retry discards this mission's rewards/promotions and restores its checkpoint. */
export function retryEncounter(state: PovState): PovState {
  validatePovState(state);
  requireRule(state.screen === "results", "Finish the encounter before retrying its checkpoint");
  const next = structuredClone(state);
  next.party = structuredClone(state.checkpoint.party);
  next.rewards = structuredClone(state.checkpoint.rewards);
  next.battle = createBattle(state.battle.instanceId, createBattleUnits(next.party, next.growthMode, state.battle.encounterId, state.battle.combatModel), state.battle.encounterId, state.battle.combatModel, state.checkpoint.rngState);
  next.screen = "battle";
  validatePovState(next);
  return next;
}
