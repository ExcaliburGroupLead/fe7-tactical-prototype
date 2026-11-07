import { applyBattleAction, previewCombat, reachableTiles } from "../../src/got-pov/battle";
import { commitActivationWithEvents, endPlayerPhaseWithEvents, runEnemyTurnWithEvents, startEncounter, type ActivationCommand } from "../../src/got-pov/campaign";
import { getEncounter, playerIds } from "../../src/got-pov/catalog";
import type { BattleEvent, BattleState, PlayerId, Point, PovState } from "../../src/got-pov/types";
import { makeFixedRandom, twoRnSuccessRate } from "../../src/rules/random";
import type { StrikeForecast } from "../../src/rules/combat";

export interface Fe7PlannedAction { id: PlayerId; to: Point; command: ActivationCommand }
export interface Fe7TrialRun { state: PovState; plan: Fe7PlannedAction[]; events: BattleEvent[] }
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const hitRates = new Map<number, number>();

/** Enumerate the original 2RN predicate, not a replacement accuracy formula. */
function hitRate(displayedHit: number): number {
  if (!hitRates.has(displayedHit)) {
    let hits = 0;
    for (let first = 0; first < 100; first++) for (let second = 0; second < 100; second++) {
      if (twoRnSuccessRate(displayedHit, makeFixedRandom([first, second]))) hits++;
    }
    hitRates.set(displayedHit, hits / 10000);
  }
  return hitRates.get(displayedHit)!;
}

/** A ranking heuristic only. It is never presented as a guaranteed outcome. */
function damageScore(side: StrikeForecast, hp: number): number {
  const normal = Math.min(hp, side.damage);
  const critical = Math.min(hp, side.damage * 3);
  return Math.min(hp, side.attackCount * hitRate(side.hit) * (normal + (critical - normal) * side.crit / 100));
}

function routeDistance(state: BattleState, from: Point, goal: Point): number {
  const map = getEncounter(state.encounterId);
  const queue = [{ point: from, cost: 0 }], visited = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!, key = `${current.point.x},${current.point.y}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (distance(current.point, goal) === 0) return current.cost;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const point = { x: current.point.x + dx, y: current.point.y + dy };
      const terrain = map.tiles[point.y]?.[point.x];
      if (terrain && terrain !== "wall") queue.push({ point, cost: current.cost + (terrain === "forest" ? 2 : 1) });
    }
  }
  return 999;
}

/**
 * A test player, not game AI. It reads legal destinations and original-engine
 * forecasts, never examines RNG state or tries candidate attack resolutions.
 * Outcomes are accepted from the ordinary commit API, including misses/crits.
 */
export function deriveFe7Trial(source: PovState): Fe7TrialRun {
  let state = source.screen === "briefing" ? startEncounter(source) : structuredClone(source);
  if (state.battle.combatModel !== "fe7") throw new Error("The restored-rules planner requires FE7 combat");
  const plan: Fe7PlannedAction[] = [], events: BattleEvent[] = [];
  for (let safety = 0; state.screen === "battle" && safety < 100; safety++) {
    if (state.battle.phase === "enemy") {
      const transition = runEnemyTurnWithEvents(state);
      state = transition.state; events.push(...transition.events); continue;
    }
    let acted = false;
    for (const id of playerIds) {
      if (state.screen !== "battle" || state.battle.phase !== "player") break;
      const actor = state.battle.units.find(unit => unit.id === id)!;
      if (!actor.hp || actor.acted) continue;
      const enemies = state.battle.units.filter(unit => unit.team === "enemy" && unit.hp > 0);
      const objective = getEncounter(state.battle.encounterId).objective;
      const candidates: Array<{ action: Fe7PlannedAction; score: number }> = [];
      for (const to of reachableTiles(state.battle, id)) {
        const projected = distance(actor.position, to) ? applyBattleAction(state.battle, { type: "move", unitId: id, to }).state : state.battle;
        const guard = projected.units.find(unit => unit.id === "guard")!;
        const goal = id === "medic" && guard.hp > 0 && enemies.length ? guard.position : enemies.length ? enemies.reduce((best, unit) => routeDistance(state.battle, to, unit.position) < routeDistance(state.battle, to, best.position) ? unit : best).position : objective;
        const proximity = -routeDistance(state.battle, to, goal);
        const commands: Array<{ command: ActivationCommand; score: number; likelyTarget?: string; defeatWeight?: number }> = [{ command: { type: "wait", unitId: id }, score: proximity * 3 }];
        for (const target of enemies) {
          try {
            const forecast = previewCombat(projected, id, target.id);
            if (forecast.model !== "fe7") throw new Error("Unexpected combat model");
            const damage = damageScore(forecast.attacker, target.hp);
            const recoil = damageScore(forecast.defender, actor.hp);
            const defeatWeight = forecast.attacker.damage * forecast.attacker.attackCount >= target.hp ? hitRate(forecast.attacker.hit) : 0;
            commands.push({ command: { type: "attack", unitId: id, targetId: target.id }, score: 100 + damage * 12 - recoil * 15 + defeatWeight * 200, likelyTarget: target.id, defeatWeight });
          } catch { /* Only in-range equipped attackers can form a forecast. */ }
        }
        for (const ally of projected.units.filter(unit => unit.team === "player" && unit.id !== id && unit.hp > 0 && unit.hp < unit.maxHp)) {
          try {
            applyBattleAction(projected, { type: "heal", unitId: id, targetId: ally.id });
            commands.push({ command: { type: "heal", unitId: id, targetId: ally.id }, score: 60 + Math.min(actor.healingPower, ally.maxHp - ally.hp) * 16 });
          } catch { /* Care must be adjacent, effective and have supplies. */ }
        }
        if (!state.battle.objectiveSecured && distance(to, objective) <= 1) commands.push({ command: { type: "interact", unitId: id }, score: enemies.length ? 15 : 500 });
        const threatState = structuredClone(projected);
        threatState.phase = "enemy";
        for (const unit of threatState.units) { unit.acted = false; unit.moved = false; }
        const threats = enemies.map(enemy => {
          let damage = 0;
          for (const point of enemy.id === "foe-leader" ? [enemy.position] : reachableTiles(threatState, enemy.id)) {
            if (distance(point, to) < enemy.minRange || distance(point, to) > enemy.maxRange) continue;
            const at = structuredClone(threatState);
            at.units.find(unit => unit.id === enemy.id)!.position = point;
            try {
              const forecast = previewCombat(at, enemy.id, id);
              if (forecast.model === "fe7") damage = Math.max(damage, damageScore(forecast.attacker, actor.hp));
            } catch { /* A blocked or invalid enemy destination is not a threat. */ }
          }
          return { id: enemy.id, damage };
        });
        for (const { command, score, likelyTarget, defeatWeight = 0 } of commands) {
          const incoming = threats.reduce((total, threat) => total + threat.damage * (threat.id === likelyTarget ? 1 - defeatWeight : 1), 0);
          candidates.push({ action: { id, to, command }, score: score + proximity * .01 - incoming * 12 - (incoming >= actor.hp ? 1000 : 0) });
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      const choice = candidates[0];
      if (!choice) continue;
      const transition = commitActivationWithEvents(state, id, choice.action.to, choice.action.command);
      state = transition.state; events.push(...transition.events);
      plan.push(choice.action); acted = true;
    }
    if (!acted && state.screen === "battle" && state.battle.phase === "player") {
      const transition = endPlayerPhaseWithEvents(state);
      state = transition.state; events.push(...transition.events);
    }
  }
  return { state, plan, events };
}
