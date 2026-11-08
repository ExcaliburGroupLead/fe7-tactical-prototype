import { resolveRuntimeProgressionCatalog, applyRuntimeProgression, validateRuntimeProgression, type ProgressionContext, type ProgressionEvent } from "./progression/runtime";
import { planOrdinaryPromotion, type PromoteRequest, type PromotionMaterialPlan } from "./progression/promotionPlanner";
import {fields, record} from "./progression/profile";
import {promotionContextToken, MAX_PROMOTION_CONTEXT_TOKEN_BYTES} from "./progression/promotionContext";
import type { GameState, Position } from "./types";
import { captureActionFacts, type ActionEffectFact, type ActionFactsV1 } from "./actionFacts";
import { forecastCombat, resolveCombat, resolveCombatDetailed, type WeaponAvailabilityFact } from "./combat";
import { makeFixedRandom } from "./random";
import { hasAffordableCantoStep, movementCost, reachableTiles } from "./movement";
import { evaluateObjective } from "./objectives";
import { isOwnCarriedPassenger, canControl, canRescue, canGive, canTake, canTradeWith, canUseItem, distance, getItemDefinition, isEnemy, isOnMap, normalizeEquipment, positionKey, unitAt } from "./stats";

export type GameAction =
  | PromoteRequest
  | { type: "equip"; unitId: string; itemInstanceId: string }
  | { type: "wait"; unitId: string }
  | { type: "move"; unitId: string; to: Position }
  | { type: "cancel"; unitId: string }
  | { type: "finish-command"; unitId: string }
  | { type: "attack"; attackerId: string; defenderId: string; randomNumbers?: number[] }
  | { type: "staff"; unitId: string; targetId: string; itemInstanceId: string }
  | { type: "trade"; unitId: string; targetId: string; unitSlot: number; targetSlot: number }
  | { type: "rescue"; unitId: string; targetId: string }
  | { type: "give"; unitId: string; targetId: string }
  | { type: "take"; unitId: string; targetId: string }
  | { type: "drop"; unitId: string; to: Position }
  | { type: "useItem"; unitId: string; itemInstanceId: string }
  | { type: "seize"; unitId: string };

/** Display-only detached facts, never saved or consumed as another action. */
export interface PromotionEvent extends PromotionMaterialPlan { unitId: string }
export interface PromotionPreview extends PromotionMaterialPlan { request: PromoteRequest }

export type ActionResult = (
  | { kind: "none" }
  | { kind: "combat"; rounds: ReturnType<typeof resolveCombat>["rounds"] }
  | { kind: "objective"; victory: "seize" }) & { progressionEvents?: ProgressionEvent[]; promotionEvents?: PromotionEvent[] };

function requireRule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function endTurn(state: GameState, id: string): void {
  state.units[id].hasActed = true;
  state.activation = undefined;
}

function finishNoncombatAction(state: GameState, id: string): void {
  const unit = state.units[id];
  const activation = state.activation ??= { unitId: id, origin: { ...unit.position }, movementSpent: 0, committed: false };
  delete activation.postTakeTrade;
  delete activation.transferUsed;
  if (state.classes[unit.classId].canto && hasAffordableCantoStep(state, id, activation.movementSpent)) {
    activation.committed = true;
    activation.canto = { origin: { ...unit.position }, movementSpent: activation.movementSpent };
  } else endTurn(state, id);
}

function spendItemUse(state: GameState, id: string, itemId: string): void {
  if (--state.itemInstances[itemId].uses <= 0) {
    state.units[id].inventory = state.units[id].inventory.filter((item) => item !== itemId);
    normalizeEquipment(state, id);
  }
}

function applyAction(state: GameState, action: GameAction, effects?: ActionEffectFact[], weaponAvailability?: WeaponAvailabilityFact[], context?: ProgressionContext): ActionResult {
  const id = action.type === "attack" ? action.attackerId : action.unitId;
  const unit = state.units[id];
  requireRule(!Object.keys(evaluateObjective(state)).length, "The battle is finished");
  requireRule(unit && canControl(unit) && unit.faction === state.phase, "This unit cannot act in this phase");
  requireRule(!state.activation || state.activation.unitId === id, "Finish or cancel the active unit first");
  requireRule(!state.fogOfWar, "Fog collision behavior is not yet validated");
  requireRule(!state.activation?.canto || ["move", "cancel", "wait"].includes(action.type), "Only movement or Wait is available during Canto");
  const alliedTarget = (targetId: string, adjacent = true) => {
    const target = state.units[targetId];
    requireRule(target && target.id !== id && isOnMap(target) && !isEnemy(unit, target) && target.faction !== "neutral", "Invalid allied target");
    requireRule(!adjacent || distance(unit.position, target.position) === 1, "Target is not adjacent");
    return target;
  };
  const activation = () => state.activation ??= { unitId: id, origin: { ...unit.position }, movementSpent: 0, committed: false };
  switch (action.type) {
    case "move": {
      const tile = reachableTiles(state, id).get(positionKey(action.to));
      requireRule(tile?.canStop, "Destination is not reachable");
      activation().movementSpent += tile.cost;
      unit.position = { ...action.to };
      break;
    }
    case "cancel": {
      if (state.activation?.canto) {
        unit.position = { ...state.activation.canto.origin };
        state.activation.movementSpent = state.activation.canto.movementSpent;
        break;
      }
      requireRule(!state.activation?.committed, "This action has already been committed");
      if (state.activation) unit.position = { ...state.activation.origin };
      state.activation = undefined;
      break;
    }
    case "finish-command":
      requireRule(state.activation?.committed, "No committed command to finish");
      finishNoncombatAction(state, id);
      break;
    case "equip": {
      requireRule(canUseItem(state, id, action.itemInstanceId) && getItemDefinition(state, action.itemInstanceId).itemType === "weapon", "Weapon cannot be equipped");
      unit.inventory = [action.itemInstanceId, ...unit.inventory.filter((item) => item !== action.itemInstanceId)];
      unit.equippedItemId = action.itemInstanceId;
      break;
    }
    case "wait":
      endTurn(state, id);
      break;
    case "attack": {
      const target = state.units[action.defenderId];
      requireRule(target && isOnMap(target) && isEnemy(unit, target) && !target.hidden, "Invalid enemy target");
      requireRule(forecastCombat(state, id, target.id).attacker.canCounter, "Target is outside weapon range");
      requireRule(!unit.rescuedUnitId && !target.rescuedUnitId, "Carrier combat awaits passenger-death validation");
      const random = action.randomNumbers ? makeFixedRandom(action.randomNumbers) : undefined;
      let result: ReturnType<typeof resolveCombat>;
      if (effects) {
        const detailed = resolveCombatDetailed(state, id, target.id, random);
        weaponAvailability?.push(...detailed.weaponAvailability);
        effects.push(...detailed.strikeFacts.map(strike => ({ kind: "combat-strike" as const, strike })));
        result = detailed;
      } else result = resolveCombat(state, id, target.id, random);
      for (const strike of result.rounds) state.log.push(`${state.units[strike.actorId].name}: ${strike.hit ? `${strike.critical ? "critical, " : ""}${strike.damage} damage` : "miss"} to ${state.units[strike.targetId].name}.`);
      endTurn(state, id);
      return { kind: "combat", rounds: result.rounds };
    }
    case "trade": {
      requireRule(state.activation?.postTakeTrade !== false, "The post-Take exchange was already used");
      // Keep the new Give path inside the same conservative scope as its UI.
      // This is not a source claim that Give forbids Trade. Historical absent
      // markers and the independently observed first post-Take exchange retain
      // their existing behavior.
      requireRule(state.activation?.transferUsed !== true || state.activation.postTakeTrade === true, "A post-Give exchange is not yet validated");
      if (state.activation?.postTakeTrade === true) requireRule(state.activation.committed &&
        !!unit.rescuedUnitId && isOwnCarriedPassenger(state, id, unit.rescuedUnitId), "Invalid post-Take exchange allowance");
      const carried = state.activation?.postTakeTrade === true && isOwnCarriedPassenger(state, id, action.targetId);
      const target = carried ? state.units[action.targetId] : alliedTarget(action.targetId);
      requireRule(canTradeWith(state, id, target.id), "This unit cannot trade with that target");
      requireRule([action.unitSlot, action.targetSlot].every((slot) => Number.isInteger(slot) && slot >= 0 && slot < 5), "Invalid inventory slot");
      requireRule(action.unitSlot <= unit.inventory.length && action.targetSlot <= target.inventory.length, "Invalid empty inventory slot");
      const held = unit.inventory[action.unitSlot];
      const received = target.inventory[action.targetSlot];
      requireRule(held || received, "Both slots are empty");
      const own = [...unit.inventory];
      const other = [...target.inventory];
      own.splice(action.unitSlot, held ? 1 : 0, ...(received ? [received] : []));
      other.splice(action.targetSlot, received ? 1 : 0, ...(held ? [held] : []));
      requireRule(own.length <= 5 && other.length <= 5, "Inventory is full");
      unit.inventory = own;
      target.inventory = other;
      normalizeEquipment(state, id);
      normalizeEquipment(state, target.id);
      if (activation().postTakeTrade === true) activation().postTakeTrade = false;
      activation().committed = true;
      break;
    }
    case "rescue": {
      const target = alliedTarget(action.targetId);
      requireRule(canRescue(state, id, target.id), "This unit cannot carry that ally");
      unit.rescuedUnitId = target.id;
      target.carriedBy = id;
      finishNoncombatAction(state, id);
      break;
    }
    case "give": {
      // Legacy committed activations have no reliable transfer provenance.
      requireRule(!state.activation?.committed && !state.activation?.transferUsed && state.activation?.postTakeTrade === undefined, "Transfer already used or historical command provenance is unknown");
      const receiver = alliedTarget(action.targetId);
      requireRule(canGive(state, id, receiver.id), "This unit cannot give that passenger");
      const passenger = state.units[unit.rescuedUnitId!];
      unit.rescuedUnitId = undefined;
      receiver.rescuedUnitId = passenger.id;
      passenger.carriedBy = receiver.id;
      passenger.position = {...receiver.position};
      passenger.hasActed = true;
      activation().transferUsed = true;
      activation().committed = true;
      break;
    }
    case "take": {
      requireRule(!state.activation?.committed && !state.activation?.transferUsed && state.activation?.postTakeTrade === undefined, "Transfer already used or historical command provenance is unknown");
      const donor = alliedTarget(action.targetId);
      requireRule(canTake(state, id, donor.id), "This unit cannot take that passenger");
      const passenger = state.units[donor.rescuedUnitId!];
      activation().transferUsed = true;
      unit.rescuedUnitId = passenger.id;
      donor.rescuedUnitId = undefined;
      passenger.carriedBy = unit.id;
      // Narrow v2 Take confirmation observations: selection/cancel leave the
      // passenger alone; confirmed transfer relocates and ends the own-phase ally.
      // Other-phase passengers retain the provisional pre-observation behavior.
      if (passenger.faction === state.phase) {
        passenger.position = { ...unit.position };
        passenger.hasActed = true;
        activation().postTakeTrade = true;
      }
      // EXT-TAKE-01/02: the transfer commits but retains ordinary commands.
      // Back uses the existing finish-command path, not Rescue's immediate finish.
      activation().committed = true;
      break;
    }
    case "drop": {
      requireRule(unit.rescuedUnitId, "No carried unit");
      const target = state.units[unit.rescuedUnitId];
      requireRule(distance(unit.position, action.to) === 1 && !unitAt(state, action.to), "Invalid drop destination");
      requireRule(movementCost(state, target, action.to) !== undefined, "Passenger cannot occupy this terrain");
      target.position = { ...action.to };
      target.carriedBy = undefined;
      if (target.faction === state.phase) target.hasActed = true;
      unit.rescuedUnitId = undefined;
      finishNoncombatAction(state, id);
      break;
    }
    case "staff": {
      const target = alliedTarget(action.targetId, false);
      const definition = getItemDefinition(state, action.itemInstanceId);
      requireRule(canUseItem(state, id, action.itemInstanceId) && definition.itemType === "staff" && definition.effect === "heal", "Unsupported or unusable staff");
      requireRule(definition.range.includes(distance(unit.position, target.position)) && target.stats.hp < target.stats.maxHp, "No eligible staff target");
      const hpBefore = target.stats.hp, usesBefore = state.itemInstances[action.itemInstanceId].uses;
      const healed = Math.min(target.stats.maxHp - target.stats.hp, 80, (definition.power ?? 0) + unit.stats.mag);
      target.stats.hp += healed;
      spendItemUse(state, id, action.itemInstanceId);
      weaponAvailability?.push({unitId: id, available: true, itemInstanceId: action.itemInstanceId, itemDefinitionId: definition.id});
      effects?.push({ kind: "staff", actorId: id, targetId: target.id, itemInstanceId: action.itemInstanceId,
        itemDefinitionId: definition.id, effect: "heal", hpBefore, hpAfter: target.stats.hp,
        effectiveHealing: target.stats.hp - hpBefore, usesBefore, usesAfter: state.itemInstances[action.itemInstanceId].uses });
      state.log.push(`${unit.name} healed ${target.name} for ${healed} HP.`);
      endTurn(state, id);
      break;
    }
    case "promote": {
      const request = record(action, "Promotion action");
      fields(request, ['type','unitId','itemInstanceId','ruleId','expectedClassId','expectedOperationSequence','expectedContextToken']);
      const catalog = resolveRuntimeProgressionCatalog(state, context);
      requireRule(catalog.promotion && state.progression, "This catalog does not support promotion");
      requireRule(typeof action.expectedContextToken === 'string' && action.expectedContextToken.length <= MAX_PROMOTION_CONTEXT_TOKEN_BYTES &&
        action.expectedContextToken === promotionContextToken(catalog), "Promotion context changed; reopen the preview");
      const {expectedContextToken: _contextGuard, ...materialRequest} = action;
      const plan = planOrdinaryPromotion({request: materialRequest, actor: unit, progress: state.progression.units[id],
        itemInstances: state.itemInstances, operationSequence: state.progression.operationSequence,
        phase: state.phase, activation: state.activation, fogOfWar: !!state.fogOfWar,
        weather: state.weather ?? 'clear', battleFinished: !!Object.keys(evaluateObjective(state)).length},
      {profile: catalog.profile, categories: catalog.categories, classes: catalog.template.classes,
        itemDefinitions: catalog.template.itemDefinitions, promotion: catalog.promotion});
      state.units[id] = structuredClone(plan.after.actor);
      state.progression.units[id] = structuredClone(plan.after.progress);
      state.itemInstances[action.itemInstanceId] = structuredClone(plan.after.item);
      // Canonical equipment parity, with numeric target ranks already applied.
      normalizeEquipment(state, id);
      requireRule(state.units[id].equippedItemId === plan.after.actor.equippedItemId, "Promotion equipment mismatch");
      endTurn(state, id); // Ordinary promotion is not a Canto-producing item action.
      state.log.push(`${unit.name} promoted to ${state.classes[plan.after.actor.classId].name}.`);
      return {kind: "none", promotionEvents: [{...plan, unitId: id, operationSequence: plan.operationSequence + 1}]};
    }
    case "useItem": {
      const definition = getItemDefinition(state, action.itemInstanceId);
      requireRule(canUseItem(state, id, action.itemInstanceId) && definition.itemType === "item" && definition.effect === "heal", "Unsupported or unusable item");
      requireRule(unit.stats.hp < unit.stats.maxHp, "HP is already full");
      const hpBefore = unit.stats.hp, usesBefore = state.itemInstances[action.itemInstanceId].uses;
      unit.stats.hp = Math.min(unit.stats.maxHp, unit.stats.hp + (definition.power ?? 0));
      spendItemUse(state, id, action.itemInstanceId);
      effects?.push({ kind: "item", actorId: id, targetId: id, itemInstanceId: action.itemInstanceId,
        itemDefinitionId: definition.id, effect: "heal", hpBefore, hpAfter: unit.stats.hp,
        effectiveHealing: unit.stats.hp - hpBefore, usesBefore, usesAfter: state.itemInstances[action.itemInstanceId].uses });
      state.log.push(`${unit.name} used ${definition.name}.`);
      finishNoncombatAction(state, id);
      break;
    }
    case "seize":
      requireRule(state.objective.type === "seize" && id === state.seizeUnitId && distance(unit.position, state.objective.tile) === 0, "Cannot seize this objective");
      state.victoryAchieved = "seize";
      endTurn(state, id);
      return { kind: "objective", victory: "seize" };
  }
  return { kind: "none" };
}

// Resolve on a draft so rejected commands cannot partially mutate a battle.
export function performAction(state: GameState, action: GameAction, context?: ProgressionContext): ActionResult {
  if (state.progression || action.type === "promote") {
    const {result, progressionEvents} = performActionDetailed(state, action, context);
    return {...result, progressionEvents};
  }
  const draft = structuredClone(state);
  const result = applyAction(draft, action);
  Object.assign(state, draft);
  return result;
}

/** Additive successful-transaction facts. The result, draft and RNG commit once;
 * legacy performAction and query APIs retain their public shapes and semantics. */
export function performActionDetailed(state: GameState, action: GameAction, context?: ProgressionContext): { result: ActionResult; facts: ActionFactsV1; progressionEvents: ProgressionEvent[] } {
  const prepared = prepareActionDetailed(state, action, context);
  Object.assign(state, prepared.draft);
  return {result: prepared.result, facts: prepared.facts, progressionEvents: prepared.progressionEvents};
}

/** One detached evaluation path for commit, promotion preview and its dry run. */
function prepareActionDetailed(state: GameState, action: GameAction, context?: ProgressionContext) {
  validateRuntimeProgression(state, context);
  const draft = structuredClone(state);
  const effects: ActionEffectFact[] = [];
  const weaponAvailability: WeaponAvailabilityFact[] = [];
  const result = applyAction(draft, action, effects, weaponAvailability, context);
  const resolverFacts = captureActionFacts(state, draft, action, effects, weaponAvailability);
  const progressionEvents = applyRuntimeProgression(draft, resolverFacts, context);
  // Award adapters need pre-growth resolver facts; callers receive facts about
  // the complete committed transaction. Strike effects remain resolver-exact.
  const facts = draft.progression ? captureActionFacts(state, draft, action, effects, weaponAvailability) : resolverFacts;
  if (action.type === 'promote') requireRule(draft.rngState === state.rngState &&
    draft.progression!.operationSequence === state.progression!.operationSequence + 1 && progressionEvents.length === 0,
    "Promotion changed RNG or progression unexpectedly");
  return { draft, result, facts, progressionEvents };
}

/** Recomputes from current state and trusted context, never a cached preview. */
export function previewPromotion(state: GameState, action: PromoteRequest, context?: ProgressionContext): PromotionPreview {
  const {result} = prepareActionDetailed(state, action, context);
  const event = result.promotionEvents![0];
  return structuredClone({request: action, ruleId: event.ruleId,
    operationSequence: action.expectedOperationSequence, before: event.before, after: event.after, finalization: event.finalization});
}
export function promotionOptions(state: GameState, unitId: string, context?: ProgressionContext): PromotionPreview[] {
  if (!state.progression || !state.units[unitId]) return [];
  try {
    validateRuntimeProgression(state, context);
    const catalog = resolveRuntimeProgressionCatalog(state, context);
    if (!catalog.promotion) return [];
    const actor = state.units[unitId], options: PromotionPreview[] = [];
    for (const [ruleId, rule] of Object.entries(catalog.promotion.rules)) {
      const itemInstanceId = actor.inventory[0];
      if (rule.fromClassId !== actor.classId || !itemInstanceId) continue;
      const action: PromoteRequest = {type: 'promote', unitId, itemInstanceId, ruleId,
        expectedClassId: actor.classId, expectedOperationSequence: state.progression.operationSequence, expectedContextToken: promotionContextToken(catalog)};
      try { options.push(previewPromotion(state, action, context)); } catch { /* Unavailable, no state mutation. */ }
    }
    return options;
  } catch { return []; }
}
export function actionError(state: GameState, action: GameAction, context?: ProgressionContext): string | undefined {
  try {
    if (action.type === 'promote') prepareActionDetailed(state, action, context);
    else applyAction(structuredClone(state), action);
  }
  catch (error) { return error instanceof Error ? error.message : String(error); }
  return undefined;
}
