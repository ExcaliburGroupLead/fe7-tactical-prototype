import { describe, expect, test } from "vitest";
import { createParty, playerIds, povProgression, rewardPolicy } from "../../src/got-pov/catalog";
import { accrueRewards, applyMissionRewards, createRewardLedger, validateRewardLedger } from "../../src/got-pov/rewards";
import { availableAdvancements, getLevel } from "../../src/gameplay-lab/progression";
import type { BattleEvent, RewardLedger } from "../../src/got-pov/types";

const event = (id: string, kind: BattleEvent["kind"], actorId?: string, targetId?: string, amount?: number): BattleEvent =>
  ({ id, kind, actorId, targetId, amount, text: `${kind} ${id}` });

describe("committed encounter rewards", () => {
  test("actual attack, kill, care, objective and victory events accrue pending XP without changing a party", () => {
    const party = createParty();
    const before = structuredClone(party);
    const empty = createRewardLedger();
    const ledger = accrueRewards(empty, [
      event("hit", "attack", "guard", "foe", 4), event("kill", "kill", "guard", "foe"),
      event("care", "heal", "medic", "guard", 3), event("signal", "objective", "guard"), event("win", "victory")
    ]);
    expect(ledger.pendingXp).toEqual({ guard: 155, bow: 100, medic: 115 });
    expect(ledger.careByTarget).toEqual({ guard: 15 });
    expect(ledger.outcome).toBe("victory");
    expect(ledger.applied).toBe(false);
    expect(empty).toEqual(createRewardLedger());
    expect(party).toEqual(before);
  });

  test("replayed and duplicated event IDs remain idempotent after copying/reloading the ledger", () => {
    const events = [event("move", "move", "guard"), event("zero-care", "heal", "medic", "guard", 0), event("hit", "attack", "guard", "foe", 2)];
    const once = accrueRewards(createRewardLedger(), [...events, ...events]);
    expect(once.processedEventIds).toEqual(["move", "zero-care", "hit"]);
    const replayed = accrueRewards(structuredClone(once), events);
    expect(replayed).toEqual(once);
    replayed.pendingXp.guard = 0;
    expect(once.pendingXp.guard).toBe(10);
  });

  test("nonparty actors, ineffective actions, friendly attacks and invalid care targets earn zero", () => {
    const events = [
      event("a", "attack", "foe", "guard", 5), event("b", "heal", "foe", "foe-two", 5),
      event("c", "attack", "guard", "foe", 0), event("d", "heal", "medic", "guard", 0),
      event("e", "attack", "guard", "bow", 2), event("f", "heal", "medic", "foe", 4),
      event("g", "kill", "foe", "guard"), event("h", "objective", "foe"), event("i", "wait", "guard"), event("j", "phase")
    ];
    const ledger = accrueRewards(createRewardLedger(), events);
    expect(ledger.pendingXp).toEqual({ guard: 0, bow: 0, medic: 0 });
    expect(ledger.processedEventIds).toHaveLength(events.length);
    expect(ledger.careByTarget).toEqual({});
  });

  test("care XP is capped per target across actors, and counts only XP actually awarded", () => {
    const ledger = accrueRewards(createRewardLedger(), [
      event("care1", "heal", "medic", "guard", 1), event("care2", "heal", "medic", "guard", 3),
      event("care3", "heal", "bow", "guard", 4), event("care4", "heal", "medic", "bow", 3)
    ]);
    expect(ledger.pendingXp).toEqual({ guard: 0, bow: 0, medic: 45 });
    expect(ledger.careByTarget).toEqual({ guard: 30, bow: 15 });
    const policy = { ...rewardPolicy, maxPerUnit: 20 };
    const clipped = accrueRewards(createRewardLedger(), [event("hit", "attack", "medic", "foe", 1), event("care", "heal", "medic", "guard", 1)], policy);
    expect(clipped.pendingXp.medic).toBe(20);
    expect(clipped.careByTarget.guard).toBe(10);
  });

  test("per-unit caps clip ordinary and completion rewards before addition, even for maximum-size policies", () => {
    const attacks = Array.from({ length: 20 }, (_, index) => event(`hit-${index}`, "attack", "guard", "foe", 1));
    const ledger = accrueRewards(createRewardLedger(), [...attacks, event("win", "victory")]);
    expect(ledger.pendingXp).toEqual({ guard: 175, bow: 100, medic: 100 });
    const policy = { ...rewardPolicy, attack: Number.MAX_SAFE_INTEGER, victory: Number.MAX_SAFE_INTEGER, maxPerUnit: Number.MAX_SAFE_INTEGER };
    const huge = accrueRewards(createRewardLedger(), [event("hit", "attack", "guard", "foe", 1), event("win", "victory")], policy);
    expect(huge.pendingXp.guard).toBe(Number.MAX_SAFE_INTEGER);
    expect(Number.isSafeInteger(huge.pendingXp.bow)).toBe(true);
  });

  test("a result closes accrual: replayed completion is a no-op, another completion or new event is rejected", () => {
    const win = event("win", "victory");
    const ledger = accrueRewards(createRewardLedger(), [win]);
    expect(accrueRewards(ledger, [win])).toEqual(ledger);
    expect(() => accrueRewards(ledger, [event("another-win", "victory")])).toThrow();
    expect(() => accrueRewards(ledger, [event("late-hit", "attack", "guard", "foe", 2)])).toThrow();
    expect(() => accrueRewards(ledger, [event("late-wait", "wait", "guard")])).toThrow();
    expect(ledger.pendingXp.guard).toBe(100);
  });

  test("victory applies the real mission XP exactly once and exposes promotions without changing class", () => {
    const original = createParty();
    const ledger = accrueRewards(createRewardLedger(), [event("win", "victory")]);
    const result = applyMissionRewards(original, ledger, "victory");
    for (const id of playerIds) {
      expect(result.party[id].progression.xp).toBe(400);
      expect(getLevel(result.party[id].progression, povProgression)).toBe(5);
      expect(availableAdvancements(result.party[id].progression, povProgression)).toHaveLength(1);
      expect(result.party[id].progression.classId).toBe(original[id].progression.classId);
      expect(original[id].progression.xp).toBe(300);
    }
    expect(result.ledger.applied).toBe(true);
    expect(ledger.applied).toBe(false);
    expect(applyMissionRewards(result.party, result.ledger, "victory")).toEqual(result);
    expect(accrueRewards(result.ledger, [event("win", "victory")])).toEqual(result.ledger);
    expect(() => accrueRewards(result.ledger, [event("new", "attack", "guard", "foe", 2)])).toThrow();
    expect(() => applyMissionRewards(original, createRewardLedger(), "victory")).toThrow();
  });

  test("defeat leaves pending XP unspent and party progression unchanged for checkpoint retry", () => {
    const party = createParty();
    const ledger = accrueRewards(createRewardLedger(), [event("hit", "attack", "guard", "foe", 1), event("loss", "defeat")]);
    const result = applyMissionRewards(party, ledger, "defeat");
    expect(result).toEqual({ party, ledger });
    expect(result.ledger.pendingXp.guard).toBe(10);
    expect(result.ledger.applied).toBe(false);
    expect(result.party).not.toBe(party);
    expect(result.ledger).not.toBe(ledger);
    expect(() => applyMissionRewards(party, ledger, "victory")).toThrow();
    expect(() => accrueRewards(ledger, [event("win", "victory")])).toThrow();
  });

  test("bad party or event input rejects the entire transition without partially applying earlier valid work", () => {
    const party = createParty();
    party.bow.progression.rulesetId = "wrong-game";
    const ledger = accrueRewards(createRewardLedger(), [event("win", "victory")]);
    const before = structuredClone({ party, ledger });
    expect(() => applyMissionRewards(party, ledger, "victory")).toThrow();
    expect({ party, ledger }).toEqual(before);
    for (const amount of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      const empty = createRewardLedger();
      expect(() => accrueRewards(empty, [event("ok", "attack", "guard", "foe", 1), event("bad", "heal", "medic", "guard", amount)])).toThrow();
      expect(empty).toEqual(createRewardLedger());
    }
  });

  test("ledger and policy validation reject unknown players, invalid caps, duplicates and inconsistent result flags", () => {
    const invalid: RewardLedger[] = [
      { ...createRewardLedger(), processedEventIds: ["same", "same"] },
      { ...createRewardLedger(), processedEventIds: new Array<string>(1) },
      { ...createRewardLedger(), pendingXp: { guard: -1, bow: 0, medic: 0 } },
      { ...createRewardLedger(), pendingXp: { guard: 176, bow: 0, medic: 0 } },
      { ...createRewardLedger(), pendingXp: { guard: 0, bow: 0, medic: 0, foe: 1 } } as RewardLedger,
      { ...createRewardLedger(), careByTarget: { foe: 1 } },
      { ...createRewardLedger(), careByTarget: { guard: 31 } },
      { ...createRewardLedger(), applied: true },
      { ...createRewardLedger(), processedEventIds: ["loss"], outcome: "defeat", applied: true }
    ];
    for (const ledger of invalid) expect(() => validateRewardLedger(ledger, rewardPolicy)).toThrow();
    expect(() => accrueRewards(createRewardLedger(), [], { ...rewardPolicy, maxPerUnit: Infinity })).toThrow();
    expect(() => accrueRewards(createRewardLedger(), [], { ...rewardPolicy, heal: -1 })).toThrow();
    expect(() => accrueRewards(createRewardLedger(), [{ ...event("bad", "attack"), kind: "unknown" } as unknown as BattleEvent])).toThrow();
  });
});
