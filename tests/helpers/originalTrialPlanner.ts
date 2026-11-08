import type { ProgressionContext } from "../../src/rules/progression/runtime";
import { BattleController } from "../../src/battleController";
import { actionError, performAction } from "../../src/rules/actions";
import { forecastCombat } from "../../src/rules/combat";
import { reachableTiles } from "../../src/rules/movement";
import { evaluateObjective } from "../../src/rules/objectives";
import { availableUnits } from "../../src/rules/phases";
import { canUseItem, distance, getEquippedWeapon, getItemDefinition, isOnMap } from "../../src/rules/stats";
import type { GameState, Position } from "../../src/rules/types";

export type OriginalPlannedAction =
  | { type: "attack" | "staff"; itemId: string; targetId: string }
  | { type: "wait" | "seize" };
export interface OriginalPlannedOrder { unitId: string; to: Position; action: OriginalPlannedAction }
export interface OriginalTrialPlan { stageIndex: number; orders: readonly OriginalPlannedOrder[] }

/** The same controller input sequence is used by engine and browser plans. */
export function executeOriginalOrder(controller: BattleController, order: OriginalPlannedOrder) {
  const unit = controller.state.units[order.unitId];
  controller.clickTile(unit.position);
  if (controller.mode !== "move") throw new Error(`Cannot select ${order.unitId}`);
  controller.clickTile(order.to);
  if (order.action.type === "attack" || order.action.type === "staff") {
    controller.chooseWeapon(order.action.itemId);
    controller.clickTile(controller.state.units[order.action.targetId].position);
    if (order.action.type === "attack") controller.confirmCombat();
  } else controller.execute({ type: order.action.type, unitId: order.unitId });
}

/** Deterministic decision order, not deterministic combat. No RNG is inspected,
 * changed, rerolled or used to choose a move. Original forecasts rank choices;
 * only the original BattleController resolves the selected action and enemy AI. */
export function deriveOriginalTrial(initial: GameState, context?: ProgressionContext) {
  const controller = new BattleController(() => structuredClone(initial), context);
  const orders: OriginalPlannedOrder[] = [];
  const snapshots: GameState[] = [];
  for (let safety = 0; !controller.finished && safety < 150; safety++) {
    if (controller.state.phase !== "player") { controller.enemyStep(); continue; }
    const state = controller.state;
    const actors = availableUnits(state);
    // A legal support action can happen before the injured unit moves away.
    actors.sort((a, b) => (a.id === "cleric" ? -1 : b.id === "cleric" ? 1 : 0));
    const actor = actors[0];
    if (!actor) { controller.endPhase(); continue; }
    const enemies = Object.values(state.units).filter(unit => unit.faction === "enemy" && isOnMap(unit));
    const allies = Object.values(state.units).filter(unit => unit.faction === "player" && isOnMap(unit));
    const candidates: Array<{ order: OriginalPlannedOrder; score: number }> = [];
    for (const { position: to, cost } of reachableTiles(state, actor.id).values()) {
      const projected = structuredClone(state);
      performAction(projected, { type: "move", unitId: actor.id, to }, context);
      const nearest = enemies.reduce((best, enemy) => Math.min(best, distance(to, enemy.position)), 100);
      const healingItems = actor.inventory.filter(id => canUseItem(state, actor.id, id) && getItemDefinition(state, id).itemType === "staff");
      const goal = state.objective.type === "seize" ? state.objective.tile : state.objective.type === "defeat-boss" ? state.units[state.objective.bossId].position : enemies[0]?.position ?? actor.position;
      const proximity = healingItems.length && allies.some(ally => ally.stats.hp < ally.stats.maxHp)
        ? Math.min(...allies.filter(ally => ally.stats.hp < ally.stats.maxHp).map(ally => distance(to, ally.position))) : enemies.length ? nearest : distance(to, goal);
      const threatened = enemies.reduce((total, enemy) => {
        const weapon = getEquippedWeapon(projected, enemy.id);
        if (!weapon) return total;
        const threat = structuredClone(projected);
        threat.units[enemy.id].hasActed = false;
        threat.activation = undefined;
        const origins = enemy.ai?.profile === "aggressive" ? [...reachableTiles(threat, enemy.id).values()].map(tile => tile.position) : [enemy.position];
        let damage = 0;
        for (const point of origins) {
          if (!weapon.range.includes(distance(point, to))) continue;
          threat.units[enemy.id].position = point;
          const forecast = forecastCombat(threat, enemy.id, actor.id);
          damage = Math.max(damage, forecast.attacker.damage * forecast.attacker.attackCount);
        }
        return total + damage;
      }, 0);
      const hazard = threatened * (actor.id === "lord" || healingItems.length ? 15 : 7) + (threatened >= actor.stats.hp ? 1000 : 0);
      const base = -proximity * 8 - cost * .01 - hazard;
      candidates.push({ order: { unitId: actor.id, to, action: { type: "wait" } }, score: base });
      if (!actionError(projected, { type: "seize", unitId: actor.id })) candidates.push({ order: { unitId: actor.id, to, action: { type: "seize" } }, score: 2000 });
      for (const itemId of actor.inventory) {
        if (!canUseItem(projected, actor.id, itemId)) continue;
        const item = getItemDefinition(projected, itemId);
        if (item.itemType === "staff") for (const target of allies) {
          if (actionError(projected, { type: "staff", unitId: actor.id, targetId: target.id, itemInstanceId: itemId })) continue;
          const heal = Math.min(target.stats.maxHp - target.stats.hp, (item.power ?? 0) + actor.stats.mag);
          candidates.push({ order: { unitId: actor.id, to, action: { type: "staff", itemId, targetId: target.id } }, score: 100 + heal * 30 + base });
        }
        if (item.itemType !== "weapon") continue;
        const equipped = structuredClone(projected);
        performAction(equipped, { type: "equip", unitId: actor.id, itemInstanceId: itemId }, context);
        for (const target of enemies) {
          if (actionError(equipped, { type: "attack", attackerId: actor.id, defenderId: target.id })) continue;
          const forecast = forecastCombat(equipped, actor.id, target.id);
          // Displayed hit is a reliability ranking only, not a replacement
          // 2RN formula or a promised outcome. Crit is not treated as certain.
          const damage = Math.min(target.stats.hp, forecast.attacker.damage * forecast.attacker.attackCount);
          const retaliation = Math.min(actor.stats.hp, forecast.defender.damage * forecast.defender.attackCount);
          const lethal = damage >= target.stats.hp ? 180 : 0;
          // Protect a unit from the normal counter plus the next enemy phase.
          // This is a cautious player choice, never a modified combat rule.
          const survivalPenalty = retaliation + threatened >= actor.stats.hp ? 2000 : 0;
          const score = 150 + damage * 15 + forecast.attacker.hit + lethal - retaliation * 12 + base - survivalPenalty;
          candidates.push({ order: { unitId: actor.id, to, action: { type: "attack", itemId, targetId: target.id } }, score });
        }
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    if (!candidates[0]) throw new Error(`No legal order for ${actor.id}`);
    const order = candidates[0].order;
    executeOriginalOrder(controller, order);
    orders.push(order); snapshots.push(structuredClone(controller.state));
  }
  return { state: controller.state, outcome: evaluateObjective(controller.state), orders, snapshots };
}
