import { describe, expect, test } from "vitest";
import { writeFileSync } from "node:fs";
import { advanceEncounter, commitActivationWithEvents, createPovState, promoteMember, retryEncounter, runEnemyTurnWithEvents, startEncounter } from "../../src/got-pov/campaign";
import { applyBattleAction, previewCombat } from "../../src/got-pov/battle";
import { buildCombatClips, combatFrame } from "../../src/got-pov/combatPresentation";
import { playerIds, POV_FE7_SAVE_KEY } from "../../src/got-pov/catalog";
import { loadSave, saveGame, type SaveStorage } from "../../src/got-pov/persistence";
import type { BattleEvent, PovState } from "../../src/got-pov/types";
import { releasePlans, type ReleasePlan } from "../e2e/releasePlans";
import { deriveFe7Trial } from "../helpers/fe7TrialPlanner";

/** Every transition is produced by normal game commands, never a state fixture. */
function replayPlan(source: PovState, plan: ReleasePlan) {
  let state = source.screen === "briefing" ? startEncounter(source) : structuredClone(source);
  const events: BattleEvent[] = [];
  const data = new Map<string, string>();
  const storage: SaveStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => { data.set(key, value); }, removeItem: key => { data.delete(key); } };
  const checkTransition = (before: PovState, after: PovState, resolved: BattleEvent[]) => {
    const snapshot = structuredClone(after);
    const clips = buildCombatClips(before.battle, after.battle, resolved);
    for (const clip of clips) {
      // Presentation samples are observations. Ordinary motion, skipped
      // motion and reduced motion must never reroll or reapply any event.
      combatFrame(clip, 0); combatFrame(clip, 500); combatFrame(clip, Infinity); combatFrame(clip, Infinity, true);
    }
    expect(after).toEqual(snapshot);
    for (const unit of before.battle.units) {
      const strikes = resolved.filter(event => event.kind === "attack" && event.actorId === unit.id);
      // Current neutral equipment is physical iron. Hits spend a use; misses
      // do not. Zero-damage hits still spend their original-engine use.
      expect(after.battle.units.find(next => next.id === unit.id)!.fe7!.weaponUses)
        .toBe(unit.fe7!.weaponUses - strikes.filter(event => event.hit).length);
    }
    for (const event of resolved.filter(event => event.kind === "attack")) {
      expect(event.damage).toBe(event.hit ? event.baseDamage! * (event.critical ? 3 : 1) : 0);
      if (!event.hit) { expect(event.amount).toBe(0); expect(event.critical).toBe(false); }
    }
    expect(saveGame(storage, after, POV_FE7_SAVE_KEY)).toEqual({ ok: true });
    expect(loadSave(storage, POV_FE7_SAVE_KEY)).toEqual({ status: "valid", state: after });
    const saved = data.get(POV_FE7_SAVE_KEY);
    expect(saveGame(storage, after, POV_FE7_SAVE_KEY)).toEqual({ ok: true });
    expect(data.get(POV_FE7_SAVE_KEY)).toBe(saved);
    if (after.screen !== "results") expect(after.party).toEqual(before.party);
    events.push(...resolved);
  };
  for (const [id, x, y, kind, targetId] of plan.orders) {
    if (state.battle.phase === "enemy") {
      const before = state, transition = runEnemyTurnWithEvents(state);
      state = transition.state; checkTransition(before, state, transition.events);
    }
    expect(state.screen).toBe("battle");
    expect(state.battle.phase).toBe("player");
    const before = structuredClone(state);
    const actor = state.battle.units.find(unit => unit.id === id)!;
    const to = { x, y };
    const preview = actor.position.x !== x || actor.position.y !== y
      ? applyBattleAction(state.battle, { type: "move", unitId: id, to }).state : state.battle;
    if (kind === "attack") {
      const projected = structuredClone(preview);
      expect(previewCombat(preview, id, targetId!).model).toBe("fe7");
      expect(previewCombat(preview, id, targetId!)).toEqual(previewCombat(preview, id, targetId!));
      expect(preview).toEqual(projected);
    }
    expect(state).toEqual(before);
    const command = kind === "attack" || kind === "heal"
      ? { type: kind, unitId: id, targetId: targetId! } : { type: kind, unitId: id };
    const transition = commitActivationWithEvents(state, id, to, command);
    expect(state).toEqual(before);
    state = transition.state; checkTransition(before, state, transition.events);
  }
  expect(state.screen).toBe("results");
  expect(state.battle.outcome).toBe("victory");
  for (const id of playerIds) {
    expect(state.battle.units.find(unit => unit.id === id)!.hp).toBeGreaterThan(0);
    expect(state.party[id].progression.xp).toBe(source.checkpoint.party[id].progression.xp + state.rewards.pendingXp[id]);
  }
  return { state, events };
}

describe("restored FE7 Company Trials", () => {
  test("the same actual-input plans preserve miss/critical facts, durability, XP, playback and retry checkpoints", () => {
    let state = createPovState("fixed", "fe7");
    const events: BattleEvent[] = [];
    for (const [stage, plan] of releasePlans.entries()) {
      expect(state.battle.encounterId).toBe(plan.id);
      const result = replayPlan(state, plan);
      // Replay restores the original RNG checkpoint instead of rerolling a
      // favorable outcome, and cannot duplicate the mission's progression.
      const replayed = replayPlan(retryEncounter(result.state), plan);
      expect(replayed).toEqual(result);
      state = result.state; events.push(...result.events);
      if (stage === 0) for (const [id, classId] of [["guard", "veteran-soldier"], ["bow", "marksman"], ["medic", "veteran-medic"]] as const) state = promoteMember(state, id, classId);
      if (stage < releasePlans.length - 1) state = advanceEncounter(state);
    }
    expect(events.some(event => event.kind === "attack" && event.hit === false)).toBe(true);
    expect(events.some(event => event.kind === "attack" && event.critical === true)).toBe(true);
    expect(events.some(event => event.kind === "attack" && event.strikeRole === "counter")).toBe(true);
    expect(events.some(event => event.kind === "attack" && event.strikeRole === "followup")).toBe(true);
  });

  test("derives legal plans with the normal new-game RNG and no outcome overrides", () => {
    let state = createPovState("fixed", "fe7");
    const trials = [];
    for (let stage = 0; stage < 3; stage++) {
      const start = structuredClone(state);
      const result = deriveFe7Trial(state);
      expect(result.state.battle.outcome, JSON.stringify(result, null, 2)).toBe("victory");
      expect(result.state.battle.units.filter(unit => unit.team === "player").every(unit => unit.hp > 0), JSON.stringify(result, null, 2)).toBe(true);
      state = result.state;
      if (stage === 0) for (const [id, classId] of [["guard", "veteran-soldier"], ["bow", "marksman"], ["medic", "veteran-medic"]] as const) state = promoteMember(state, id, classId);
      trials.push({ stage: state.battle.encounterId, plan: result.plan, start, end: structuredClone(state), events: result.events });
      if (stage < 2) state = advanceEncounter(state);
    }
    if (process.env.GOT_CAPTURE_FE7_PLANS) writeFileSync(process.env.GOT_CAPTURE_FE7_PLANS, JSON.stringify(trials, null, 2));
  }, 60_000);
});
