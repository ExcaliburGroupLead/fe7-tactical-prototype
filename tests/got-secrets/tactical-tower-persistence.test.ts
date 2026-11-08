import { describe, expect, it } from "vitest";
import { restoreBattleController } from "../../src/battleSnapshotController";
import { CLIMB_INDEX, PASSAGES } from "../../src/got-secrets/story";
import { acknowledgeTacticalTowerExchange, createTacticalTowerScenario } from "../../src/got-secrets/tacticalTower";
import { CANONICAL_SECRETS_SAVE_KEY, canonicalSecretsStoryCheckpoint, createCanonicalSecrets, createCanonicalSecretsWriter, loadCanonicalSecrets, saveCanonicalSecrets, updateCanonicalSecretsPassage, updateCanonicalTower, validateCanonicalSecrets } from "../../src/got-secrets/tacticalTowerPersistence";
function storage() {
  const data = new Map<string, string>([["got-story:secrets:save:v1", "legacy-sentinel"], ["got-original:save:v1", "trial-sentinel"]]);
  return {data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); }, removeItem: (key: string) => { data.delete(key); }};
}
function atClimb() { return updateCanonicalSecretsPassage(createCanonicalSecrets(), CLIMB_INDEX); }
function atWindow() {
  const state = atClimb(), control = restoreBattleController(state.battle, createTacticalTowerScenario);
  for (const to of [{x: 5, y: 5}, {x: 4, y: 3}, {x: 1, y: 1}, {x: 6, y: 1}, {x: 6, y: 0}]) {
    control.clickTile(control.state.units.bran.position); control.clickTile(to);
    control.execute({type: to.y === 0 ? "seize" : "wait", unitId: "bran"});
  }
  return updateCanonicalTower(state, control.state);
}

describe("atomic canonical Secrets saves", () => {
  it("uses a separate namespace and never overwrites legacy or trial saves", () => {
    const store = storage(), state = atClimb();
    expect(loadCanonicalSecrets(store)).toEqual({status: "missing"});
    expect(saveCanonicalSecrets(store, state)).toEqual({ok: true});
    expect(loadCanonicalSecrets(store)).toEqual({status: "valid", state});
    expect(store.data.get("got-story:secrets:save:v1")).toBe("legacy-sentinel");
    expect(store.data.get("got-original:save:v1")).toBe("trial-sentinel");
  });
  it("projects the chapter index from the same validated snapshot rather than a second read", () => {
    const store = storage(), state = atWindow(); saveCanonicalSecrets(store, state);
    const loaded = loadCanonicalSecrets(store);
    // Another tab can change storage after the first load. The current restore
    // still uses one coherent chapter+battle+events snapshot.
    saveCanonicalSecrets(store, createCanonicalSecrets());
    const checkpoint = canonicalSecretsStoryCheckpoint(loaded);
    expect(checkpoint.status).toBe("valid");
    if (checkpoint.status === "valid") expect(checkpoint.checkpoint.passageIndex).toBe(CLIMB_INDEX);
    if (loaded.status === "valid") expect(loaded.state.battle.victoryAchieved).toBe("seize");
    expect(canonicalSecretsStoryCheckpoint({status: "unavailable", message: "Retry by reload"})).toEqual({status: "unavailable", message: "Retry by reload"});
  });
  it("projects uncommitted movement to its real anchor without changing the live controller", () => {
    const state = atClimb(), control = restoreBattleController(state.battle, createTacticalTowerScenario);
    control.clickTile({x: 1, y: 6}); control.clickTile({x: 5, y: 5});
    const saved = updateCanonicalTower(state, control.state);
    expect(saved.battle.units.bran.position).toEqual({x: 1, y: 6});
    expect(control.state.units.bran.position).toEqual({x: 5, y: 5});
    expect(restoreBattleController(saved.battle, createTacticalTowerScenario).state).toEqual(state.battle);
  });
  it("keeps committed movement and original turn/RNG on reload", () => {
    const state = atClimb(), control = restoreBattleController(state.battle, createTacticalTowerScenario);
    control.clickTile({x: 1, y: 6}); control.clickTile({x: 5, y: 5}); control.execute({type: "wait", unitId: "bran"});
    const saved = updateCanonicalTower(state, control.state), store = storage(); saveCanonicalSecrets(store, saved);
    const loaded = loadCanonicalSecrets(store); expect(loaded.status).toBe("valid");
    if (loaded.status !== "valid") throw new Error("Expected saved chapter.");
    expect(restoreBattleController(loaded.state.battle, createTacticalTowerScenario).state).toEqual(control.state);
    expect(loaded.state.battle.turn).toBe(2);
  });
  it("restores objective and each acknowledged exchange without replaying them", () => {
    let state = atWindow(); const store = storage(), rng = state.battle.rngState;
    for (let heard = 0; heard <= 3; heard++) {
      expect(saveCanonicalSecrets(store, state).ok).toBe(true);
      const loaded = loadCanonicalSecrets(store); expect(loaded).toEqual({status: "valid", state});
      expect(state.battle.rngState).toBe(rng);
      if (heard < 3) state = updateCanonicalTower(state, state.battle, acknowledgeTacticalTowerExchange(state.battle, state.events, heard));
    }
    expect(() => updateCanonicalSecretsPassage(state, PASSAGES.length)).not.toThrow();
  });
  it("rejects chapter or event progress which skips the tower gate", () => {
    const state = atClimb();
    expect(() => updateCanonicalSecretsPassage(state, CLIMB_INDEX + 1)).toThrow();
    expect(() => updateCanonicalTower(state, state.battle, {heard: 3})).toThrow();
    expect(() => validateCanonicalSecrets({...state, passageIndex: -1, events: {heard: 1}})).toThrow();
  });
  it("preserves corrupt, incompatible, oversized and forged content unless restart explicitly replaces it", () => {
    const store = storage();
    for (const raw of ["{", "x".repeat(256 * 1024 + 1), JSON.stringify({...atClimb(), contentId: "other"})]) {
      store.data.set(CANONICAL_SECRETS_SAVE_KEY, raw);
      expect(loadCanonicalSecrets(store).status).toBe("invalid");
      expect(saveCanonicalSecrets(store, atClimb()).ok).toBe(false);
      expect(store.data.get(CANONICAL_SECRETS_SAVE_KEY)).toBe(raw);
    }
    const forged = atClimb(); forged.battle.units.bran.stats.mov = 99;
    expect(() => validateCanonicalSecrets(forged)).toThrow();
    expect(saveCanonicalSecrets(store, createCanonicalSecrets(), {replaceInvalid: true}).ok).toBe(true);
  });
  it("keeps an initial unreadable-save barrier even when later reads and writes work", () => {
    const store = storage(), old = atWindow(); saveCanonicalSecrets(store, old);
    const raw = store.data.get(CANONICAL_SECRETS_SAVE_KEY);
    const initial = loadCanonicalSecrets({...store, getItem: () => { throw new Error("Temporary read denial"); }});
    const writer = createCanonicalSecretsWriter(store, initial);
    expect(writer.save(createCanonicalSecrets()).ok).toBe(false);
    expect(store.data.get(CANONICAL_SECRETS_SAVE_KEY)).toBe(raw);
    writer.authorizeRestart();
    expect(writer.save(createCanonicalSecrets()).ok).toBe(true);
    expect(loadCanonicalSecrets(store)).toEqual({status: "valid", state: createCanonicalSecrets()});
  });
  it("advances the live chapter and tower while a protected raw save blocks every write", () => {
    const store = storage(), invalid = "{incompatible";
    store.data.set(CANONICAL_SECRETS_SAVE_KEY, invalid);
    const writer = createCanonicalSecretsWriter(store, loadCanonicalSecrets(store));
    let session = createCanonicalSecrets();
    // Same in-memory projection performed by the shell before presentation,
    // even while the story adapter deliberately suppresses persistence calls.
    for (let index = 0; index <= CLIMB_INDEX; index++)
      session = updateCanonicalSecretsPassage(session, index);
    const control = restoreBattleController(session.battle, createTacticalTowerScenario);
    for (const to of [{x: 5, y: 5}, {x: 4, y: 3}, {x: 1, y: 1}, {x: 6, y: 1}, {x: 6, y: 0}]) {
      control.clickTile(control.state.units.bran.position); control.clickTile(to);
      control.execute({type: to.y === 0 ? "seize" : "wait", unitId: "bran"});
      session = updateCanonicalTower(session, control.state);
      const result = writer.save(session);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.message).toContain("It was preserved");
    }
    for (let index = 0; index < 3; index++)
      session = updateCanonicalTower(session, control.state, acknowledgeTacticalTowerExchange(control.state, session.events, index));
    session = updateCanonicalSecretsPassage(session, CLIMB_INDEX + 1);
    expect(session.battle.victoryAchieved).toBe("seize");
    expect(session.events.heard).toBe(3);
    expect(writer.save(session).ok).toBe(false);
    expect(store.data.get(CANONICAL_SECRETS_SAVE_KEY)).toBe(invalid);
  });
  it("reports blocked reads/writes and failed verification without claiming durable progress", () => {
    const store = storage();
    expect(loadCanonicalSecrets({...store, getItem: () => {throw new Error("Denied");}}).status).toBe("unavailable");
    expect(saveCanonicalSecrets({...store, setItem: () => {throw new Error("Full");}}, atClimb()).ok).toBe(false);
    expect(saveCanonicalSecrets({...store, setItem: () => {}}, atClimb()).ok).toBe(false);
  });
});
