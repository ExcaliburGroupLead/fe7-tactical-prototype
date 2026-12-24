import { describe, expect, it } from "vitest";
import { createCastleBlackLesson, isPracticeDestination, PRACTICE_TILE } from "../../src/got-story/castleBlack/lesson";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { CASTLE_BLACK_KEY, CASTLE_BLACK_CONTENT, LESSONS } from "../../src/got-story/castleBlack/lesson";
import { orderedCheckpoint } from "../../src/got-story/orderedCheckpoint";
import { DIRECTED_PROLOGUE_KEY, directedPrologueCheckpoint } from "../../src/got-prologue/directed";
import { RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";
import { createCheckpointGuard, STALE_CHECKPOINT } from "../../src/got-story/checkpointGuard";

describe("Castle Black tutorial boundaries", () => {
  it("uses unchanged neutral stats and weapons, with no playable prologue ranger", () => {
    const state = createCastleBlackLesson(1).state, reference = createReferenceScenario();
    expect(Object.values(state.units).map(unit => unit.name)).toEqual(["Jon", "Watch recruit"]);
    for (const unit of Object.values(state.units)) {
      expect(unit.stats).toEqual(reference.units[unit.id].stats);
      expect(unit.classId).toBe(reference.units[unit.id].classId);
      expect(unit.inventory).toEqual(reference.units[unit.id].inventory);
    }
    expect(state.itemDefinitions).toEqual(reference.itemDefinitions);
  });

  it("previews and cancels movement, then executes the shared Wait; a separate drill explicitly ends the player turn", () => {
    const practice = createCastleBlackLesson(0);
    const start = {...practice.state.units.lord.position};
    practice.clickTile(start);
    expect(isPracticeDestination(practice, PRACTICE_TILE)).toBe(true);
    practice.clickTile(PRACTICE_TILE);
    expect(practice.state.units.lord.position).toEqual(PRACTICE_TILE);
    practice.cancel();
    expect(practice.state.units.lord.position).toEqual(start);
    practice.clickTile(PRACTICE_TILE);
    practice.execute({type:"wait",unitId:"lord"});
    expect(practice.state.units.lord.position).toEqual(PRACTICE_TILE);
    const finish = createCastleBlackLesson(2);
    expect(finish.state.phase).toBe("player");
    finish.endPhase();
    expect(finish.state.phase).toBe("enemy");
  });

  it("uses the shared forecast and real resolver in a separate contact drill", () => {
    const practice = createCastleBlackLesson(1);
    const jon = practice.state.units.lord, opponent = practice.state.units.bandit;
    practice.clickTile(jon.position);
    practice.clickTile(jon.position);
    practice.chooseWeapon(jon.equippedItemId!);
    practice.clickTile(opponent.position);
    const forecast = practice.forecast()!;
    expect(forecast.range).toBe(1);
    expect(forecast.attacker.damage).toBeGreaterThan(0);
    expect(forecast.attacker.hit).toBeGreaterThan(0);
    expect(forecast.defender.canCounter).toBe(true);
    practice.confirmCombat();
    expect(practice.state.rngState).not.toBe(7);
  });

  it("separates story, archived forest and committed training saves and rejects invalid or stale bytes", () => {
    const initial = "{reserved archive bytes}";
    const map = new Map([[RELEASE_TUTORIAL_SAVE_KEY, initial]]);
    const store = {getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, raw: string) => {map.set(key,raw);}, removeItem: (key: string) => {map.delete(key);}};
    const lesson = orderedCheckpoint(CASTLE_BLACK_KEY, CASTLE_BLACK_CONTENT, 0, LESSONS.length);
    expect(directedPrologueCheckpoint.save(store, 3).ok).toBe(true);
    expect(lesson.save(store, 1).ok).toBe(true);
    const guard = createCheckpointGuard(store, CASTLE_BLACK_KEY);
    expect(guard.load(lesson.load)).toEqual({status:"valid",checkpoint:{passageIndex:1}});
    expect(lesson.save(store, 2).ok).toBe(true);
    expect(guard.write(s=>lesson.save(s, 3))).toEqual({ok:false,message:STALE_CHECKPOINT});
    expect(lesson.load(store)).toEqual({status:"valid",checkpoint:{passageIndex:2}});
    expect(directedPrologueCheckpoint.load(store)).toEqual({status:"valid",checkpoint:{passageIndex:3}});
    expect(map.get(RELEASE_TUTORIAL_SAVE_KEY)).toBe(initial);
    store.setItem(CASTLE_BLACK_KEY,map.get(DIRECTED_PROLOGUE_KEY)!);
    expect(lesson.load(store).status).toBe("invalid");
    expect(lesson.save(store, 3).ok).toBe(false);
  });
});
