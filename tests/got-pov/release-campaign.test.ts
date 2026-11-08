import { describe, expect, test } from "vitest";
import { writeFileSync } from "node:fs";
import { applyBattleAction, exchangeForecast, reachableTiles } from "../../src/got-pov/battle";
import { advanceEncounter, commitActivation, createPovState, endPlayerPhase, promoteMember, runEnemyTurn, startEncounter, type ActivationCommand } from "../../src/got-pov/campaign";
import { getEncounter, playerIds, POV_RELEASE_SAVE_KEY } from "../../src/got-pov/catalog";
import { loadSave, saveGame, type SaveStorage } from "../../src/got-pov/persistence";
import type { PlayerId, Point, PovState } from "../../src/got-pov/types";

type PlannedAction = { id: PlayerId; to: Point; command: ActivationCommand };
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function routeDistance(state: PovState, from: Point, goal: Point): number {
  const map = getEncounter(state.battle.encounterId);
  const queue = [{ point: from, cost: 0 }];
  const visited = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift()!;
    const key = `${current.point.x},${current.point.y}`;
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

/** A deterministic test player uses only public legal command/forecast APIs. */
function playReleaseArena(source: PovState): { state: PovState; plan: PlannedAction[] } {
  let state = startEncounter(source);
  const plan: PlannedAction[] = [];
  for (let safety = 0; state.screen === "battle" && safety < 80; safety++) {
    if (state.battle.phase === "enemy") { state = runEnemyTurn(state); continue; }
    let acted = false;
    for (const id of playerIds) {
      if (state.screen !== "battle" || state.battle.phase !== "player") break;
      const actor = state.battle.units.find(unit => unit.id === id)!;
      if (!actor.hp || actor.acted) continue;
      const enemies = state.battle.units.filter(unit => unit.team === "enemy" && unit.hp > 0);
      const objective = getEncounter(state.battle.encounterId).objective;
      const enemyProjection = structuredClone(state.battle);
      enemyProjection.phase = "enemy";
      for (const enemy of enemyProjection.units) { enemy.moved = false; enemy.acted = false; }
      const threats = enemies.map(enemy => ({ enemy, points: enemy.id === "foe-leader" ? [enemy.position] : reachableTiles(enemyProjection, enemy.id) }));
      const candidates: Array<{ action: PlannedAction; score: number }> = [];
      for (const to of reachableTiles(state.battle, id)) {
        const projected = distance(actor.position, to) ? applyBattleAction(state.battle, { type: "move", unitId: id, to }).state : state.battle;
        const guard = projected.units.find(unit => unit.id === "guard")!;
        const goal = id === "medic" && guard.hp > 0 && enemies.length ? guard.position : enemies.length ? enemies.reduce((best, unit) => routeDistance(state, to, unit.position) < routeDistance(state, to, best.position) ? unit : best).position : objective;
        const proximity = -routeDistance(state, to, goal);
        const commands: Array<{ command: ActivationCommand; score: number }> = [{ command: { type: "wait", unitId: id }, score: proximity * 3 }];
        for (const target of enemies) {
          try {
            const forecast = exchangeForecast(projected, id, target.id);
            const damage = target.hp - forecast.targetHpAfter;
            const recoil = actor.hp - forecast.attackerHpAfter;
            commands.push({ command: { type: "attack", unitId: id, targetId: target.id }, score: 100 + damage * 12 - recoil * 15 + (forecast.targetHpAfter === 0 ? 200 : 0) });
          } catch { /* An out-of-range enemy is not a legal target. */ }
        }
        for (const ally of projected.units.filter(unit => unit.team === "player" && unit.id !== id && unit.hp > 0 && unit.hp < unit.maxHp)) {
          try {
            applyBattleAction(projected, { type: "heal", unitId: id, targetId: ally.id });
            commands.push({ command: { type: "heal", unitId: id, targetId: ally.id }, score: 60 + Math.min(actor.healingPower, ally.maxHp - ally.hp) * 16 });
          } catch { /* Only effective adjacent care is legal. */ }
        }
        if (!state.battle.objectiveSecured && distance(to, objective) <= 1) commands.push({ command: { type: "interact", unitId: id }, score: enemies.length ? 15 : 500 });
        for (const { command, score } of commands) {
          const killed = command.type === "attack" && exchangeForecast(projected, id, command.targetId).targetHpAfter === 0 ? command.targetId : undefined;
          const incoming = threats.filter(({ enemy, points }) => enemy.id !== killed && points.some(point => distance(point, to) >= enemy.minRange && distance(point, to) <= enemy.maxRange)).reduce((total, { enemy }) => total + Math.max(1, enemy.power - actor.guard), 0);
          const deathPenalty = incoming >= actor.hp ? 1000 : 0;
          candidates.push({ action: { id, to, command }, score: score + proximity * .01 - incoming * 12 - deathPenalty });
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      const choice = candidates[0];
      if (!choice) continue;
      state = commitActivation(state, id, choice.action.to, choice.action.command);
      plan.push(choice.action); acted = true;
    }
    if (!acted && state.screen === "battle" && state.battle.phase === "player") state = endPlayerPhase(state);
  }
  return { state, plan };
}

describe("release campaign legal play", () => {
  test.each([{ mode: "fixed", promote: true }, { mode: "fixed", promote: false }, { mode: "seeded-random", promote: false }] as const)("all three arenas remain winnable with $mode growth, promotion=$promote", ({ mode, promote }) => {
    let state = createPovState(mode, "exchange");
    const snapshots: Array<{ stage: string; plan: PlannedAction[]; start: PovState; end: PovState }> = [];
    for (let stage = 0; stage < 3; stage++) {
      const start = structuredClone(state);
      const result = playReleaseArena(state);
      expect(result.state.battle.outcome, JSON.stringify({ stage, plan: result.plan, units: result.state.battle.units }, null, 2)).toBe("victory");
      expect(result.state.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp > 0), JSON.stringify({ stage, plan: result.plan, units: result.state.battle.units }, null, 2)).toBe(true);
      const map = new Map<string, string>();
      const storage: SaveStorage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); }, removeItem: key => { map.delete(key); } };
      expect(saveGame(storage, result.state, POV_RELEASE_SAVE_KEY)).toEqual({ ok: true });
      expect(loadSave(storage, POV_RELEASE_SAVE_KEY)).toEqual({ status: "valid", state: result.state });
      state = result.state;
      if (promote && stage === 0) for (const [id, classId] of [["guard", "veteran-soldier"], ["bow", "marksman"], ["medic", "veteran-medic"]] as const) state = promoteMember(state, id, classId);
      snapshots.push({ stage: state.battle.encounterId, plan: result.plan, start, end: structuredClone(state) });
      if (stage < 2) state = advanceEncounter(state);
    }
    if (mode === "fixed" && promote && process.env.GOT_CAPTURE_PLANS) writeFileSync(process.env.GOT_CAPTURE_PLANS, JSON.stringify(snapshots, null, 2));
  });
});
