import { actionError, type GameAction } from "./actions";
import type { GameState, Position, Unit } from "./types";
import { forecastCombat } from "./combat";
import { reachableTiles } from "./movement";
import { distance, getEquippedWeapon, isOnMap, isEnemy } from "./stats";

function liveEnemiesOf(state: GameState, actor: Unit): Unit[] {
  return Object.values(state.units).filter((candidate) => isOnMap(candidate) && !candidate.hidden && isEnemy(actor, candidate));
}

function bestAttack(state: GameState, actor: Unit): GameAction | undefined {
  const weapon = getEquippedWeapon(state, actor.id);
  if (!weapon) {
    return undefined;
  }

  let best: { target: Unit; damage: number; hp: number } | undefined;
  for (const target of liveEnemiesOf(state, actor)) {
    if (!weapon.range.includes(distance(actor.position, target.position))) {
      continue;
    }
    if (actionError(state, { type: "attack", attackerId: actor.id, defenderId: target.id })) continue;

    const forecast = forecastCombat(state, actor.id, target.id);
    const score = forecast.attacker.damage;
    if (!best || score > best.damage || (score === best.damage && target.stats.hp < best.hp)) {
      best = { target, damage: score, hp: target.stats.hp };
    }
  }

  return best ? { type: "attack", attackerId: actor.id, defenderId: best.target.id } : undefined;
}

function nearestTarget(state: GameState, actor: Unit): Unit | undefined {
  return liveEnemiesOf(state, actor).sort(
    (a, b) => distance(actor.position, a.position) - distance(actor.position, b.position) || a.id.localeCompare(b.id)
  )[0];
}

function moveToward(state: GameState, actor: Unit, target: Position): GameAction {
  let best = actor.position;
  let bestDistance = distance(actor.position, target);
  let bestCost = Number.POSITIVE_INFINITY;

  for (const tile of reachableTiles(state, actor.id).values()) {
    const candidateDistance = distance(tile.position, target);
    if (candidateDistance < bestDistance || (candidateDistance === bestDistance && tile.cost < bestCost)) {
      best = tile.position;
      bestDistance = candidateDistance;
      bestCost = tile.cost;
    }
  }

  return { type: "move", unitId: actor.id, to: best };
}

export function chooseAiAction(state: GameState, unitId: string): GameAction {
  const actor = state.units[unitId];
  const profile = actor.ai?.profile ?? "stationary";

  if (profile === "recovery") throw new Error("Recovery AI has not been validated");

  const attack = bestAttack(state, actor);
  if (attack) {
    return attack;
  }

  if (profile === "aggressive") {
    const target = nearestTarget(state, actor);
    if (target) {
      return moveToward(state, actor, target.position);
    }
  }

  return { type: "wait", unitId };
}
