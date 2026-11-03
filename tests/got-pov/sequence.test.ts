import { describe, expect, test } from "vitest";
import { applyBattleAction, attackForecast, reachableTiles } from "../../src/got-pov/battle";
import { advanceEncounter, commitActivation, createPovState, endPlayerPhase, promoteMember, retryEncounter, runEnemyTurn, startEncounter, type ActivationCommand } from "../../src/got-pov/campaign";
import { createBattleUnits, encounter, encounters, getEncounter, nextEncounterDefinition, playerIds, POV_CAMPAIGN_CONTENT, POV_CONTENT, POV_SAVE_KEY } from "../../src/got-pov/catalog";
import { loadSave, saveGame, validatePovState, type SaveStorage } from "../../src/got-pov/persistence";
import { accrueRewards, applyMissionRewards } from "../../src/got-pov/rewards";
import type { GrowthMode } from "../../src/gameplay-lab/growth";
import type { BattleEvent, PlayerId, Point, PovState } from "../../src/got-pov/types";

/** A terminal fixture isolates campaign/save contracts; legal play is below. */
function victoryFixture(source: PovState): PovState {
  const state = structuredClone(source);
  state.screen = "results";
  state.battle.outcome = "victory";
  state.battle.objectiveSecured = true;
  for (const unit of state.battle.units) if (unit.team === "enemy") unit.hp = 0;
  const event: BattleEvent = { id: `${state.battle.instanceId}:${++state.battle.eventSequence}`, kind: "victory", text: "Fixture victory." };
  state.rewards = accrueRewards(state.rewards, [event]);
  const result = applyMissionRewards(state.party, state.rewards, "victory");
  state.party = result.party; state.rewards = result.ledger;
  validatePovState(state);
  return state;
}

function promotedFirstVictory(mode: GrowthMode = "fixed", promote = true): PovState {
  let state = victoryFixture(createPovState(mode));
  if (promote) for (const [id, classId] of [["guard", "veteran-soldier"], ["bow", "marksman"], ["medic", "veteran-medic"]] as const) state = promoteMember(state, id, classId);
  return state;
}

class MemoryStorage implements SaveStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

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
function playArena(source: PovState): { state: PovState; plan: PlannedAction[] } {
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
            const forecast = attackForecast(projected, id, target.id);
            commands.push({ command: { type: "attack", unitId: id, targetId: target.id }, score: 100 + forecast.damage * 12 + (forecast.targetHpAfter === 0 ? 200 : 0) });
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
          const killed = command.type === "attack" && attackForecast(projected, id, command.targetId).targetHpAfter === 0 ? command.targetId : undefined;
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

describe("three-encounter campaign sequence", () => {
  test("catalog has three distinct traversable arenas and a terminal final stage", () => {
    expect(encounters.map(entry => entry.id)).toEqual(["signal-drill", "ridge-patrol", "beacon-road"]);
    expect(new Set(encounters.map(entry => JSON.stringify(entry.tiles))).size).toBe(3);
    expect(encounter).toBe(encounters[0]);
    expect(nextEncounterDefinition(encounter.id)).toBe(encounters[1]);
    expect(nextEncounterDefinition(encounters[2].id)).toBeUndefined();
    expect(() => getEncounter("missing-stage")).toThrow();
    for (const definition of encounters) {
      expect(definition.tiles.every(row => row.length === definition.width)).toBe(true);
      expect(definition.tiles[definition.objective.y][definition.objective.x]).not.toBe("wall");
    }
  });

  test("continue requires committed victory and advances exactly once to a fresh briefing", () => {
    expect(() => advanceEncounter(createPovState())).toThrow();
    expect(() => advanceEncounter(startEncounter(createPovState()))).toThrow();
    const won = promotedFirstVictory();
    const before = structuredClone(won);
    const next = advanceEncounter(won);
    expect(next.screen).toBe("briefing");
    expect(next.battle.encounterId).toBe("ridge-patrol");
    expect(next.contentVersion).toBe(POV_CAMPAIGN_CONTENT);
    expect(next.party).toEqual(before.party);
    expect(next.checkpoint.party).toEqual(before.party);
    expect(next.checkpoint.party).not.toBe(next.party);
    expect(next.battle.units).toEqual(createBattleUnits(next.party, next.growthMode, "ridge-patrol"));
    expect(next.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp === unit.maxHp && !unit.acted && !unit.moved)).toBe(true);
    expect(next.battle.units.find(unit => unit.id === "medic")!.healingCharges).toBe(3);
    expect(next.rewards.processedEventIds).toEqual([]);
    expect(next.rewards.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
    expect(() => advanceEncounter(next)).toThrow();
    expect(won).toEqual(before);
  });

  test("later-stage retry discards only the current attempt, retaining earlier XP and promotions", () => {
    const prior = promotedFirstVictory();
    const next = advanceEncounter(prior);
    const won = victoryFixture(startEncounter(next));
    expect(won.party.guard.progression.xp).toBeGreaterThan(prior.party.guard.progression.xp);
    const replayed = retryEncounter(won);
    expect(replayed.screen).toBe("battle");
    expect(replayed.battle.encounterId).toBe("ridge-patrol");
    expect(replayed.party).toEqual(prior.party);
    expect(replayed.checkpoint).toEqual(next.checkpoint);
    expect(replayed.party.guard.progression.classId).toBe("veteran-soldier");
    expect(replayed.battle.eventSequence).toBe(0);
  });

  test("a later defeat cannot continue and Retry restores temporary knockouts without erasing earlier earnings", () => {
    const prior = promotedFirstVictory();
    const defeated = startEncounter(advanceEncounter(prior));
    for (const unit of defeated.battle.units) if (unit.team === "player") unit.hp = 0;
    defeated.screen = "results";
    defeated.battle.outcome = "defeat";
    const event: BattleEvent = { id: `${defeated.battle.instanceId}:${++defeated.battle.eventSequence}`, kind: "defeat", text: "Fixture company knockout." };
    defeated.rewards = accrueRewards(defeated.rewards, [event]);
    validatePovState(defeated);
    expect(() => advanceEncounter(defeated)).toThrow();
    const retry = retryEncounter(defeated);
    expect(retry.party).toEqual(prior.party);
    expect(retry.battle.encounterId).toBe("ridge-patrol");
    expect(retry.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp === unit.maxHp)).toBe(true);
    expect(retry.rewards.applied).toBe(false);
  });

  test("the final stage closes the sequence and cannot duplicate XP through Continue", () => {
    const second = victoryFixture(advanceEncounter(promotedFirstVictory()));
    const third = victoryFixture(advanceEncounter(second));
    const before = structuredClone(third);
    expect(third.battle.encounterId).toBe("beacon-road");
    expect(() => advanceEncounter(third)).toThrow(/complete/i);
    expect(third).toEqual(before);
    expect(retryEncounter(third).party).toEqual(second.party);
  });

  test("old first-encounter saves round-trip unchanged without migrations or inferred completion", () => {
    const storage = new MemoryStorage();
    const old = createPovState();
    expect(old.contentVersion).toBe(POV_CONTENT);
    const raw = JSON.stringify(old);
    storage.values.set(POV_SAVE_KEY, raw);
    expect(loadSave(storage)).toEqual({ status: "valid", state: old });
    expect(storage.values.get(POV_SAVE_KEY)).toBe(raw);
    expect(() => advanceEncounter(old)).toThrow();
  });

  test("each later briefing, pending enemy phase and result reloads without replaying rewards", () => {
    const storage = new MemoryStorage();
    let prior = promotedFirstVictory();
    for (let stage = 1; stage < 3; stage++) {
      const briefing = advanceEncounter(prior);
      const pending = endPlayerPhase(startEncounter(briefing));
      const resumed = runEnemyTurn(pending);
      const result = victoryFixture(resumed);
      for (const state of [briefing, pending, resumed, result]) {
        expect(saveGame(storage, state)).toEqual({ ok: true });
        expect(loadSave(storage)).toEqual({ status: "valid", state });
      }
      prior = result;
    }
  });

  test("cross-stage content, identities, templates and reward IDs are rejected read-only", () => {
    const storage = new MemoryStorage();
    const valid = endPlayerPhase(startEncounter(advanceEncounter(promotedFirstVictory())));
    const mutations: Array<(state: PovState) => void> = [
      state => { state.contentVersion = POV_CONTENT; },
      state => { state.battle.encounterId = "beacon-road"; },
      state => { state.battle.instanceId = "signal-drill:1"; },
      state => { state.rewards.processedEventIds = ["signal-drill:1:1"]; },
      state => { state.battle.units.find(unit => unit.id === "foe-scout")!.power = 10; },
      state => { state.checkpoint.party.guard.progression.xp -= 100; }
    ];
    for (const mutate of mutations) {
      const malformed = structuredClone(valid); mutate(malformed);
      const raw = JSON.stringify(malformed);
      storage.values.set(POV_SAVE_KEY, raw);
      expect(loadSave(storage).status).toBe("invalid");
      expect(storage.values.get(POV_SAVE_KEY)).toBe(raw);
    }
  });

  test.each([{ mode: "fixed", promote: true }, { mode: "fixed", promote: false }, { mode: "seeded-random", promote: false }] as const)("later arenas are legally winnable with $mode growth, promotion=$promote", ({ mode, promote }) => {
    let previous = promotedFirstVictory(mode, promote);
    for (let stage = 1; stage < 3; stage++) {
      const result = playArena(advanceEncounter(previous));
      expect(result.state.battle.outcome, JSON.stringify({ stage, plan: result.plan, units: result.state.battle.units }, null, 2)).toBe("victory");
      expect(result.state.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp > 0), JSON.stringify({ stage, plan: result.plan, units: result.state.battle.units }, null, 2)).toBe(true);
      previous = result.state;
    }
  });
});
