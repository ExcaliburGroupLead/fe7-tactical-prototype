import { describe, expect, test } from "vitest";
import { createPlayableScenario } from "../../../src/content/playableScenario";
import { createReferenceScenario } from "../../../src/content/referenceScenario";
import { normalizeEquipment } from "../../../src/rules/stats";
import { performAction } from "../../../src/rules/actions";
import { validateBattleSnapshot } from "../../../src/rules/battleSnapshot";
import { progressionReadiness, progressionStats, validateProgressionProfile } from "../../../src/rules/progression/profile";
import { createProgressionSession, MAX_PROGRESSION_SESSION_CHARACTERS, parseProgressionSession, serializeProgressionSession, validateProgressionSession } from "../../../src/rules/progression/session";
import type { ProgressionProfileV1, ProgressionSessionV1, UnitProgressV1 } from "../../../src/rules/progression/types";

// Explicit synthetic bounds only. None of these values claim FE7 evidence.
function fixture(second = false) {
  const template = second ? createPlayableScenario() : createReferenceScenario();
  for (const id of Object.keys(template.units)) normalizeEquipment(template, id);
  const profile: ProgressionProfileV1 = {
    schemaVersion: 1, id: second ? "synthetic-b" : "synthetic-a", version: 1,
    contentId: second ? "watchpost-fixture" : "reference-fixture", contentVersion: 2,
    policies: Object.fromEntries(["experience", "weaponExperience", "growth", "promotion", "random"].map(kind => [kind, {id: `synthetic-${kind}`, version: 1}])) as ProgressionProfileV1["policies"],
    classes: {}, growthProfileIds: ["synthetic-growth"], promotionPaths: [], units: {}
  };
  const units: Record<string, UnitProgressV1> = {};
  for (const unit of Object.values(template.units).filter(unit => unit.faction === "player")) {
    profile.classes[unit.classId] = {maxLevel: second ? 12 : 20, maxExperience: second ? 49 : 99,
      statCaps: Object.fromEntries(progressionStats.map(key => [key, key === "maxHp" ? 99 : 40])) as ProgressionProfileV1["classes"][string]["statCaps"], weaponExperienceCaps: {sword: 200, staff: 100}};
    profile.units[unit.id] = {initialClassId: unit.classId, growthProfileId: "synthetic-growth"};
    units[unit.id] = {level: 1, experience: 0, weaponExperience: {sword: 0, staff: 0}, growthProfileId: "synthetic-growth", classHistory: [unit.classId]};
  }
  return {template, profile, units, session: createProgressionSession(template, units, profile, template)};
}

describe("opt-in progression envelope, not a live reward policy", () => {
  test.each([false, true])("round trips a distinct trusted catalog (%s) without mutating canonical content", second => {
    const f = fixture(second), before = JSON.stringify(f);
    const text = serializeProgressionSession(f.session, f.profile, f.template);
    expect(parseProgressionSession(text, f.profile, f.template)).toEqual(f.session);
    expect(JSON.stringify(f)).toBe(before);
    expect(progressionReadiness(f.profile)).toMatchObject({enabled: false});
    expect(progressionReadiness(f.profile).pendingPolicies).toHaveLength(5);
    const readiness = progressionReadiness(f.profile); readiness.pendingPolicies[0].id = "changed";
    expect(f.profile.policies.experience.id).toBe("synthetic-experience");
  });
  test("creation detaches every caller-owned input and sessions do not cross catalogs", () => {
    const a = fixture(), b = fixture(true);
    a.session.battle.units.lord.stats.hp--;
    a.session.units.lord.weaponExperience.sword = 8;
    expect(a.template.units.lord.stats.hp).toBe(a.template.units.lord.stats.maxHp);
    expect(a.units.lord.weaponExperience.sword).toBe(0);
    expect(() => validateProgressionSession(a.session, b.profile, b.template)).toThrow();
  });
  test("dynamic bounded stats do not loosen the original fixed save validator", () => {
    const f = fixture(); f.session.battle.units.lord.stats.str++;
    f.session.units.lord.level = 2; f.session.units.lord.experience = 12;
    expect(() => validateProgressionSession(f.session, f.profile, f.template)).not.toThrow();
    expect(() => validateBattleSnapshot(f.session.battle, f.template)).toThrow("base stats changed");
    const unregistered = fixture(); unregistered.session.battle.units.bandit.stats.str++;
    expect(() => validateProgressionSession(unregistered.session, unregistered.profile, unregistered.template)).toThrow();
  });
  test("only declared acyclic class paths permit dynamic classes", () => {
    const f = fixture();
    f.profile.promotionPaths = [{fromClassId: "lord", toClassId: "mercenary"}];
    f.session.battle.units.lord.classId = "mercenary";
    f.session.units.lord.classHistory = ["lord", "mercenary"];
    expect(() => validateProgressionSession(f.session, f.profile, f.template)).not.toThrow();
    f.profile.promotionPaths = [];
    expect(() => validateProgressionSession(f.session, f.profile, f.template)).toThrow();
  });
  test("serializing a tentative move rolls back only the copy", () => {
    const f = fixture(true), battle = f.session.battle;
    performAction(battle, {type: "move", unitId: "lord", to: {x: 2, y: 5}});
    const before = JSON.stringify(f.session);
    const saved = parseProgressionSession(serializeProgressionSession(f.session, f.profile, f.template), f.profile, f.template);
    expect(saved.battle.units.lord.position).toEqual(f.template.units.lord.position);
    expect(battle.units.lord.position).toEqual({x: 2, y: 5});
    expect(JSON.stringify(f.session)).toBe(before);
    expect(saved.units).toEqual(f.session.units); expect(saved.battle.rngState).toBe(battle.rngState);
  });
  test("committed Wait retains position and does not generate rewards", () => {
    const f = fixture(true);
    performAction(f.session.battle, {type: "move", unitId: "lord", to: {x: 2, y: 5}});
    performAction(f.session.battle, {type: "wait", unitId: "lord"});
    const saved = parseProgressionSession(serializeProgressionSession(f.session, f.profile, f.template), f.profile, f.template);
    expect(saved).toEqual(f.session); expect(saved.units).toEqual(f.units);
  });
  test("committed rescue survives Canto preview rollback, including reciprocal links", () => {
    const f = fixture(true);
    performAction(f.session.battle, {type: "move", unitId: "cavalier", to: {x: 2, y: 5}});
    performAction(f.session.battle, {type: "rescue", unitId: "cavalier", targetId: "lord"});
    performAction(f.session.battle, {type: "move", unitId: "cavalier", to: {x: 3, y: 5}});
    const before = JSON.stringify(f.session);
    const saved = parseProgressionSession(serializeProgressionSession(f.session, f.profile, f.template), f.profile, f.template);
    expect(saved.battle.units.cavalier.position).toEqual({x: 2, y: 5});
    expect(saved.battle.units.cavalier.rescuedUnitId).toBe("lord");
    expect(saved.battle.units.lord.carriedBy).toBe("cavalier");
    expect(saved.battle.activation?.committed).toBe(true);
    expect(JSON.stringify(f.session)).toBe(before);
    f.session.battle.units.lord.stats.con = 40;
    expect(() => validateProgressionSession(f.session, f.profile, f.template)).toThrow("carrying capacity");
  });
  const malformed: [string, (s: ProgressionSessionV1) => void][] = [
    ["unknown root field", s => Object.assign(s, {reward: 99})],
    ["wrong version", s => {s.profile.version++;}],
    ["extra unit", s => {s.units.extra = structuredClone(s.units.lord);}],
    ["missing unit", s => {delete s.units.lord;}],
    ["fractional level", s => {s.units.lord.level = 1.5;}],
    ["level above cap", s => {s.units.lord.level = 21;}],
    ["negative experience", s => {s.units.lord.experience = -1;}],
    ["experience above cap", s => {s.units.lord.experience = 100;}],
    ["unbounded WEXP", s => {s.units.lord.weaponExperience.sword = Infinity;}],
    ["missing category", s => {delete s.units.lord.weaponExperience.staff;}],
    ["unknown growth", s => {s.units.lord.growthProfileId = "another";}],
    ["repeated class history", s => {s.units.lord.classHistory.push("lord");}],
    ["stat above cap", s => {s.battle.units.lord.stats.str = 41;}],
    ["HP above max", s => {s.battle.units.lord.stats.hp = 100;}],
    ["invented inventory", s => {s.battle.units.lord.inventory.push("missing");}],
    ["changed terrain", s => {s.battle.map.tiles[0][0].terrainId = "wall";}],
    ["unknown RNG", s => {s.battle.rngState = -1;}]
  ];
  test.each(malformed)("rejects %s atomically", (_label, mutate) => {
    const f = fixture(); mutate(f.session); const before = structuredClone(f.session);
    expect(() => validateProgressionSession(f.session, f.profile, f.template)).toThrow();
    expect(f.session).toEqual(before);
  });
  test("serialization cannot emit an oversized session that its parser refuses", () => {
    const f = fixture(); f.session.battle.log = Array.from({length: 2000}, () => "x".repeat(1000));
    const before = JSON.stringify(f.session);
    expect(() => serializeProgressionSession(f.session, f.profile, f.template)).toThrow("supported size");
    expect(JSON.stringify(f.session)).toBe(before);
  });
  test("malformed and oversized JSON never touches caller-owned legacy bytes", () => {
    const f = fixture(); const old = JSON.stringify(f.template);
    for (const raw of ["{", "null", "[]", old, " ".repeat(MAX_PROGRESSION_SESSION_CHARACTERS + 1)])
      expect(() => parseProgressionSession(raw, f.profile, f.template)).toThrow();
    expect(JSON.stringify(f.template)).toBe(old);
  });
  test("profile validation rejects implicit, unsafe and cyclic policies/content", () => {
    const mutations: ((p: ProgressionProfileV1) => void)[] = [
      p => {p.id = " ";}, p => {p.id = "constructor";}, p => {p.id = "x".repeat(129);},
      p => {p.policies.growth.version = 0;}, p => {p.classes.lord.maxLevel = NaN;},
      p => {p.classes.lord.statCaps.maxHp = 0;}, p => {p.growthProfileIds.push("synthetic-growth");},
      p => {p.units.lord.growthProfileId = "missing";},
      p => {p.promotionPaths = [{fromClassId: "lord", toClassId: "lord"}];},
      p => {p.promotionPaths = [{fromClassId: "lord", toClassId: "mercenary"}, {fromClassId: "mercenary", toClassId: "lord"}];}
    ];
    for (const mutate of mutations) {const {profile} = fixture(); mutate(profile); expect(() => validateProgressionProfile(profile)).toThrow();}
  });
});
