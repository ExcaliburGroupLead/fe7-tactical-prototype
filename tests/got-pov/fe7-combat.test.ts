import { describe, expect, test } from "vitest";
import { forecastCombat, resolveCombat } from "../../src/rules/combat";
import { getEquippedWeapon } from "../../src/rules/stats";
import { createReferenceScenario } from "../../src/content/referenceScenario";
import { applyBattleAction, attackForecast, createBattle, exchangeForecast, previewCombat, resolveEnemyPhase, validateBattle } from "../../src/got-pov/battle";
import { buildFe7Battle, getFe7Weapon } from "../../src/got-pov/fe7Adapter";
import { advanceEncounter, commitActivationWithEvents, createPovState, retryEncounter, startEncounter } from "../../src/got-pov/campaign";
import { FE7_INITIAL_SEED, POV_FE7_CONTENT, POV_FE7_SAVE_KEY, POV_RELEASE_SAVE_KEY, POV_SAVE_KEY } from "../../src/got-pov/catalog";
import { buildCombatClips, combatFrame, combatStrikeLabel } from "../../src/got-pov/combatPresentation";
import { loadSave, saveGame, validatePovState, type SaveStorage } from "../../src/got-pov/persistence";
import { accrueRewards, applyMissionRewards, createRewardLedger } from "../../src/got-pov/rewards";
import type { BattleState, BattleUnit, Fe7CombatData, PovState } from "../../src/got-pov/types";

function fighter(id: string, team: "player" | "enemy", x: number, fe7: Partial<Fe7CombatData> = {}, extra: Partial<BattleUnit> = {}): BattleUnit {
  const weapon = getFe7Weapon(fe7.weaponId ?? "ironSword");
  return { id, name: id, team, classId: "soldier", position: { x, y: 5 }, hp: 30, maxHp: 30,
    power: 7, guard: 3, movement: 4, minRange: Math.min(...weapon.range), maxRange: Math.max(...weapon.range),
    healingPower: 0, healingCharges: 0, moved: false, acted: false,
    fe7: { skill: 5, speed: 5, luck: 0, constitution: 6, magic: 0, resistance: 0,
      weaponId: weapon.id, weaponUses: weapon.maxUses, ...fe7 }, ...extra };
}
function melee(attacker: Partial<Fe7CombatData> = {}, defender: Partial<Fe7CombatData> = {}, seed = 7): BattleState {
  return createBattle("fe7-test", [fighter("guard", "player", 2, attacker), fighter("foe", "enemy", 3, defender), fighter("medic", "player", 0)], "signal-drill", "fe7", seed);
}
const attack = (state: BattleState) => applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "foe" });
class MemoryStorage implements SaveStorage {
  values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
function adjacentCampaign(): PovState {
  const state = startEncounter(createPovState("fixed", "fe7"));
  state.battle.units.find(unit => unit.id === "guard")!.position = { x: 4, y: 4 };
  validatePovState(state);
  return state;
}
function completeFixture(state: PovState, outcome: "victory" | "defeat"): PovState {
  const next = structuredClone(state);
  next.screen = "results"; next.battle.outcome = outcome;
  if (outcome === "victory") next.battle.objectiveSecured = true;
  for (const unit of next.battle.units) if (unit.team === (outcome === "victory" ? "enemy" : "player")) unit.hp = 0;
  next.rewards = accrueRewards(next.rewards, [{ id: `${next.battle.instanceId}:${++next.battle.eventSequence}`, kind: outcome, text: "Explicit boundary fixture." }]);
  if (outcome === "victory") {
    const reward = applyMissionRewards(next.party, next.rewards, outcome); next.party = reward.party; next.rewards = reward.ledger;
  }
  validatePovState(next);
  return next;
}

describe("original FE7 combat adapter", () => {
  test("uses original weapon data and explicit growth inputs without changing the baseline", () => {
    const reference = createReferenceScenario();
    const state = createPovState("fixed", "fe7");
    const adapter = buildFe7Battle(state.battle);
    expect(state.contentVersion).toBe(POV_FE7_CONTENT);
    expect(state.battle.rngState).toBe(FE7_INITIAL_SEED);
    expect(state.checkpoint.rngState).toBe(FE7_INITIAL_SEED);
    expect(adapter.units.guard.stats).toMatchObject({ str: 7, skl: 6, spd: 5, lck: 0, con: 8, mag: 0, res: 0 });
    expect(adapter.itemDefinitions.ironSword).toEqual(reference.itemDefinitions.ironSword);
    expect(adapter.itemDefinitions.ironBow).toEqual(reference.itemDefinitions.ironBow);
    expect(adapter.itemDefinitions.ironAxe).toEqual(reference.itemDefinitions.ironAxe);
    expect(state.battle.units.find(unit => unit.id === "bow")).toMatchObject({ minRange: 2, maxRange: 2 });
    adapter.units.guard.stats.hp = 1; adapter.itemDefinitions.ironSword.name = "changed locally"; adapter.terrain.forest.avoid = 99;
    expect(createReferenceScenario()).toEqual(reference);
    expect(buildFe7Battle(state.battle).itemDefinitions.ironSword.name).toBe("Iron Sword");
    expect(buildFe7Battle(state.battle).terrain.forest.avoid).toBe(20);
  });

  test.each([0, 1, 7, 42, 0xffffffff])("preview and resolution reuse the exact original engine with seed %i", seed => {
    const state = melee({ speed: 10 }, { weaponId: "ironAxe", constitution: 10 }, seed);
    const source = structuredClone(state);
    const adapter = buildFe7Battle(state);
    const expectedForecast = forecastCombat(adapter, "guard", "foe");
    for (let i = 0; i < 5; i++) expect(previewCombat(state, "guard", "foe")).toEqual({ model: "fe7", ...expectedForecast });
    expect(state).toEqual(source);
    const original = resolveCombat(adapter, "guard", "foe");
    const result = attack(state);
    expect(original.forecast).toEqual(expectedForecast);
    expect(result.events.filter(event => event.kind === "attack").map(event => ({ actorId: event.actorId, targetId: event.targetId, hit: event.hit, critical: event.critical, baseDamage: event.baseDamage, damage: event.damage })))
      .toEqual(original.rounds.map(({ targetHpAfter: _hp, ...round }) => round));
    for (const unit of result.state.units) {
      expect(unit.hp).toBe(adapter.units[unit.id].stats.hp);
      expect(unit.fe7!.weaponUses).toBe(Math.max(0, adapter.itemInstances[`${unit.id}:weapon`].uses));
    }
    expect(result.state.rngState).toBe(adapter.rngState);
    expect(state).toEqual(source);
  });

  test("weight/constitution, triangle and terrain are computed by the original formulas", () => {
    const state = melee({ weaponId: "steelSword", constitution: 5, speed: 10 }, { weaponId: "ironAxe", constitution: 10 });
    state.units[0].position = { x: 3, y: 4 }; state.units[1].position = { x: 2, y: 4 }; // Forest target.
    const preview = previewCombat(state, "guard", "foe");
    expect(preview.attacker).toMatchObject({ attackSpeed: 5, triangle: { damage: 1, hit: 15 }, damage: 12, hit: 70, crit: 2 });
    expect(preview.defender.triangle).toEqual({ damage: -1, hit: -15 });
    const plains = structuredClone(state); plains.units[0].position = { x: 2, y: 5 }; plains.units[1].position = { x: 3, y: 5 };
    const clear = previewCombat(plains, "guard", "foe");
    expect(clear.attacker.damage).toBe(preview.attacker.damage + 1);
    expect(clear.attacker.hit).toBe(preview.attacker.hit + 20);
  });

  test.each([3, 4])("original AS gap %i controls follow-up eligibility", gap => {
    const state = melee({ speed: 5 + gap });
    expect(previewCombat(state, "guard", "foe").attacker).toMatchObject({ followUp: gap === 4, attackCount: gap === 4 ? 2 : 1 });
  });

  test("bows use original range and cannot counter at melee distance", () => {
    const state = melee({}, { weaponId: "ironBow" });
    expect(previewCombat(state, "guard", "foe").defender).toMatchObject({ canCounter: false, attackCount: 0 });
    expect(attack(state).events.filter(event => event.kind === "attack")).toHaveLength(1);
    const ranged = melee({ weaponId: "ironBow", speed: 10 }); ranged.units[0].position.x = 1;
    expect(previewCombat(ranged, "guard", "foe")).toMatchObject({ range: 2, attacker: { attackCount: 2 }, defender: { canCounter: false } });
    ranged.units[0].position.x = 0; ranged.units[2].position = { x: 0, y: 6 };
    expect(() => previewCombat(ranged, "guard", "foe")).toThrow(/range/);
  });

  test("last-use equipment breaks, suppresses the next pair and becomes truly unarmed", () => {
    const state = melee({ weaponUses: 1, speed: 20, skill: 20 });
    expect(previewCombat(state, "guard", "foe").attacker.attackCount).toBe(1);
    const result = attack(state);
    expect(result.events.filter(event => event.kind === "attack" && event.actorId === "guard")).toHaveLength(1);
    expect(result.state.units[0].fe7!.weaponUses).toBe(0);
    expect(getEquippedWeapon(buildFe7Battle(result.state), "guard")).toBeUndefined();
    const again = structuredClone(result.state); again.units[0].acted = false;
    expect(() => attack(again)).toThrow(/broken/);
  });

  test("physical misses preserve durability and do not fabricate damage, hurt frames or XP", () => {
    const state = melee({ skill: 0 }, { speed: 100, skill: 0 });
    expect(previewCombat(state, "guard", "foe").attacker.hit).toBe(0);
    const result = attack(state), first = result.events[0];
    expect(first).toMatchObject({ kind: "attack", hit: false, critical: false, amount: 0, damage: 0, awardAttackXp: false });
    expect(result.state.units[0].fe7!.weaponUses).toBe(state.units[0].fe7!.weaponUses);
    const clip = buildCombatClips(state, result.state, result.events)[0];
    expect(combatStrikeLabel(clip)).toBe("Miss");
    expect(combatFrame(clip, 450)).toMatchObject({ targetAction: "ready", effectAlpha: 0, displayTargetHp: clip.hpBefore });
    expect(combatFrame(clip, 0, true)).toMatchObject({ targetAction: "ready", effectAlpha: 0 });
    expect(accrueRewards(createRewardLedger(), result.events).pendingXp.guard).toBe(0);
  });

  test("a real zero-damage hit consumes its use but does not trigger hurt or damage XP", () => {
    const state = melee({ skill: 20 }); state.units[1].guard = 100;
    expect(previewCombat(state, "guard", "foe").attacker.damage).toBe(0);
    const result = attack(state);
    expect(result.events[0]).toMatchObject({ hit: true, amount: 0, damage: 0, awardAttackXp: false });
    expect(result.state.units[0].fe7!.weaponUses).toBe(state.units[0].fe7!.weaponUses - 1);
    expect(combatFrame(buildCombatClips(state, result.state, result.events)[0], 450).targetAction).toBe("ready");
    expect(accrueRewards(createRewardLedger(), result.events).pendingXp.guard).toBe(0);
  });

  test("critical overkill retains full damage but bounds HP loss and kill/XP to one defeat", () => {
    const state = melee({ skill: 200, speed: 20 }); state.units[1].hp = 4;
    const result = attack(state);
    expect(result.events[0]).toMatchObject({ hit: true, critical: true, baseDamage: 9, damage: 27, amount: 4, strikeIndex: 0 });
    expect(result.events.filter(event => event.kind === "attack")).toHaveLength(1);
    expect(result.events.filter(event => event.kind === "kill")).toHaveLength(1);
    expect(result.state.units[1].hp).toBe(0);
    const clip = buildCombatClips(state, result.state, result.events)[0];
    expect(clip).toMatchObject({ critical: true, damage: 27, amount: 4, hpAfter: 0, defeated: true });
    expect(combatStrikeLabel(clip)).toBe("Critical hit");
    const ledger = accrueRewards(createRewardLedger(), result.events);
    expect(ledger.pendingXp.guard).toBe(30);
    expect(accrueRewards(ledger, result.events)).toEqual(ledger);
  });

  test("a missed opener followed by real damage receives exactly one attack award", () => {
    let found: ReturnType<typeof attack> | undefined;
    for (let seed = 0; seed < 200 && !found; seed++) {
      const state = melee({ speed: 12, skill: 0 }, { speed: 8, skill: 0 }, seed);
      const result = attack(state);
      const own = result.events.filter(event => event.kind === "attack" && event.actorId === "guard");
      if (own.length === 2 && own[0].hit === false && own[1].amount! > 0) found = result;
    }
    expect(found).toBeDefined();
    const own = found!.events.filter(event => event.kind === "attack" && event.actorId === "guard");
    expect(own.map(event => event.awardAttackXp)).toEqual([false, true]);
    const ledger = accrueRewards(createRewardLedger(), found!.events);
    expect(ledger.pendingXp.guard).toBe(10);
    let incremental = createRewardLedger();
    for (const event of found!.events) incremental = accrueRewards(incremental, [event]);
    expect(incremental).toEqual(ledger);
  });

  test("enemy-initiated combat uses the same RNG and a lethal player counter ends the exchange", () => {
    const state = melee({ skill: 200, speed: 20 }, { skill: 20 });
    state.phase = "enemy"; state.units[0].acted = true; state.units[1].hp = 4;
    const result = resolveEnemyPhase(state);
    const strikes = result.events.filter(event => event.kind === "attack");
    expect(strikes.map(event => [event.actorId, event.strikeRole])).toEqual([["foe", "initial"], ["guard", "counter"]]);
    expect(result.state.units[0].acted).toBe(false); // New player phase refresh, not a spent reaction.
    expect(result.state.units[1].hp).toBe(0);
    expect(buildCombatClips(state, result.state, result.events)).toHaveLength(2);
  });

  test("old deterministic preview APIs refuse FE7 rather than promising false HP", () => {
    const state = melee();
    expect(() => exchangeForecast(state, "guard", "foe")).toThrow(/probabilistic/);
    expect(() => attackForecast(state, "guard", "foe")).toThrow(/probabilistic/);
  });

  test("invalid commands and cloned previews cannot consume state, RNG or weapon uses", () => {
    const state = melee(); const snapshot = structuredClone(state);
    expect(() => previewCombat(state, "guard", "medic")).toThrow();
    expect(() => applyBattleAction(state, { type: "attack", unitId: "guard", targetId: "medic" })).toThrow();
    const adapter = buildFe7Battle(state); resolveCombat(adapter, "guard", "foe");
    expect(state).toEqual(snapshot);
  });

  test("presentation rejects fabricated hit/crit, damage or strike-order metadata", () => {
    const before = melee(), result = attack(before);
    for (const mutate of [
      (events: typeof result.events) => { delete events[0].hit; },
      (events: typeof result.events) => { events[0].damage = 999; },
      (events: typeof result.events) => { events[0].strikeIndex = 2; },
      (events: typeof result.events) => { events[0].hit = false; events[0].critical = true; }
    ]) {
      const events = structuredClone(result.events); mutate(events);
      expect(() => buildCombatClips(before, result.state, events)).toThrow();
    }
  });
});

describe("strict versioned FE7 persistence", () => {
  test("old raw saves are preserved, and all three model/key namespaces round-trip independently", () => {
    const storage = new MemoryStorage();
    const legacy = createPovState(), release = createPovState("fixed", "exchange"), fe7 = createPovState("fixed", "fe7");
    expect(saveGame(storage, legacy, POV_SAVE_KEY)).toEqual({ ok: true });
    expect(saveGame(storage, release, POV_RELEASE_SAVE_KEY)).toEqual({ ok: true });
    const oldLegacy = storage.getItem(POV_SAVE_KEY), oldRelease = storage.getItem(POV_RELEASE_SAVE_KEY);
    expect(saveGame(storage, fe7, POV_FE7_SAVE_KEY)).toEqual({ ok: true });
    for (const [state, key] of [[legacy, POV_SAVE_KEY], [release, POV_RELEASE_SAVE_KEY], [fe7, POV_FE7_SAVE_KEY]] as const) {
      expect(loadSave(storage, key)).toEqual({ status: "valid", state });
      for (const wrong of [POV_SAVE_KEY, POV_RELEASE_SAVE_KEY, POV_FE7_SAVE_KEY].filter(candidate => candidate !== key)) expect(saveGame(storage, state, wrong).ok).toBe(false);
    }
    expect(storage.getItem(POV_SAVE_KEY)).toBe(oldLegacy);
    expect(storage.getItem(POV_RELEASE_SAVE_KEY)).toBe(oldRelease);
    expect(legacy.battle).not.toHaveProperty("rngState");
    expect(release.checkpoint).not.toHaveProperty("rngState");
  });

  test("preview/cancel and reload preserve the next exact seeded resolution", () => {
    const storage = new MemoryStorage(), before = adjacentCampaign();
    const actor = before.battle.units.find(unit => unit.id === "guard")!;
    expect(saveGame(storage, before, POV_FE7_SAVE_KEY).ok).toBe(true);
    const raw = storage.getItem(POV_FE7_SAVE_KEY);
    for (let i = 0; i < 3; i++) previewCombat(before.battle, "guard", "foe-scout");
    const loaded = loadSave(storage, POV_FE7_SAVE_KEY);
    expect(loaded.status).toBe("valid");
    if (loaded.status !== "valid") throw new Error("Expected round-trip");
    const command = { type: "attack", unitId: "guard", targetId: "foe-scout" } as const;
    const result = commitActivationWithEvents(before, "guard", actor.position, command);
    expect(commitActivationWithEvents(loaded.state, "guard", actor.position, command)).toEqual(result);
    expect(storage.getItem(POV_FE7_SAVE_KEY)).toBe(raw);
    expect(saveGame(storage, result.state, POV_FE7_SAVE_KEY)).toEqual({ ok: true });
    expect(loadSave(storage, POV_FE7_SAVE_KEY)).toEqual({ status: "valid", state: result.state });
  });

  test("camp carries RNG and refills equipment; retry restores that encounter's checkpoint RNG", () => {
    const before = adjacentCampaign();
    const action = commitActivationWithEvents(before, "guard", before.battle.units[0].position, { type: "attack", unitId: "guard", targetId: "foe-scout" }).state;
    const next = advanceEncounter(completeFixture(action, "victory"));
    expect(next.battle.rngState).toBe(action.battle.rngState);
    expect(next.checkpoint.rngState).toBe(action.battle.rngState);
    expect(next.battle.units.every(unit => unit.fe7!.weaponUses === getFe7Weapon(unit.fe7!.weaponId).maxUses)).toBe(true);
    const lost = completeFixture(startEncounter(next), "defeat");
    lost.battle.rngState = 1234; lost.battle.units[0].fe7!.weaponUses = 0;
    const retried = retryEncounter(lost);
    expect(retried.battle.rngState).toBe(next.checkpoint.rngState);
    expect(retried.battle.units[0].fe7!.weaponUses).toBe(getFe7Weapon(retried.battle.units[0].fe7!.weaponId).maxUses);
    expect(retried.screen).toBe("battle");
  });

  test.each([
    ["missing RNG", (state: PovState) => { delete state.battle.rngState; }],
    ["invalid RNG", (state: PovState) => { state.battle.rngState = -1; }],
    ["missing checkpoint RNG", (state: PovState) => { delete state.checkpoint.rngState; }],
    ["different fresh RNG", (state: PovState) => { state.battle.rngState = 10; }],
    ["missing stats", (state: PovState) => { delete state.battle.units[0].fe7; }],
    ["wrong skill", (state: PovState) => { state.battle.units[0].fe7!.skill = 99; }],
    ["wrong weapon", (state: PovState) => { state.battle.units[0].fe7!.weaponId = "steelSword"; }],
    ["unknown weapon", (state: PovState) => { state.battle.units[0].fe7!.weaponId = "unknown"; }],
    ["inflated uses", (state: PovState) => { state.battle.units[0].fe7!.weaponUses = 100; }],
    ["negative uses", (state: PovState) => { state.battle.units[0].fe7!.weaponUses = -1; }],
    ["fresh worn weapon", (state: PovState) => { state.battle.units[0].fe7!.weaponUses -= 1; }],
    ["legacy speed field", (state: PovState) => { state.battle.units[0].attackSpeed = 5; }]
  ] as const)("rejects %s without rewriting the invalid raw save", (_label, mutate) => {
    const state = createPovState("fixed", "fe7"); mutate(state);
    expect(() => validatePovState(state)).toThrow();
    const storage = new MemoryStorage(), raw = JSON.stringify(state); storage.setItem(POV_FE7_SAVE_KEY, raw);
    expect(loadSave(storage, POV_FE7_SAVE_KEY).status).toBe("invalid");
    expect(storage.getItem(POV_FE7_SAVE_KEY)).toBe(raw);
  });

  test("new combat fields cannot leak into old battle or save models", () => {
    const fe7 = createPovState("fixed", "fe7");
    for (const legacy of [createPovState(), createPovState("fixed", "exchange")]) {
      legacy.battle.rngState = 7;
      expect(() => validateBattle(legacy.battle)).toThrow();
      delete legacy.battle.rngState; legacy.battle.units[0].fe7 = structuredClone(fe7.battle.units[0].fe7);
      expect(() => validatePovState(legacy)).toThrow();
    }
  });
});
